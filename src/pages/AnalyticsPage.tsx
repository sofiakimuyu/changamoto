import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { BarChart3, Users, Activity, Gamepad2, Repeat, Lock, LogOut } from 'lucide-react'
import { supabase, hasBackend } from '../lib/supabase'

// Access: the page itself is public, but the numbers are not. They come from the
// analytics_dashboard() database function, which only answers a signed-in user
// listed in public.analytics_admins (see supabase/analytics.sql). Signing in
// uses the same emailed code as the game, restricted to existing accounts.

// ── Shapes returned by the analytics_* views (supabase/analytics.sql) ─────────
interface Overview {
  total_users: number
  total_sessions: number
  total_events: number
  total_plays: number
  total_completions: number
  active_users_1d: number
  active_users_7d: number
  active_users_30d: number
}
interface DailyRow { day: string; active_users: number; sessions: number; plays: number; new_users: number }
interface GameRow { game: string; plays: number; completions: number; players: number; completion_rate: number | null }
interface RetentionRow { bucket: string; users: number }

// Friendly labels for game keys. This dashboard is internal and read by both
// Swahili and English speakers, so every Swahili label carries an English gloss
// in parentheses.
const GAME_LABELS: Record<string, string> = {
  'wordle-5': 'Neno la Leo (Word of the Day) — herufi 5 (5 letters)',
  'wordle-3': 'Neno la Herufi 3 (3-Letter Word)',
  'wordle-4': 'Neno la Herufi 4 (4-Letter Word)',
  'wordle-6': 'Neno la Herufi 6 (6-Letter Word)',
  'wordsearch': 'Tafuta Maneno (Word Search)',
  'pairmatch': 'Oanisha Maneno (Match the Words)',
}
const gameLabel = (k: string) => GAME_LABELS[k] ?? k

interface Dashboard { overview: Overview | null; daily: DailyRow[]; games: GameRow[]; retention: RetentionRow[] }

/** Postgres insufficient_privilege: signed in, but not on the admin list. */
const NOT_ADMIN = '42501'

export default function AnalyticsPage() {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionKnown, setSessionKnown] = useState(!hasBackend)
  const [notAdmin, setNotAdmin] = useState(false)
  const [overview, setOverview] = useState<Overview | null>(null)
  const [daily, setDaily] = useState<DailyRow[]>([])
  const [games, setGames] = useState<GameRow[]>([])
  const [retention, setRetention] = useState<RetentionRow[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Follow the auth session.
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setSessionKnown(true))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); setNotAdmin(false) })
    return () => sub.subscription.unsubscribe()
  }, [])

  // Load the dashboard once signed in; the server decides whether we may.
  useEffect(() => {
    if (!supabase || !session) return
    let alive = true
    setLoading(true); setError(null)
    supabase.rpc('analytics_dashboard').then(({ data, error }) => {
      if (!alive) return
      if (error) {
        if (error.code === NOT_ADMIN) setNotAdmin(true)
        else setError(error.message)
      } else {
        const d = data as Dashboard
        setOverview(d.overview ?? null)
        setDaily(d.daily ?? [])
        setGames(d.games ?? [])
        setRetention(d.retention ?? [])
      }
      setLoading(false)
    })
    return () => { alive = false }
  }, [session?.user.id])

  return (
    <div className="max-w-3xl mx-auto px-4 pt-6 pb-16">
      <div className="flex items-center gap-2 mb-1">
        <BarChart3 className="w-6 h-6 text-ochre-500" />
        <h1 className="text-3xl font-black text-umber-700">Takwimu (Statistics)</h1>
      </div>
      <p className="text-umber-400 text-sm mb-6">
        Watu wangapi wanacheza, na mara ngapi (How many people play, and how often)
      </p>

      {!hasBackend ? (
        <NoBackend />
      ) : !sessionKnown ? null : !session ? (
        <AdminSignIn />
      ) : notAdmin ? (
        <NotAdmin email={session.user.email ?? ''} />
      ) : loading ? (
        <div className="text-center text-umber-400 text-sm py-10">
          Inapakia takwimu… (Loading statistics…)
        </div>
      ) : (
        <>
          {error && (
            <div className="bg-maasai-100 text-maasai-700 rounded-2xl px-4 py-3 text-sm mb-5">
              Baadhi ya takwimu hazikupatikana (Some statistics could not be loaded): {error}.
              {' '}Hakikisha umeendesha (Make sure you have run) <code>supabase/analytics.sql</code>.
            </div>
          )}

          {/* Headline metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <Metric icon={<Users className="w-4 h-4" />} label="Watumiaji (Users)" value={overview?.total_users ?? 0}
              hint="Vifaa vyote vilivyocheza (All devices that have played)" />
            <Metric icon={<Activity className="w-4 h-4" />} label="Vipindi (Sessions)" value={overview?.total_sessions ?? 0}
              hint="Ziara zote (All visits)" />
            <Metric icon={<Gamepad2 className="w-4 h-4" />} label="Michezo (Games)" value={overview?.total_plays ?? 0}
              hint="Michezo iliyoanzishwa (Games started)" />
            <Metric icon={<Repeat className="w-4 h-4" />} label="Tukio (Events)" value={overview?.total_events ?? 0}
              hint="Matukio yote (All events)" />
          </div>

          {/* Active users window */}
          <Card title="Watumiaji hai (Active users)">
            <div className="grid grid-cols-3 gap-3 text-center">
              <ActiveStat label="Leo (Today, 24h)" value={overview?.active_users_1d ?? 0} />
              <ActiveStat label="Wiki (Week, 7d)" value={overview?.active_users_7d ?? 0} />
              <ActiveStat label="Mwezi (Month, 30d)" value={overview?.active_users_30d ?? 0} />
            </div>
          </Card>

          {/* Daily trend */}
          <Card title="Mwenendo wa kila siku (Daily trend)">
            {daily.length === 0
              ? <Empty text="Bado hakuna matukio. (No events yet.)" />
              : <DailyChart rows={daily.slice(-30)} />}
          </Card>

          {/* Per-game popularity */}
          <Card title="Michezo maarufu (Most popular games)">
            {games.length === 0
              ? <Empty text="Bado hakuna michezo iliyorekodiwa. (No games recorded yet.)" />
              : <GameBars rows={games} />}
          </Card>

          {/* Engagement / stickiness */}
          <Card title="Wanaorudi (Returning players)">
            {retention.length === 0
              ? <Empty text="Bado hakuna data ya kutosha. (Not enough data yet.)" />
              : <Retention rows={retention} />}
          </Card>
        </>
      )}
    </div>
  )
}

// ── Pieces ────────────────────────────────────────────────────────────────────
function Metric({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: number; hint: string }) {
  return (
    <div className="bg-white rounded-2xl p-4 shadow-soft">
      <div className="flex items-center gap-1.5 text-umber-400 mb-1.5">{icon}
        <span className="text-[11px] font-bold uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-2xl font-black text-umber-700 leading-none">{value.toLocaleString()}</p>
      <p className="text-umber-300 text-[11px] mt-1">{hint}</p>
    </div>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-3xl p-5 shadow-card mb-5">
      <h2 className="font-black text-umber-700 mb-4">{title}</h2>
      {children}
    </div>
  )
}

function ActiveStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-sand-100 rounded-2xl py-4">
      <p className="text-2xl font-black text-umber-700">{value.toLocaleString()}</p>
      <p className="text-umber-400 text-[11px] font-semibold uppercase tracking-wide mt-0.5">{label}</p>
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return <p className="text-umber-400 text-sm text-center py-6">{text}</p>
}

// Simple CSS bar chart of active users per day (last 30 days).
function DailyChart({ rows }: { rows: DailyRow[] }) {
  const max = Math.max(1, ...rows.map(r => r.active_users))
  return (
    <div>
      <div className="flex items-end gap-1 h-40">
        {rows.map(r => (
          <div key={r.day} className="flex-1 flex flex-col justify-end group relative">
            <div className="w-full bg-ochre-400 rounded-t-md hover:bg-ochre-500 transition-colors"
              style={{ height: `${(r.active_users / max) * 100}%`, minHeight: r.active_users ? '3px' : '0' }} />
            <div className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap
              bg-umber-700 text-white text-[10px] rounded-md px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
              {r.day.slice(5)}: {r.active_users} watu (people) · {r.plays} michezo (games)
            </div>
          </div>
        ))}
      </div>
      <div className="flex justify-between text-umber-300 text-[10px] mt-2">
        <span>{rows[0]?.day.slice(5)}</span>
        <span>Watumiaji hai kwa siku (Active users per day)</span>
        <span>{rows[rows.length - 1]?.day.slice(5)}</span>
      </div>
    </div>
  )
}

function GameBars({ rows }: { rows: GameRow[] }) {
  const max = Math.max(1, ...rows.map(r => r.plays))
  return (
    <div className="space-y-3">
      {rows.map(r => (
        <div key={r.game}>
          <div className="flex items-center justify-between text-sm mb-1">
            <span className="font-semibold text-umber-700">{gameLabel(r.game)}</span>
            <span className="text-umber-400 text-xs">
              {r.plays.toLocaleString()} michezo (games) · {r.players} watu (people)
              {r.completion_rate != null && ` · ${r.completion_rate}% wamemaliza (completed)`}
            </span>
          </div>
          <div className="h-2.5 bg-sand-100 rounded-full overflow-hidden">
            <div className="h-full bg-savanna-500 rounded-full" style={{ width: `${(r.plays / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  )
}

function Retention({ rows }: { rows: RetentionRow[] }) {
  const order = ['1 day', '2-3 days', '4-7 days', '8+ days']
  const sorted = [...rows].sort((a, b) => order.indexOf(a.bucket) - order.indexOf(b.bucket))
  const total = Math.max(1, sorted.reduce((s, r) => s + r.users, 0))
  return (
    <div className="space-y-2.5">
      {sorted.map(r => {
        const pct = Math.round((r.users / total) * 100)
        return (
          <div key={r.bucket} className="flex items-center gap-3">
            <span className="w-16 text-umber-500 text-xs font-semibold">{r.bucket}</span>
            <div className="flex-1 h-4 bg-sand-100 rounded-full overflow-hidden">
              <div className="h-full bg-saffron-400 rounded-full" style={{ width: `${pct}%` }} />
            </div>
            <span className="w-24 text-right text-umber-500 text-xs">{r.users} watu (people) · {pct}%</span>
          </div>
        )
      })}
      <p className="text-umber-300 text-[11px] pt-1">
        Idadi ya siku tofauti kila kifaa kimecheza. (Number of separate days each device has played.)
      </p>
    </div>
  )
}

// Email-code sign-in for admins. `shouldCreateUser: false` so this page can't
// be used to create accounts — an admin signs up through the game first.
function AdminSignIn() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const send = async () => {
    if (!supabase || !/^\S+@\S+\.\S+$/.test(email)) { setErr('Weka barua pepe sahihi. (Enter a valid email.)'); return }
    setBusy(true); setErr(null)
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false } })
    setBusy(false)
    if (error) setErr(error.message)
    else setSent(true)
  }

  const verify = async () => {
    if (!supabase) return
    setBusy(true); setErr(null)
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    setBusy(false)
    if (error) setErr('Namba si sahihi au imepitwa na wakati. (Wrong or expired code.)')
  }

  const input = 'w-full px-3 py-2.5 rounded-xl border-2 border-sand-200 focus:border-ochre-400 outline-none font-semibold text-umber-700'

  return (
    <div className="bg-white rounded-3xl p-6 shadow-card max-w-sm mx-auto text-center">
      <div className="w-12 h-12 rounded-full bg-sand-200 flex items-center justify-center mx-auto mb-3">
        <Lock className="w-6 h-6 text-umber-500" />
      </div>
      <h2 className="font-black text-umber-700 mb-1">Takwimu ni za ndani (Statistics are internal)</h2>
      <p className="text-umber-400 text-sm mb-5">
        {sent
          ? 'Weka namba uliyotumiwa kwa barua pepe. (Enter the code we emailed you.)'
          : 'Ingia kwa barua pepe ya msimamizi. (Sign in with an admin email.)'}
      </p>
      {!sent ? (
        <input value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') send() }}
          type="email" autoComplete="email" placeholder="Barua pepe (Email)" autoFocus className={input} />
      ) : (
        <input value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 10))}
          onKeyDown={e => { if (e.key === 'Enter') verify() }}
          inputMode="numeric" autoComplete="one-time-code" placeholder="000000" autoFocus
          className={`${input} text-center tracking-[0.3em]`} />
      )}
      {err && <p className="text-maasai-600 text-sm mt-3">{err}</p>}
      <button onClick={sent ? verify : send} disabled={busy} className="w-full btn-primary mt-4 disabled:opacity-60">
        {busy ? '…' : sent ? 'Thibitisha (Verify)' : 'Tuma namba (Send code)'}
      </button>
    </div>
  )
}

function NotAdmin({ email }: { email: string }) {
  return (
    <div className="bg-white rounded-3xl p-6 shadow-card max-w-sm mx-auto text-center">
      <p className="text-umber-700 font-bold mb-2">Huna ruhusa (No access)</p>
      <p className="text-umber-400 text-sm mb-4">
        {email || 'Akaunti hii'} si msimamizi. (This account is not an admin.) Ongeza kwenye
        {' '}(Add it to) <code>public.analytics_admins</code> — angalia (see) <code>supabase/analytics.sql</code>.
      </p>
      <button onClick={() => { void supabase?.auth.signOut() }}
        className="w-full bg-white border-2 border-sand-200 text-umber-600 font-semibold py-2.5 rounded-full flex items-center justify-center gap-2">
        <LogOut className="w-4 h-4" /> Toka (Sign out)
      </button>
    </div>
  )
}

function NoBackend() {
  return (
    <div className="bg-white rounded-3xl p-6 shadow-card text-center">
      <p className="text-umber-600 mb-3">
        Takwimu zinahitaji seva ya Supabase. (Statistics require a Supabase server.)
        {' '}Weka (Set) <code>VITE_SUPABASE_URL</code> na (and)
        {' '}<code>VITE_SUPABASE_ANON_KEY</code>, kisha endesha (then run)
        {' '}<code>supabase/analytics.sql</code>.
      </p>
      <p className="text-umber-400 text-sm">
        Bila seva, mchezo hukimbia lakini hakuna takwimu zinazokusanywa.
        {' '}(Without a server the game still runs, but no statistics are collected.)
      </p>
    </div>
  )
}
