import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import CrashScreen from './components/CrashScreen'
import { initMonitoring, Sentry } from './lib/monitoring'
import './index.css'

// Before rendering, so errors during start-up are caught too.
initMonitoring()

// React 19 hooks: errors outside the boundary, and ones React recovers from.
// Errors the boundary catches are reported by Sentry.ErrorBoundary itself.
ReactDOM.createRoot(document.getElementById('root')!, {
  onUncaughtError: Sentry.reactErrorHandler(),
  onRecoverableError: Sentry.reactErrorHandler(),
}).render(
  <React.StrictMode>
    <Sentry.ErrorBoundary fallback={<CrashScreen />}>
      <App />
    </Sentry.ErrorBoundary>
  </React.StrictMode>,
)
