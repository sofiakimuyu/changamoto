import { useEffect, useState } from 'react'
import { Clock } from 'lucide-react'
import { getDayIndex } from '../lib/wordle'
import { useT } from '../lib/i18n'

// Time until the next daily word. Every game rolls over at midnight UTC (see
// getDayIndex), which is a different local time for every player, so a live
// countdown says when that is without making anyone do timezone arithmetic.

const DAY_MS = 86400000

function msUntilNextDay(): number {
  return (getDayIndex() + 1) * DAY_MS - Date.now()
}

function format(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return [h, m, s].map(n => String(n).padStart(2, '0')).join(':')
}

export default function NextWordCountdown() {
  const t = useT()
  const [startDay] = useState(getDayIndex)
  const [left, setLeft] = useState(msUntilNextDay)

  useEffect(() => {
    const id = setInterval(() => setLeft(msUntilNextDay()), 1000)
    return () => clearInterval(id)
  }, [])

  // Midnight has passed while the sheet was open: the new game needs a reload,
  // since the open game still belongs to yesterday.
  if (getDayIndex() !== startDay) {
    return (
      <button onClick={() => window.location.reload()}
        className="w-full mb-4 bg-savanna-100 text-savanna-700 rounded-2xl py-3 text-sm font-bold">
        {t('Neno jipya liko tayari — bonyeza kucheza', 'A new word is ready — tap to play')}
      </button>
    )
  }

  return (
    <div className="mb-4 flex items-center justify-center gap-2 text-umber-500 text-sm">
      <Clock className="w-4 h-4" />
      <span>{t('Neno jipya baada ya', 'Next word in')}</span>
      <span className="font-black text-umber-700 tabular-nums">{format(left)}</span>
    </div>
  )
}
