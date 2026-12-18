import { useState, useMemo, useEffect } from 'react'
import { Trophy, Pencil, Check, Flame } from 'lucide-react'
import {
  getDailyBoard, getAllTimeBoard, syncPendingResults,
  getPlayerName, setPlayerName, validatePlayerName, getPlayerStats, Board, LeaderRow,
} from '../lib/leaderboard'
import { hasBackend } from '../lib/supabase'
import { getDayIndex } from '../lib/wordle'
import { useLang, useT } from '../lib/i18n'

const EMPTY_BOARD: Board = { rows: [], playerRank: null, source: 'shared', error: null }

type Tab = 'today' | 'alltime'

function RankList({ rows, playerRank }: { rows: LeaderRow[]; playerRank: number | null }) {
  // Show the top 10, and always the player's own row even if further down.
  const top = rows.slice(0, 10)
  const playerInTop = playerRank !== null && playerRank <= 10
  const playerRow = playerRank !== null && !playerInTop ? rows[playerRank - 1] : null

  const medal = (i: number) => (i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}`)

  return (
    <div className="space-y-1.5">
      {top.map((r, i) => (
        <Row key={i} rank={i + 1} label={medal(i)} row={r} />
      ))}
      {playerRow && (
        <>
          <p className="text-center text-umber-300 text-xs py-1">···</p>
          <Row rank={playerRank!} label={`${playerRank}`} row={playerRow} />
        </>
      )}
    </div>
  )
}

function Row({ rank, label, row }: { rank: number; label: string; row: LeaderRow }) {
  const t = useT()
  return (
    <div className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${
      row.isPlayer ? 'bg-ochre-100 border-2 border-ochre-300' : 'bg-white shadow-soft'
    }`}>
      <div className={`w-8 text-center font-black ${rank <= 3 ? 'text-lg' : 'text-umber-400 text-sm'}`}>{label}</div>
      <div className="flex-1 min-w-0">
        <p className={`font-bold truncate ${row.isPlayer ? 'text-ochre-700' : 'text-umber-700'}`}>
          {row.name}{row.isPlayer && row.name !== t('Wewe', 'You') && t(' (wewe)', ' (you)')}
        </p>
        <p className="text-umber-400 text-xs">{row.detail}</p>
      </div>
      <div className="font-black text-umber-700">{row.points}<span className="text-umber-300 text-xs font-semibold ml-1">pt</span></div>
    </div>
  )
}

export default function LeaderboardPage() {
  const t = useT()
  const lang = useLang()
  const [tab, setTab] = useState<Tab>('today')
  const [name, setName] = useState(getPlayerName())
  const [editing, setEditing] = useState(getPlayerName() === '')
  const [tick, setTick] = useState(0) // bump to recompute after name save

  const day = getDayIndex()
  const [daily, setDaily] = useState<Board>(EMPTY_BOARD)
  const [allTime, setAllTime] = useState<Board>(EMPTY_BOARD)
  const [loading, setLoading] = useState(true)
  const [syncError, setSyncError] = useState<string | null>(null)
  const stats = useMemo(() => getPlayerStats(), [tick])

  useEffect(() => {
    let alive = true
    setLoading(true)
    // Push up any finished day that never reached the shared board before
    // reading it back, so a submit that failed earlier heals on this visit.
    syncPendingResults()
      .then(outcome => { if (alive) setSyncError(outcome.error) })
      .then(() => Promise.all([getDailyBoard(day), getAllTimeBoard()]))
      .then(([d, a]) => {
        if (!alive) return
        setDaily(d); setAllTime(a)
      })
      .catch(e => {
        // Never leave the page stuck on the loading state.
        console.warn('leaderboard load failed:', e)
        if (alive) setSyncError(e instanceof Error ? e.message : String(e))
      })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [day, tick, lang]) // lang: row details are built in lib code at fetch time

  const [nameError, setNameError] = useState<string | null>(null)
  const saveName = async () => {
    const problem = await validatePlayerName(name)
    if (problem) { setNameError(problem); return }
    setNameError(null)
    setPlayerName(name)
    setEditing(false)
    // Publish anything not yet on the board under the new name (rows are
    // append-only, so already-published games keep the name they were sent
    // with), then refresh the boards.
    syncPendingResults().finally(() => setTick(t => t + 1))
  }

  const board = tab === 'today' ? daily : allTime

  return (
    <div className="max-w-2xl mx-auto px-4 pt-6 pb-16">
      <div className="flex items-center gap-2 mb-1">
        <Trophy className="w-6 h-6 text-ochre-500"/>
        <h1 className="text-3xl font-black text-umber-700">{t('Viongozi', 'Leaderboard')}</h1>
      </div>
      <p className="text-umber-400 text-sm mb-5">{t('Nafasi yako kwenye michezo ya leo', "Your standing in today's games")}</p>

      {/* Player name + stats */}
      <div className="bg-white rounded-3xl p-5 shadow-card mb-5">
        <div className="flex items-center justify-between mb-4">
          {editing ? (
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <input value={name} onChange={e => setName(e.target.value)} maxLength={20} placeholder={t('Jina lako', 'Your name')}
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border-2 border-sand-200 focus:border-ochre-400 outline-none font-semibold text-umber-700"/>
              <button onClick={saveName} className="btn-primary !px-4 !py-2 flex items-center gap-1"><Check className="w-4 h-4"/> {t('Hifadhi', 'Save')}</button>
              {nameError && <p className="basis-full text-maasai-600 text-sm">{nameError}</p>}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <p className="font-black text-umber-700 text-lg">{getPlayerName() || t('Wewe', 'You')}</p>
              <button onClick={() => setEditing(true)} className="text-umber-400" aria-label={t('Badilisha jina', 'Change name')}><Pencil className="w-4 h-4"/></button>
            </div>
          )}
        </div>
        <div className="grid grid-cols-4 gap-2 text-center">
          <Stat label={t('Michezo', 'Played')} value={stats.played} />
          <Stat label={t('Ushindi %', 'Win %')} value={`${stats.winRate}`} />
          <Stat label={t('Pointi', 'Points')} value={stats.totalPoints} />
          <Stat label={t('Mfululizo', 'Streak')} value={stats.currentStreak} icon={<Flame className="w-3.5 h-3.5 text-maasai-500 inline"/>} />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4 bg-sand-200 rounded-full p-1">
        {(['today', 'alltime'] as Tab[]).map(k => (
          <button key={k} onClick={() => setTab(k)}
            className={`flex-1 py-2.5 rounded-full font-bold text-sm transition-all ${
              tab === k ? 'bg-white text-umber-700 shadow-soft' : 'text-umber-400'
            }`}>
            {k === 'today' ? t('Leo', 'Today') : t('Wakati wote', 'All time')}
          </button>
        ))}
      </div>

      {board.playerRank && (
        <div className="text-center mb-4 text-umber-500 text-sm">
          {t('Uko nafasi ya', "You're ranked")} <strong className="text-ochre-600">#{board.playerRank}</strong> {tab === 'today' ? t('leo', 'today') : t('msimu huu', 'this season')}
        </div>
      )}
      {tab === 'today' && !daily.playerRank && (
        <div className="text-center mb-4 text-umber-400 text-sm bg-sand-200 rounded-2xl py-3 px-4">
          {t('Cheza mchezo wowote wa leo ili ujiunge na ubao.', "Play any of today's games to join the board.")}
        </div>
      )}

      {/* A score that couldn't be published would otherwise fail silently, and
          the player would just never appear on the board. */}
      {syncError && (
        <div className="mb-4 text-center text-sm bg-red-100 border border-red-300 text-red-700 rounded-2xl py-3 px-4">
          {t('Alama yako haikuweza kutumwa kwenye ubao wa pamoja. Tutajaribu tena utakapofungua ukurasa huu.', "Your score couldn't be sent to the shared board. We'll try again next time you open this page.")}
        </div>
      )}

      {/* The board couldn't be read, so only the player's own row is showing —
          say so, rather than let it look like they're the only one playing. */}
      {!loading && board.error && board.rows.length > 0 && (
        <div className="mb-4 text-center text-sm bg-sand-200 text-umber-600 rounded-2xl py-3 px-4">
          {t('Imeshindikana kupakia ubao wa pamoja — unaona alama zako tu kwa sasa. Jaribu tena baadaye.',
            "Couldn't load the shared leaderboard — you're only seeing your own scores for now. Try again later.")}
        </div>
      )}

      {loading ? (
        <div className="text-center text-umber-400 text-sm py-10">{t('Inapakia viongozi…', 'Loading leaderboard…')}</div>
      ) : board.rows.length === 0 ? (
        <div className="text-center text-umber-400 text-sm bg-white rounded-2xl py-8 px-4 shadow-soft">
          {board.error
            ? t('Imeshindikana kupakia ubao wa viongozi. Angalia mtandao kisha jaribu tena.', "Couldn't load the leaderboard. Check your connection and try again.")
            : t('Bado hakuna alama — kuwa wa kwanza kwenye ubao!', 'No scores yet — be the first on the board!')}
        </div>
      ) : (
        <RankList rows={board.rows} playerRank={board.playerRank} />
      )}

      <p className="text-umber-300 text-[11px] text-center mt-6 leading-relaxed">
        {hasBackend && board.source === 'shared'
          ? t('Alama zinashirikiwa moja kwa moja kwa wachezaji wote. Utaonekana ukimaliza Neno la Leo la leo.', "Scores are shared live with all players. You'll appear once you finish today's Neno la Leo.")
          : t('Alama zako zimehifadhiwa kwenye kifaa hiki.', 'Your scores are saved on this device.')}
      </p>
    </div>
  )
}

function Stat({ label, value, icon }: { label: string; value: string | number; icon?: React.ReactNode }) {
  return (
    <div className="bg-sand-100 rounded-2xl py-3">
      <p className="text-xl font-black text-umber-700">{icon}{value}</p>
      <p className="text-umber-400 text-[11px] font-semibold uppercase tracking-wide">{label}</p>
    </div>
  )
}
