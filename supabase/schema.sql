-- Changamoto shared leaderboard schema.
-- Run this in your Supabase project: SQL Editor → New query → paste → Run.
-- Safe to re-run: it migrates an existing table in place.
--
-- Model: one row per device (client_id) per day per game. Every daily game
-- scores — the four Wordle variants, Tafuta Maneno and Oanisha Maneno — and a
-- player's standing for a day is the sum of that day's rows. Anonymous by
-- default; a random client_id ties a player's rows together for all-time
-- totals, or their auth user id once they sign in. The public key may SELECT the
-- board and call submit_score(), which files the score under the signed-in
-- account (never an id the client merely claims), limits the day to yesterday
-- or today, filters the name and throttles floods of new anonymous players.
-- Direct INSERTs are revoked.

-- ── Table ─────────────────────────────────────────────────────────────────────
create table if not exists public.scores (
  id         uuid primary key default gen_random_uuid(),
  client_id  text not null,
  name       text not null,
  day        integer not null,
  game       text not null default 'wordle-5',
  solved     boolean not null,
  guesses    integer,   -- Wordle only; null for the other games
  points     integer not null,
  created_at timestamptz not null default now()
);

-- ── Migration from the single-game schema ─────────────────────────────────────
-- Earlier versions had no `game` column, allowed one row per (client_id, day),
-- and required `guesses`. Existing rows are all the 5-letter daily, which the
-- column default backfills.
alter table public.scores add column if not exists game text not null default 'wordle-5';
alter table public.scores alter column guesses drop not null;

-- ── Integrity ─────────────────────────────────────────────────────────────────
-- Constraints are dropped and re-added by name so this file stays re-runnable.
-- The old inline constraints carried Postgres' auto-generated names; drop those
-- too so a pre-existing table picks up the new rules.
alter table public.scores drop constraint if exists scores_client_id_check;
alter table public.scores drop constraint if exists scores_name_check;
alter table public.scores drop constraint if exists scores_guesses_check;
alter table public.scores drop constraint if exists scores_points_check;
alter table public.scores drop constraint if exists scores_check;
alter table public.scores drop constraint if exists scores_game_check;
alter table public.scores drop constraint if exists scores_points_match_game;
alter table public.scores drop constraint if exists scores_client_id_day_key;
alter table public.scores drop constraint if exists scores_client_id_day_game_key;

-- A finished Wordle that wasn't solved now scores 10 rather than 0. Rescore any
-- rows recorded under the old scheme, otherwise they fail the CHECK below (and
-- the ALTER that adds it). Runs after the old constraints are dropped, since
-- the previous check pinned an unsolved game to exactly 0.
update public.scores
   set points = 10
 where not solved and points = 0 and game like 'wordle-%';

alter table public.scores
  add constraint scores_client_id_check check (char_length(client_id) between 1 and 64),
  add constraint scores_name_check      check (char_length(name) between 1 and 20),
  add constraint scores_guesses_check   check (guesses is null or guesses between 1 and 6),
  add constraint scores_points_check    check (points between 0 and 150),
  add constraint scores_game_check      check (game in (
    'wordle-3', 'wordle-4', 'wordle-5', 'wordle-6', 'wordsearch', 'pairmatch'
  )),
  -- First finished result per device, per day, per game wins; blocks spam and
  -- re-rolls while still letting one player score every game each day.
  add constraint scores_client_id_day_game_key unique (client_id, day, game);

-- Points must match the client scoring formulas, so a tampered client can't
-- inflate its score. These MUST stay in sync with the point functions in
-- src/lib/leaderboard.ts — change one and you must change the other.
alter table public.scores
  add constraint scores_points_match_game check (
    case
      -- Tafuta Maneno: time tiers (pointsForWordSearch).
      when game = 'wordsearch' then
        solved and guesses is null and points in (10, 20, 30, 40, 60, 80, 100, 125, 150)
      -- Oanisha Maneno: 100 less 15 per mistake, floor 25 (pointsForPairMatch).
      when game = 'pairmatch' then
        solved and guesses is null and points in (25, 40, 55, 70, 85, 100)
      -- Wordle, any length: max(20, (6 - guesses + 1) * 20) when solved,
      -- and a flat 10 for finishing without getting it (pointsForWordle).
      else
        guesses is not null
        and points = case when solved then greatest(20, (6 - guesses + 1) * 20) else 10 end
    end
  );

create index if not exists scores_day_points_idx on public.scores (day, points desc);

-- ── Moderation ────────────────────────────────────────────────────────────────
-- Neither table has any RLS policy, so clients can't read or change them; they
-- are managed from the SQL editor (or the service-role key) only.

-- Terms a public username may not contain. Seed/extend with
-- supabase/blocked_terms.sql. `whole_word` terms only match as a separate word
-- (for short terms that hide inside innocent words, e.g. Swahili "kuma" in
-- "kumaliza"); the rest match anywhere, after leetspeak and separators are
-- stripped, so "f.u_c-k" and "fuuuck" are caught.
create table if not exists public.blocked_terms (
  term       text primary key check (term ~ '^[a-z]+$'),
  whole_word boolean not null default false
);
alter table public.blocked_terms enable row level security;

-- Players hidden from the board. Their rows stay in `scores` but disappear from
-- every public read, and new submissions are silently dropped (a shadow ban, so
-- a troll gets no signal to rotate names). To hide someone:
--   insert into public.hidden_players (client_id, reason) values ('<id>', 'name');
create table if not exists public.hidden_players (
  client_id  text primary key,
  reason     text,
  created_at timestamptz not null default now()
);
alter table public.hidden_players enable row level security;

-- Lower-case and undo common leetspeak (0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a, $→s).
create or replace function public.normalize_name(p text) returns text
language sql immutable as $$
  select translate(lower(coalesce(p, '')), '013457@$!|', 'oieastasii')
$$;

-- Collapse runs of the same letter: "fuuuck" → "fuck".
create or replace function public.squeeze_letters(p text) returns text
language sql immutable as $$
  select regexp_replace(p, '([a-z])\1+', '\1', 'g')
$$;

-- True when a username contains no blocked term. Exposed to the client so the
-- name form can say no straight away; submit_score applies it again server-side.
create or replace function public.name_is_allowed(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  with n as (
    select normalize_name(p_name)                                       as s,
           regexp_replace(normalize_name(p_name), '[^a-z]', '', 'g')   as joined
  )
  select not exists (
    select 1 from public.blocked_terms b, n
    where case when b.whole_word
      then b.term = any (regexp_split_to_array(n.s, '[^a-z]+'))
        -- Only for terms without double letters: squeezing "ass" would give the
        -- ordinary word "as".
        or (squeeze_letters(b.term) = b.term
            and b.term = any (regexp_split_to_array(squeeze_letters(n.s), '[^a-z]+')))
      else n.joined like '%' || b.term || '%'
        or squeeze_letters(n.joined) like '%' || squeeze_letters(b.term) || '%'
    end
  )
$$;
grant execute on function public.name_is_allowed(text) to anon, authenticated;

-- ── Row Level Security ────────────────────────────────────────────────────────
alter table public.scores enable row level security;

-- Whether a player is hidden. Runs as the owner because the public roles can't
-- read hidden_players (the list of who's hidden stays private) — a plain
-- subquery in the policy would make every board read fail. The policy needs
-- anon to be able to execute it, so anyone can ask about one known id; that
-- reveals nothing the player's missing rows don't already show.
create or replace function public.is_hidden_player(p_client_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.hidden_players where client_id = p_client_id)
$$;
grant execute on function public.is_hidden_player(text) to anon, authenticated;

-- Anyone (anon) may read the board — except players who have been hidden.
drop policy if exists "scores are public" on public.scores;
create policy "scores are public"
  on public.scores for select
  using (not public.is_hidden_player(client_id));

-- Clients can NOT insert directly any more. Every score goes through
-- submit_score() below, which decides whose score it is from the login rather
-- than trusting the client. No UPDATE/DELETE either: rows are append-only.
drop policy if exists "anyone can submit a score" on public.scores;
revoke insert, update, delete on public.scores from anon, authenticated;
grant select on public.scores to anon, authenticated;

-- ── Anonymous flood control ───────────────────────────────────────────────────
-- Each anonymous device id that scores for the first time is logged against a
-- salted hash of the caller's IP for that day (never the IP itself), and rows
-- older than two days are deleted. It caps how many brand-new anonymous players
-- one IP can mint per day, which is what a scripted leaderboard flood needs.
create table if not exists public.anon_first_scores (
  ip_key    text    not null,
  client_id text    not null,
  day       integer not null,
  primary key (ip_key, day, client_id)
);
alter table public.anon_first_scores enable row level security;

-- ── Score submission ──────────────────────────────────────────────────────────
-- The only way a score gets onto the board. Custom error codes the client acts
-- on (src/lib/leaderboard.ts):
--   CH002 — day outside the scoring window (yesterday or today, UTC): give up.
--   CH003 — anonymous caller using an account's id: sign in first, retry later.
--   CH005 — too many new anonymous players from this network today: retry later.
create or replace function public.submit_score(
  p_client_id text, p_name text, p_day integer, p_game text,
  p_solved boolean, p_guesses integer, p_points integer
) returns void
language plpgsql security definer set search_path = public as $$
declare
  -- Mobile carriers put many players behind one IP (carrier-grade NAT), so this
  -- is deliberately generous; it only has to stop scripts.
  max_new_anon_per_ip constant integer := 100;
  v_uid    uuid    := auth.uid();
  v_today  integer := floor(extract(epoch from now()) / 86400)::integer;
  v_client text;
  v_name   text;
  v_ip     text;
  v_ip_key text;
begin
  -- One day of grace so a game finished just before midnight UTC, or offline,
  -- still lands; nothing older, and nothing from the future.
  if p_day is null or p_day not between v_today - 1 and v_today then
    raise exception 'day % is outside the scoring window', p_day using errcode = 'CH002';
  end if;

  if v_uid is not null then
    -- Signed in: the score is theirs, whatever id the client sent.
    v_client := v_uid::text;
  else
    v_client := p_client_id;
    if v_client is null or char_length(v_client) not between 1 and 64 then
      raise exception 'missing player id' using errcode = '22023';
    end if;
    -- Anonymous callers may not write under a registered account's id.
    if v_client ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       and exists (select 1 from auth.users u where u.id = v_client::uuid) then
      raise exception 'sign in to score as this player' using errcode = 'CH003';
    end if;

    if not exists (select 1 from public.scores s where s.client_id = v_client) then
      v_ip := btrim(split_part(coalesce(
        current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1));
      if v_ip <> '' then
        v_ip_key := encode(sha256(convert_to(v_ip || ':' || v_today::text || ':changamoto', 'UTF8')), 'hex');
        insert into public.anon_first_scores (ip_key, client_id, day)
          values (v_ip_key, v_client, v_today) on conflict do nothing;
        if (select count(*) from public.anon_first_scores a
             where a.ip_key = v_ip_key and a.day = v_today) > max_new_anon_per_ip then
          raise exception 'too many new players from this network today' using errcode = 'CH005';
        end if;
        delete from public.anon_first_scores where day < v_today - 1;
      end if;
    end if;
  end if;

  -- Hidden players are dropped without telling them.
  if exists (select 1 from public.hidden_players h where h.client_id = v_client) then
    return;
  end if;

  v_name := left(btrim(coalesce(p_name, '')), 20);
  if v_name = '' then v_name := 'Mchezaji'; end if;
  if not public.name_is_allowed(v_name) then v_name := 'Mchezaji'; end if;

  -- Points are still checked by scores_points_match_game; a repeat is a no-op.
  insert into public.scores (client_id, name, day, game, solved, guesses, points)
  values (v_client, v_name, p_day, p_game, p_solved, p_guesses, p_points)
  on conflict (client_id, day, game) do nothing;
end
$$;
revoke all on function public.submit_score(text, text, integer, text, boolean, integer, integer) from public;
grant execute on function public.submit_score(text, text, integer, text, boolean, integer, integer) to anon, authenticated;

-- ── Account deletion ──────────────────────────────────────────────────────────
-- Lets a signed-in player erase their account: their scores, any moderation
-- record, and the auth user itself (email, name, username). Called from the
-- account panel in the app.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  delete from public.scores where client_id = v_uid::text;
  delete from public.hidden_players where client_id = v_uid::text;
  delete from auth.users where id = v_uid;
end
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ── All-time aggregate view ───────────────────────────────────────────────────
-- Sum of points per device across the whole season, with the most recent name.
-- `played` counts games finished (not days), matching the "Michezo" stat.
create or replace view public.alltime_leaderboard as
select
  client_id,
  (array_agg(name order by created_at desc))[1] as name,
  sum(points)                                    as points,
  count(*)                                       as played,
  sum(case when solved then 1 else 0 end)        as wins
from public.scores
-- The view runs as its owner and so bypasses the table's RLS; repeat the filter.
where client_id not in (select client_id from public.hidden_players)
group by client_id;

-- Views don't inherit RLS; grant read access to the anon/auth roles explicitly.
grant select on public.alltime_leaderboard to anon, authenticated;
