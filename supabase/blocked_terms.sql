-- Starter blocklist for public usernames. Run AFTER schema.sql (it creates the
-- table). Safe to re-run. This is a starting point, not a finished list: add
-- terms as you see abuse on the board, in Swahili, Sheng and English.
--
-- Matching (see name_is_allowed in schema.sql): names are lower-cased, leetspeak
-- is undone (0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a, $→s) and repeated letters are
-- collapsed. Terms with whole_word = false match anywhere in the name with
-- separators removed. Use whole_word = true for short terms that occur inside
-- ordinary words — e.g. "kuma" (inside "kumaliza"), "malaya" ("Himalaya"),
-- "mavi" ("Mavis"), "fala" ("falaki").
--
-- Deliberately NOT listed because they are everyday Swahili: "shoga" (also
-- "friend" between women on the coast), "nazi" (coconut), "mbwa" (dog).
--
-- To add one later:
--   insert into public.blocked_terms (term, whole_word) values ('neno', false);

insert into public.blocked_terms (term, whole_word) values
  -- Swahili / Sheng
  ('kumamako',  false),
  ('kumanyoko', false),
  ('kumamake',  false),
  ('nyoko',     false),
  ('kuma',      true),
  ('mkundu',    false),
  ('matako',    false),
  ('msenge',    false),
  ('mboro',     false),
  ('mbolo',     false),
  ('kisimi',    false),
  ('tomba',     false),
  ('mshenzi',   false),
  ('pumbavu',   false),
  ('malaya',    true),
  ('mavi',      true),
  ('fala',      true),
  -- English
  ('fuck',      false),
  ('shit',      false),
  ('cunt',      false),
  ('nigger',    false),
  ('nigga',     false),
  ('faggot',    false),
  ('bitch',     false),
  ('whore',     false),
  ('slut',      false),
  ('pussy',     false),
  ('asshole',   false),
  ('bastard',   false),
  ('rapist',    false),
  ('porn',      false),
  ('penis',     false),
  ('hitler',    false),
  ('rape',      true),
  ('dick',      true),
  ('cock',      true),
  ('cum',       true),
  ('sex',       true),
  ('ass',       true),
  ('fag',       true),
  -- Impersonating the site
  ('admin',     false),
  ('moderator', false),
  ('changamoto', false),
  ('fumbo',     false),
  ('tatuafumbo', false)
on conflict (term) do update set whole_word = excluded.whole_word;
