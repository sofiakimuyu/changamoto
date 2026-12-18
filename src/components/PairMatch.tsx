import { useEffect, useMemo, useState } from 'react'
import { Check } from 'lucide-react'
import { VOCAB_CATEGORIES } from '../data/vocab-categories'
import { seededShuffle } from '../lib/wordsearch'
import { getDayIndex } from '../lib/wordle'
import { recordResult, submitResult, pointsForPairMatch } from '../lib/leaderboard'
import WinSheet from './WinSheet'
import { useT } from '../lib/i18n'

const ALL_WORDS = VOCAB_CATEGORIES.flatMap(c => c.words)

export default function PairMatch() {
  const dayIdx = getDayIndex()
  const t = useT()

  const puzzlePairs = useMemo(() =>
    seededShuffle(ALL_WORDS, dayIdx).slice(0, 5).map(w => ({
      swahili: w.swahili, english: w.english.split(' / ')[0].split(' (')[0],
    }))
  , [dayIdx])
  const englishShuffled = useMemo(() => seededShuffle(puzzlePairs.map(p => p.english), dayIdx + 1), [puzzlePairs, dayIdx])

  const [selectedSw, setSelectedSw] = useState<string | null>(null)
  const [matched, setMatched] = useState<string[]>([])
  const [matchedEnglish, setMatchedEnglish] = useState<string[]>([])
  const [wrongFlash, setWrongFlash] = useState<string | null>(null)
  const [mistakes, setMistakes] = useState(0)
  const [showWin, setShowWin] = useState(true)
  const puzzleDone = matched.length === puzzlePairs.length
  const points = pointsForPairMatch(mistakes)

  const tapSwahili = (sw: string) => { if (!matched.includes(sw)) setSelectedSw(sw) }
  const tapEnglish = (en: string) => {
    if (!selectedSw || matchedEnglish.includes(en)) return
    const pair = puzzlePairs.find(p => p.swahili === selectedSw)
    if (pair?.english === en) {
      setMatched(m => [...m, selectedSw!]); setMatchedEnglish(m => [...m, en]); setSelectedSw(null)
    } else {
      setMistakes(m => m + 1)
      setWrongFlash(selectedSw); setTimeout(() => { setWrongFlash(null); setSelectedSw(null) }, 700)
    }
  }

  // Score the day's puzzle on the first finish. As with the word search there's
  // no saved game, so recording is idempotent per day to stop a replay
  // re-scoring it with fewer mistakes.
  useEffect(() => {
    if (!puzzleDone) return
    recordResult('pairmatch', dayIdx, true, null, points)
    submitResult(dayIdx, 'pairmatch')
  }, [puzzleDone, dayIdx, points])

  return (
    <div className="px-4 pb-10 max-w-lg mx-auto">
      <h2 className="text-2xl font-black text-umber-700 mb-1">Oanisha Maneno</h2>
      <p className="text-umber-400 text-sm mb-6">{t('Unganisha kila neno la Kiswahili na maana yake ya Kiingereza', 'Match each Swahili word to its English meaning')}</p>

      {puzzleDone ? (
        <div className="text-center py-10">
          <div className="text-6xl mb-4">✦</div>
          <h3 className="text-2xl font-black text-umber-700 mb-2">{t('Umefanikiwa!', 'Well done!')}</h3>
          <p className="text-umber-400 mb-2">{t(`Umeoanisha jozi zote ${puzzlePairs.length}!`, `You matched all ${puzzlePairs.length} pairs!`)}</p>
          <p className="text-umber-600 font-bold mb-6">
            {t('Makosa', 'Mistakes')}: {mistakes} · {t('Pointi', 'Points')}: {points}
          </p>
          {showWin && (
            <WinSheet emoji="✦" title={t('Umeshinda!', 'You won!')}
              subtitle={t(
                `Jozi ${puzzlePairs.length}/${puzzlePairs.length} · Makosa ${mistakes} · Pointi ${points}`,
                `Pairs ${puzzlePairs.length}/${puzzlePairs.length} · ${mistakes} mistakes · ${points} points`)}
              shareText={`Changamoto · Oanisha Maneno · ${puzzlePairs.length}/${puzzlePairs.length} · ${points} pointi`}
              onClose={() => setShowWin(false)} />
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-3">
            <p className="text-xs font-bold text-umber-400 uppercase tracking-widest text-center mb-1">{t('Kiswahili', 'Swahili')}</p>
            {puzzlePairs.map(pair => {
              const isMatched = matched.includes(pair.swahili)
              const isWrong = wrongFlash === pair.swahili
              return (
                <button key={pair.swahili} onClick={() => !isMatched && tapSwahili(pair.swahili)}
                  className={`w-full py-3 px-4 rounded-2xl font-bold text-sm transition-all ${
                    isMatched ? 'bg-savanna-100 text-savanna-700 border-2 border-savanna-300' :
                    isWrong ? 'bg-maasai-100 text-maasai-700 border-2 border-maasai-400 animate-pulse' :
                    selectedSw === pair.swahili ? 'border-2 border-ochre-500 bg-ochre-50 text-ochre-700' :
                              'bg-white border-2 border-sand-200 text-umber-700 shadow-soft'
                  }`}>
                  {pair.swahili} {isMatched && <Check className="inline w-3.5 h-3.5 ml-1"/>}
                </button>
              )
            })}
          </div>
          <div className="space-y-3">
            <p className="text-xs font-bold text-umber-400 uppercase tracking-widest text-center mb-1">{t('Kiingereza', 'English')}</p>
            {englishShuffled.map(en => {
              const isMatched = matchedEnglish.includes(en)
              return (
                <button key={en} onClick={() => !isMatched && tapEnglish(en)}
                  className={`w-full py-3 px-4 rounded-2xl font-semibold text-sm transition-all ${
                    isMatched ? 'bg-savanna-100 text-savanna-700 border-2 border-savanna-300' :
                                'bg-white border-2 border-sand-200 text-umber-600 shadow-soft hover:border-cobalt-300'
                  }`}>
                  {en} {isMatched && <Check className="inline w-3.5 h-3.5 ml-1"/>}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
