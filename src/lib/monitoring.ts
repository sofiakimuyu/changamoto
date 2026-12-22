// Crash reporting via Sentry (free Developer plan).
//
// Off unless VITE_SENTRY_DSN is set at build time, so local dev and previews
// report nothing. The DSN is meant to be public — it only lets the site SEND
// error reports to the project — so it lives in a GitHub Actions secret purely
// to keep it configurable, not because it's sensitive.
//
// Deliberately minimal, to keep within the free quota and the privacy policy:
//   • errors only — no performance tracing, no session replay;
//   • no personal data (sendDefaultPii: false, no user set — never the email);
//   • query strings stripped from network breadcrumbs, since Supabase reads
//     put player ids in the URL;
//   • only errors from our own files, so browser extensions don't fill the inbox.
import * as Sentry from '@sentry/react'

const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined

/** True when crash reporting is configured for this build. */
export const monitoringEnabled = Boolean(dsn)

function stripQuery(url: unknown): unknown {
  return typeof url === 'string' ? url.split('?')[0] : url
}

export function initMonitoring(): void {
  if (!dsn) return
  Sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    // The deploy workflow passes the commit, so an error points at the exact
    // version that was live.
    release: (import.meta.env.VITE_RELEASE as string | undefined) || undefined,
    sendDefaultPii: false,
    tracesSampleRate: 0,
    allowUrls: [/https?:\/\/(www\.)?tatuafumbo\.com/, /localhost/],
    ignoreErrors: [
      // Harmless browser noise that every site sees.
      'ResizeObserver loop limit exceeded',
      'ResizeObserver loop completed with undelivered notifications',
      // A phone dropping its connection mid-request; the app already retries.
      'Failed to fetch',
      'NetworkError when attempting to fetch resource',
      'Load failed',
    ],
    beforeBreadcrumb(crumb) {
      if ((crumb.category === 'fetch' || crumb.category === 'xhr') && crumb.data) {
        crumb.data = { ...crumb.data, url: stripQuery(crumb.data.url) }
      }
      if (crumb.category === 'navigation' && crumb.data) {
        crumb.data = { ...crumb.data, from: stripQuery(crumb.data.from), to: stripQuery(crumb.data.to) }
      }
      return crumb
    },
  })
}

export { Sentry }
