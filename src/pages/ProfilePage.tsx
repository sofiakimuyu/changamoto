import { useEffect, useState } from 'react'
import { User, Pencil, Check, Flame, Trophy, LogOut, Mail, Trash2 } from 'lucide-react'
import {
  getProfileStats, getAllTimeBoard, syncPendingResults,
  getPlayerName, setPlayerName, validatePlayerName, getFullName, GameId, ProfileStats,
} from '../lib/leaderboard'
import { useAuth, signOut, deleteAccount, clearLocalData } from '../lib/auth'
import { hasBackend } from '../lib/supabase'
import { MAX_ROWS } from '../lib/wordle'
import { navigate } from '../lib/router'
import SignUpModal from '../components/SignUpModal'
import { useT, useLang, setLang, plural, Lang } from '../lib/i18n'
import FeedbackLink from '../components/FeedbackLink'

const EMPTY: ProfileStats = {
  played: 0, wins: 0, winRate: 0, totalPoints: 0, currentStreak: 0, bestStreak: 0,
  daysPlayed: 0, byGame: [], guessDistribution: Array.from({ length: MAX_ROWS }, () => 0),
  source: 'shared', error: null,
}

// Matches the cards on Michezo Zaidi so a game reads the same wherever it appears.
const GAME_META: Record<GameId, { emoji: string; title: string }> = {
  'wordle-3': { emoji: '🔤', title: 'Neno la Herufi 3' },
  'wordle-4': { emoji: '🔡', title: 'Neno la Herufi 4' },
  'wordle-5': { emoji: '🟩', title: 'Neno la Leo' },
  'wordle-6': { emoji: '🔠', title: 'Neno la Herufi 6' },
  'wordsearch': { emoji: '🔍', title: 'Tafuta Maneno' },
  'pairmatch': { emoji: '🧩', title: 'Oanisha Maneno' },
}

export default function ProfilePage() {
  const t = useT()
  const { member, loading: authLoading } = useAuth()
  const [name, setName] = useState(getPlayerName())
  const [editing, setEditing] = useState(false)
  const [showLogin, setShowLogin] = useState(false)
  const [tick, setTick] = useState(0)

  const [stats, setStats] = useState<ProfileStats>(EMPTY)
  const [rank, setRank] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    // Publish anything still pending before reading the history back, so a
    // result that failed to submit earlier is counted on this visit.
    syncPendingResults()
      .then(() => Promise.all([getProfileStats(), getAllTimeBoard()]))
      .then(([s, board]) => {
        if (!alive) return
        setStats(s)
        setRank(board.playerRank)
      })
      .catch(e => { console.warn('profile load failed:', e) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [tick, member?.id])

  const [nameError, setNameError] = useState<string | null>(null)
  const saveName = async () => {
    const problem = await validatePlayerName(name)
    if (problem) { setNameError(problem); return }
    setNameError(null)
    setPlayerName(name)
    setEditing(false)
    // Rows are append-only, so only games not yet on the board pick up the new
    // name; refresh once they have.
    syncPendingResults().finally(() => setTick(t => t + 1))
  }

  const displayName = getPlayerName() || t('Mchezaji', 'Player')
  const fullName = getFullName()
  const initial = displayName.trim().charAt(0).toUpperCase() || '?'
  const bestGuess = stats.guessDistribution.reduce((max, n) => Math.max(max, n), 0)

  return (
    <div className="max-w-2xl mx-auto px-4 pt-6 pb-16">
      <div className="flex items-center gap-2 mb-1">
        <User className="w-6 h-6 text-ochre-500" />
        <h1 className="text-3xl font-black text-umber-700">{t('Wasifu wangu', 'My profile')}</h1>
      </div>
      <p className="text-umber-400 text-sm mb-5">{t('Takwimu zako kwenye michezo yote', 'Your stats across every game')}</p>

      {/* Identity card */}
      <div className="bg-white rounded-3xl p-5 shadow-card mb-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-ochre-100 text-ochre-700 flex items-center justify-center text-2xl font-black shrink-0">
            {initial}
          </div>
          <div className="flex-1 min-w-0">
            {editing ? (
              <div className="flex flex-wrap items-center gap-2">
                <input value={name} onChange={e => setName(e.target.value)} maxLength={20} placeholder={t('Jina la mtumiaji', 'Username')}
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl border-2 border-sand-200 focus:border-ochre-400 outline-none font-semibold text-umber-700" />
                <button onClick={saveName} className="btn-primary !px-4 !py-2 flex items-center gap-1">
                  <Check className="w-4 h-4" /> {t('Hifadhi', 'Save')}
                </button>
                {nameError && <p className="basis-full text-maasai-600 text-sm">{nameError}</p>}
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <p className="font-black text-umber-700 text-lg truncate">{displayName}</p>
                  <button onClick={() => { setName(getPlayerName()); setEditing(true) }}
                    className="text-umber-400 shrink-0" aria-label={t('Badilisha jina la mtumiaji', 'Change username')}>
                    <Pencil className="w-4 h-4" />
                  </button>
                </div>
                {/* The real name, when the player gave one at sign-up. Only ever
                    shown to them — the board prints the username above. */}
                {fullName && <p className="text-umber-500 text-sm truncate">{fullName}</p>}
                <p className="text-umber-400 text-sm truncate">
                  {member ? (member.email || t('Umeingia', 'Signed in')) : t('Unacheza kwenye kifaa hiki pekee', 'Playing on this device only')}
                </p>
              </>
            )}
          </div>
        </div>

        {/* A rank means nothing until something has been played — and the
            fallback board seats the player even with no games. */}
        {rank !== null && stats.played > 0 && (
          <div className="mt-4 flex items-center gap-2 bg-sand-100 rounded-2xl px-4 py-3">
            <Trophy className="w-4 h-4 text-ochre-500 shrink-0" />
            <p className="text-umber-500 text-sm">
              {t('Uko nafasi ya', "You're ranked")} <strong className="text-ochre-600">#{rank}</strong> {t('msimu huu', 'this season')}
            </p>
            <button onClick={() => navigate('/leaderboard')}
              className="ml-auto text-ochre-600 text-sm font-bold shrink-0">{t('Ubao →', 'Board →')}</button>
          </div>
        )}

        {member ? (
          <button onClick={() => signOut()}
            className="w-full mt-4 bg-white border-2 border-sand-200 text-umber-600 font-semibold py-2.5 rounded-full flex items-center justify-center gap-2">
            <LogOut className="w-4 h-4" /> {t('Toka', 'Sign out')}
          </button>
        ) : !authLoading && (
          // Signed out: the stats below are only what this device has. Signing in
          // is what makes them follow the player everywhere.
          <div className="mt-4 bg-sand-100 rounded-2xl p-4">
            <p className="text-umber-500 text-sm mb-3">
              {t('Fungua akaunti ili takwimu zako zihifadhiwe na zikufuate kwenye vifaa vyote.', 'Create an account to save your stats and take them with you on every device.')}
            </p>
            <button onClick={() => setShowLogin(true)}
              className="w-full btn-primary flex items-center justify-center gap-2">
              <Mail className="w-4 h-4" /> {t('Ingia au jisajili', 'Sign in or sign up')}
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="text-center text-umber-400 text-sm py-10">{t('Inapakia takwimu…', 'Loading stats…')}</div>
      ) : stats.played === 0 ? (
        <div className="bg-white rounded-3xl py-8 px-4 shadow-soft text-center">
          <p className="text-umber-500 text-sm mb-4">{t('Bado hujamaliza mchezo wowote.', "You haven't finished a game yet.")}</p>
          <button onClick={() => navigate('/')} className="btn-primary">{t('Cheza Neno la Leo', 'Play Neno la Leo')}</button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 mb-4">
            <Stat label={t('Michezo', 'Played')} value={stats.played} />
            <Stat label={t('Ushindi', 'Wins')} value={stats.wins} />
            <Stat label={t('Ushindi %', 'Win %')} value={stats.winRate} />
            <Stat label={t('Pointi', 'Points')} value={stats.totalPoints} />
            <Stat label={t('Mfululizo', 'Streak')} value={stats.currentStreak}
              icon={<Flame className="w-3.5 h-3.5 text-maasai-500 inline" />} />
            <Stat label={t('Rekodi', 'Best streak')} value={stats.bestStreak} />
          </div>

          {/* Per-game breakdown */}
          <div className="bg-white rounded-3xl p-5 shadow-card mb-4">
            <h2 className="font-black text-umber-700 mb-3">{t('Kwa mchezo', 'By game')}</h2>
            <div className="space-y-2">
              {stats.byGame.map(g => (
                <div key={g.game} className="flex items-center gap-3 bg-sand-100 rounded-2xl px-4 py-3">
                  <span className="text-xl shrink-0">{GAME_META[g.game].emoji}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-umber-700 truncate">{GAME_META[g.game].title}</p>
                    <p className="text-umber-400 text-xs">{t(`michezo ${g.played} · ushindi ${g.wins}`, `${plural(g.played, 'game')} · ${plural(g.wins, 'win')}`)}</p>
                  </div>
                  <div className="font-black text-umber-700 shrink-0">
                    {g.points}<span className="text-umber-300 text-xs font-semibold ml-1">pt</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Wordle guess distribution */}
          {bestGuess > 0 && (
            <div className="bg-white rounded-3xl p-5 shadow-card mb-4">
              <h2 className="font-black text-umber-700 mb-1">{t('Ulivyotatua Neno', 'How you solved Neno')}</h2>
              <p className="text-umber-400 text-xs mb-3">{t('Idadi ya majaribu kwenye maneno uliyotatua', 'Number of guesses on the words you solved')}</p>
              <div className="space-y-1.5">
                {stats.guessDistribution.map((n, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="w-4 text-umber-400 text-sm font-bold shrink-0">{i + 1}</span>
                    <div className="flex-1 bg-sand-100 rounded-full h-6 overflow-hidden flex items-center">
                      {n > 0 ? (
                        // Never narrower than the count it has to fit.
                        <div className="h-full bg-savanna-500 rounded-full flex items-center justify-end px-2 min-w-[1.75rem]"
                          style={{ width: `${(n / bestGuess) * 100}%` }}>
                          <span className="text-white text-xs font-bold">{n}</span>
                        </div>
                      ) : (
                        <span className="text-umber-300 text-xs font-bold px-2">0</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-umber-300 text-[11px] text-center leading-relaxed">
            {stats.error
              ? t('Imeshindikana kusoma historia ya pamoja — hizi ni takwimu za kifaa hiki.', "Couldn't read your shared history — these are this device's stats.")
              : hasBackend && stats.source === 'shared'
                ? t('Takwimu hizi zinatoka kwenye akaunti yako na zinajumuisha vifaa vyote.', 'These stats come from your account and include all your devices.')
                : t('Takwimu hizi zimehifadhiwa kwenye kifaa hiki.', 'These stats are saved on this device.')}
          </p>
        </>
      )}

      <LanguagePicker />

      <div className="bg-white rounded-3xl p-5 shadow-card mt-4">
        <h2 className="font-black text-umber-700 mb-1">{t('Maoni', 'Feedback')}</h2>
        <p className="text-umber-400 text-sm mb-3">
          {t('Umepata tatizo, una wazo, au neno ungependa kuona? Tuandikie — tunasoma kila ujumbe.',
             'Found a problem, have an idea, or a word you’d like to see? Write to us — we read every message.')}
        </p>
        <FeedbackLink className="!text-left" />
      </div>

      {!authLoading && <DataControls signedIn={!!member} onDone={() => setTick(t => t + 1)} />}

      {showLogin && <SignUpModal onClose={() => { setShowLogin(false); setTick(t => t + 1) }} />}
    </div>
  )
}

/**
 * Erase-my-data controls. A member deletes their account on the server (email,
 * names, every score); an anonymous player clears what this browser holds. Both
 * ask for a second tap, since neither can be undone.
 */
function DataControls({ signedIn, onDone }: { signedIn: boolean; onDone: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const t = useT()

  const run = async () => {
    setBusy(true); setError(null)
    if (signedIn) {
      const { error } = await deleteAccount()
      setBusy(false)
      if (error) { setError(error); return }
    } else {
      clearLocalData()
      setBusy(false)
    }
    setConfirming(false); setDone(true); onDone()
  }

  if (done) {
    return (
      <p className="mt-8 text-center text-savanna-600 text-sm font-semibold">
        {signedIn ? t('Akaunti yako imefutwa.', 'Your account has been deleted.') : t('Data ya kifaa hiki imefutwa.', "This device's data has been cleared.")}
      </p>
    )
  }

  return (
    <div className="mt-8 text-center">
      {!confirming ? (
        <button onClick={() => setConfirming(true)}
          className="text-umber-400 text-xs font-semibold underline inline-flex items-center gap-1">
          <Trash2 className="w-3.5 h-3.5" />
          {signedIn ? t('Futa akaunti', 'Delete account') : t('Futa data ya kifaa hiki', "Clear this device's data")}
        </button>
      ) : (
        <div className="bg-maasai-100 rounded-2xl p-4 text-left">
          <p className="text-maasai-700 text-sm mb-3">
            {signedIn
              ? t('Hii itafuta kabisa barua pepe, majina na alama zako zote kwenye ubao. Haiwezi kurudishwa.', 'This permanently deletes your email, names and all your scores. It cannot be undone.')
              : t('Hii itafuta matokeo, jina na kitambulisho kilichohifadhiwa kwenye kivinjari hiki.', 'This clears the results, name and id stored in this browser.')}
          </p>
          {error && <p className="text-maasai-700 text-sm font-semibold mb-3">{error}</p>}
          <div className="flex gap-2">
            <button onClick={run} disabled={busy}
              className="flex-1 bg-maasai-600 text-white font-semibold py-2.5 rounded-full disabled:opacity-60">
              {busy ? t('Inafuta…', 'Deleting…') : t('Ndiyo, futa', 'Yes, delete')}
            </button>
            <button onClick={() => { setConfirming(false); setError(null) }} disabled={busy}
              className="flex-1 bg-white border-2 border-sand-200 text-umber-600 font-semibold py-2.5 rounded-full">
              {t('Ghairi', 'Cancel')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value, icon }: { label: string; value: string | number; icon?: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl py-3 text-center shadow-soft">
      <p className="text-xl font-black text-umber-700">{icon}{value}</p>
      <p className="text-umber-400 text-[11px] font-semibold uppercase tracking-wide">{label}</p>
    </div>
  )
}

/**
 * Interface language. Lives here rather than in the top bar: the profile is the
 * player's settings page. Each option is labelled in its own language, so it can
 * be found by someone who doesn't read the other one.
 */
function LanguagePicker() {
  const lang = useLang()
  const t = useT()
  const options: { value: Lang; label: string }[] = [
    { value: 'sw', label: 'Kiswahili' },
    { value: 'en', label: 'English' },
  ]
  return (
    <div className="bg-white rounded-3xl p-5 shadow-card mt-4">
      <h2 className="font-black text-umber-700 mb-1">{t('Lugha', 'Language')}</h2>
      <p className="text-umber-400 text-sm mb-3">
        {t('Michezo inabaki kwa Kiswahili; menyu na maelekezo hubadilika.',
           'The games stay in Swahili; menus and instructions change.')}
      </p>
      <div className="flex gap-2 bg-sand-200 rounded-full p-1" role="radiogroup" aria-label={t('Lugha', 'Language')}>
        {options.map(o => (
          <button key={o.value} role="radio" aria-checked={lang === o.value} lang={o.value}
            onClick={() => setLang(o.value)}
            className={`flex-1 py-2.5 rounded-full font-bold text-sm transition-all ${
              lang === o.value ? 'bg-white text-umber-700 shadow-soft' : 'text-umber-400'
            }`}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}
