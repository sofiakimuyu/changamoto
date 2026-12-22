import { useEffect, useState } from 'react'
import { Share2, Grid3x3, Trophy } from 'lucide-react'
import { navigate } from '../lib/router'
import { useAuth } from '../lib/auth'
import { playWin } from '../lib/sound'
import { useT } from '../lib/i18n'
import NextWordCountdown from './NextWordCountdown'
import Confetti from './Confetti'
import SignUpModal from './SignUpModal'
import { SITE_URL } from '../lib/site'
import FeedbackLink from './FeedbackLink'

// Shared celebration sheet shown after any non-Wordle game win. Mirrors the
// Wordle result sheet's finish options — share, sign up, view the leaderboard,
// and play more games — so every win offers the same next steps.
interface Props {
  emoji: string
  title: string
  subtitle: string
  shareText: string
  onClose?: () => void
}

export default function WinSheet({ emoji, title, subtitle, shareText, onClose }: Props) {
  // `loading` matters here: until the session is known we must not assume the
  // player is a stranger and prompt them to sign up.
  const { member, loading: authLoading } = useAuth()
  const t = useT()
  const [showSignup, setShowSignup] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  // The sheet only mounts once a game is won, so play the win cue on mount.
  // Wordle has its own result sheet and triggers the cue separately.
  useEffect(() => { playWin() }, [])

  const flash = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 1400) }

  const share = async () => {
    const url = SITE_URL
    try {
      if (navigator.share) { await navigator.share({ title: 'Fumbo', text: `${shareText}\n`, url }); return }
    } catch { /* cancelled — fall through to clipboard */ }
    try {
      await navigator.clipboard.writeText(`${shareText}\n${url}`)
      flash(t('Imenakiliwa', 'Copied'))
    } catch { flash(t('Kushiriki hakutumiki', 'Sharing isn’t available')) }
  }

  return (
    <>
      <Confetti />
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-umber-700/40 animate-fade-in"
        onClick={onClose}>
        <div className="w-full max-w-md bg-sand-100 rounded-t-3xl p-5 pb-8 shadow-card animate-slide-up max-h-[88vh] overflow-y-auto"
          onClick={e => e.stopPropagation()}>
          <div className="w-10 h-1 bg-sand-300 rounded-full mx-auto mb-4"/>

          {/* Toast */}
          <div className="h-7 flex items-center justify-center">
            {toast && (
              <div className="bg-umber-700 text-white text-xs font-semibold px-4 py-1.5 rounded-full shadow-card animate-fade-in">
                {toast}
              </div>
            )}
          </div>

          <div className="text-center mb-5">
            <div className="text-6xl mb-2">{emoji}</div>
            <h3 className="text-3xl font-black text-umber-700">{title}</h3>
            <p className="text-umber-400 text-sm">{subtitle}</p>
          </div>

          <NextWordCountdown />

          {/* Finish options: Share · Sign up · Leaderboard · Play more games */}
          <div className="space-y-2.5">
            <button onClick={share}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-full font-bold btn-primary">
              <Share2 className="w-5 h-5"/> {t('Shiriki', 'Share')}
            </button>
            {/* Signing up is only offered to someone who isn't a member yet.
                A member — or a session still being restored — goes straight to
                the standings, since their result is already being tracked. */}
            {!member && !authLoading && (
              <button onClick={() => setShowSignup(true)}
                className="w-full flex items-center justify-center gap-2 py-4 rounded-full font-bold bg-cobalt-500 text-white active:scale-95 transition-transform">
                <Trophy className="w-5 h-5"/> {t('Jisajili kufuatilia maendeleo', 'Sign up to track your progress')}
              </button>
            )}
            <button onClick={() => navigate('/leaderboard')}
              className={`w-full flex items-center justify-center gap-2 py-4 rounded-full transition-transform active:scale-95 ${
                member || authLoading
                  ? 'font-bold bg-cobalt-500 text-white'
                  : 'font-semibold bg-white border-2 border-sand-200 text-umber-600'
              }`}>
              <Trophy className="w-5 h-5"/> {t('Tazama ubao wa viongozi', 'View the leaderboard')}
            </button>
            <button onClick={() => navigate('/games')}
              className="w-full flex items-center justify-center gap-2 py-4 rounded-full font-semibold bg-white border-2 border-sand-200 text-umber-600 active:scale-95 transition-transform">
              <Grid3x3 className="w-5 h-5"/> {t('Cheza michezo zaidi', 'Play more games')}
            </button>
            <FeedbackLink context={shareText} className="pt-2" />
          </div>
        </div>
      </div>

      {showSignup && <SignUpModal onClose={() => setShowSignup(false)} />}
    </>
  )
}
