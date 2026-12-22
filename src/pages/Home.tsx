import { WORDLE_5 } from '../lib/wordle5'
import Wordle from '../components/Wordle'
import { getDayIndex } from '../lib/wordle'
import { useT } from '../lib/i18n'
import { editionNumber } from '../lib/site'

export default function Home() {
  const config = WORDLE_5
  const t = useT()
  const dayNumber = editionNumber(getDayIndex())

  return (
    <div className="max-w-3xl mx-auto pt-4">
      <div className="text-center mb-2 px-4">
        <h1 className="text-2xl font-black text-umber-700 leading-tight">Neno la Leo</h1>
        <p className="text-umber-400 text-xs">{t('Neno la siku', 'Word of the day')} · #{dayNumber}</p>
      </div>
      <Wordle config={config} />
    </div>
  )
}
