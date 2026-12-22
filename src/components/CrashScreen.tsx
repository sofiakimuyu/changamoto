import { useT } from '../lib/i18n'

// Shown instead of a blank page when the app hits an error it can't recover
// from. The error itself has already gone to Sentry (when it's configured);
// the player's saved games and scores are in localStorage, so a reload is safe.
export default function CrashScreen() {
  const t = useT()
  return (
    <div className="min-h-screen bg-sand-100 flex items-center justify-center px-6">
      <div className="max-w-sm text-center">
        <div className="text-5xl mb-3">🧩</div>
        <h1 className="text-2xl font-black text-umber-700 mb-2">
          {t('Samahani, kuna hitilafu', 'Sorry, something went wrong')}
        </h1>
        <p className="text-umber-500 text-sm mb-6">
          {t('Michezo na alama zako zimehifadhiwa. Pakia ukurasa upya ili kuendelea.',
             'Your games and scores are saved. Reload the page to carry on.')}
        </p>
        <button onClick={() => window.location.reload()} className="btn-primary w-full">
          {t('Pakia upya', 'Reload')}
        </button>
      </div>
    </div>
  )
}
