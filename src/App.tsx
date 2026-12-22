import { lazy, Suspense, useEffect, useState } from 'react'
import { useHashRoute, navigate } from './lib/router'
import Nav from './components/Nav'
import Home from './pages/Home'

// Everything but the home game loads on demand, so a first visit only downloads
// the 5-letter Wordle. The word search and pair match carry a large vocabulary
// file, and the 3/4/6-letter games their own word lists.
const MoreGames = lazy(() => import('./pages/MoreGames'))
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'))
const WordlePage = lazy(() => import('./pages/WordlePage'))
const WordSearch = lazy(() => import('./components/WordSearch'))
const PairMatch = lazy(() => import('./components/PairMatch'))
import WelcomeScreen from './components/WelcomeScreen'
import HowToPlay from './components/HowToPlay'
import SignUpModal from './components/SignUpModal'
import { WordLength, SUPPORTED_LENGTHS } from './lib/wordleConfig'
import { initAnalytics, trackPageView } from './lib/analytics'
import { useT } from './lib/i18n'
import { CONTACT_EMAIL, feedbackMailto } from './lib/site'

// Once dismissed, don't nag the player with the splash on their next visit.
const WELCOME_KEY = 'changamoto_welcomed_v1'

function renderRoute(route: string) {
  if (route === '/' || route === '') return <Home />
  if (route === '/games') return <MoreGames />
  if (route === '/leaderboard') return <LeaderboardPage />
  if (route === '/profile') return <ProfilePage />
  if (route === '/faragha' || route === '/privacy') return <PrivacyPage />
  if (route === '/wordsearch') return <WordSearch />
  if (route === '/pairmatch') return <PairMatch />

  const m = route.match(/^\/wordle\/(\d)$/)
  if (m) {
    const len = Number(m[1]) as WordLength
    if (SUPPORTED_LENGTHS.includes(len)) return <WordlePage length={len} />
  }
  return <Home />
}

export default function App() {
  const [route] = useHashRoute()
  const t = useT()

  // Welcome flow: show the splash on first load, then optionally the how-to-play
  // screen before dropping the player onto the board.
  const [showWelcome, setShowWelcome] = useState(() => {
    try { return localStorage.getItem(WELCOME_KEY) !== '1' } catch { return true }
  })
  const [showRules, setShowRules] = useState(false)
  const [showLogin, setShowLogin] = useState(false)

  const dismissWelcome = () => {
    try { localStorage.setItem(WELCOME_KEY, '1') } catch { /* ignore */ }
    setShowWelcome(false)
  }

  // Open a session on first load, then log a page view on every route change.
  useEffect(() => { initAnalytics(route) }, [])
  useEffect(() => { trackPageView(route) }, [route])

  return (
    <div className="min-h-screen bg-sand-100">
      <Nav />
      <main className="pb-10">
        <Suspense fallback={<div className="text-center text-umber-400 text-sm py-16">{t('Inapakia…', 'Loading…')}</div>}>
          {renderRoute(route)}
        </Suspense>
      </main>
      <footer className="pb-8 text-center text-xs text-umber-400">
        <button onClick={() => navigate('/faragha')} className="underline hover:text-umber-600">
          {t('Sera ya Faragha', 'Privacy Policy')}
        </button>
        <span className="mx-2" aria-hidden="true">·</span>
        <a href={feedbackMailto()} className="underline hover:text-umber-600">
          {t('Maoni', 'Feedback')}: {CONTACT_EMAIL}
        </a>
      </footer>

      {showWelcome && (
        <WelcomeScreen
          onPlay={() => { dismissWelcome(); setShowRules(true) }}
          onLogin={() => setShowLogin(true)}
          onProfile={() => { dismissWelcome(); navigate('/profile') }}
        />
      )}
      {showRules && <HowToPlay onClose={() => setShowRules(false)} />}
      {showLogin && <SignUpModal onClose={() => setShowLogin(false)} />}
    </div>
  )
}
