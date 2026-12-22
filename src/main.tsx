import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import CrashScreen from './components/CrashScreen'
import { initMonitoring, Sentry } from './lib/monitoring'
import './index.css'

// Before rendering, so errors during start-up are caught too.
initMonitoring()

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Sentry.ErrorBoundary fallback={<CrashScreen />}>
      <App />
    </Sentry.ErrorBoundary>
  </React.StrictMode>,
)
