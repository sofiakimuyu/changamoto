/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  /** Sentry project DSN; crash reporting is off when unset. */
  readonly VITE_SENTRY_DSN?: string
  /** Commit SHA of the build, tagged on Sentry events. */
  readonly VITE_RELEASE?: string
}
