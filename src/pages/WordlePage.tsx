import { ChevronLeft } from 'lucide-react'
import { WordLength } from '../lib/wordleConfig'
import { getWordleConfig } from '../lib/wordleVariants'
import Wordle from '../components/Wordle'
import { navigate } from '../lib/router'
import { useT } from '../lib/i18n'

export default function WordlePage({ length }: { length: WordLength }) {
  const config = getWordleConfig(length)
  const t = useT()
  return (
    <div className="max-w-3xl mx-auto pt-3">
      <div className="px-4 flex items-center gap-2 mb-1">
        <button onClick={() => navigate('/games')} className="text-umber-400 flex items-center gap-1 text-sm">
          <ChevronLeft className="w-4 h-4"/> {t('Michezo zaidi', 'More games')}
        </button>
      </div>
      <div className="text-center mb-2 px-4">
        <h1 className="text-2xl font-black text-umber-700 leading-tight">{config.label}</h1>
        <p className="text-umber-400 text-xs">{t(config.sublabel, config.sublabelEn)} · {t('Moja kwa siku', 'One a day')}</p>
      </div>
      {/* length in key forces a fresh game state when switching variants */}
      <Wordle key={length} config={config} />
    </div>
  )
}
