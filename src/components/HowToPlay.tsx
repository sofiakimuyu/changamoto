import { X } from 'lucide-react'
import { navigate } from '../lib/router'
import { useT } from '../lib/i18n'

// How-to-play sheet. Shown from the nav ("Jinsi ya kucheza") and once from the
// first-load welcome screen, where closing it drops the player onto the board.
export default function HowToPlay({ onClose }: { onClose: () => void }) {
  const t = useT()
  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center bg-umber-700/40 animate-fade-in p-4" onClick={onClose}>
      <div className="w-full max-w-md bg-sand-100 rounded-3xl p-6 shadow-card animate-slide-up max-h-[85vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-2xl font-black text-umber-700">{t('Jinsi ya kucheza', 'How to play')}</h3>
          <button onClick={onClose} aria-label={t('Funga', 'Close')} className="text-umber-400"><X className="w-5 h-5"/></button>
        </div>

        <p className="text-umber-600 mb-4">
          {t(
            'Bahatisha neno la Kiswahili kwa majaribio 6. Kila jaribio lazima liwe neno halisi la Kiswahili lenye urefu sahihi. Baada ya kila jaribio, vigae hubadilika rangi:',
            'Guess the Swahili word in 6 tries. Each guess must be a real Swahili word of the right length. After each guess, the tiles change colour:',
          )}
        </p>

        <div className="space-y-2.5 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-savanna-500 flex items-center justify-center text-white font-black">S</div>
            <p className="text-umber-600 text-sm"><strong>{t('Kijani', 'Green')}</strong> — {t('herufi sahihi, nafasi sahihi.', 'right letter, right spot.')}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-saffron-400 flex items-center justify-center text-white font-black">A</div>
            <p className="text-umber-600 text-sm"><strong>{t('Njano', 'Yellow')}</strong> — {t('imo nenoni, nafasi si sahihi.', 'in the word, wrong spot.')}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-umber-300 flex items-center justify-center text-white font-black">O</div>
            <p className="text-umber-600 text-sm"><strong>{t('Kijivu', 'Grey')}</strong> — {t('haimo nenoni.', 'not in the word.')}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 mb-3 shadow-soft">
          <p className="text-[11px] font-bold text-umber-400 uppercase tracking-widest mb-1.5">{t('Neno moja kwa siku', 'One word a day')}</p>
          <p className="text-umber-600 text-sm leading-relaxed">
            {t(
              'Mchezo wa nyumbani ni neno jipya la herufi 5 kila siku — neno moja kwa kila mtu. Litatue kwa majaribio machache uwezavyo ili upande juu kwenye ubao wa viongozi.',
              'The home game is a new 5-letter word every day — the same word for everyone. Solve it in as few tries as you can to climb the leaderboard.',
            )}
          </p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-soft">
          <p className="text-[11px] font-bold text-umber-400 uppercase tracking-widest mb-1.5">{t('Michezo zaidi', 'More games')}</p>
          <p className="text-umber-600 text-sm leading-relaxed">
            {t(
              'Unataka zaidi? Cheza mafumbo ya herufi 3, 4 na 6, tafuta-maneno ya kila siku, na mchezo wa kuoanisha kwenye ukurasa wa',
              'Want more? Play 3, 4 and 6-letter word puzzles, a daily word search and a matching game on the',
            )} <button onClick={() => { onClose(); navigate('/games') }} className="text-ochre-500 font-bold underline">{t('Michezo zaidi', 'More games')}</button>{t('', ' page')}.
          </p>
        </div>
      </div>
    </div>
  )
}
