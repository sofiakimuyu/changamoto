// Supabase client for the shared leaderboard. Credentials come from Vite env
// vars (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY), which are safe to ship in a
// static client: the anon key only grants what Row Level Security allows (see
// supabase/schema.sql). When the vars are absent the app runs in a local-only
// fallback mode, so development and previews work without a backend.
import { createClient, SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** True when a Supabase backend is configured; without it the board shows only the player. */
export const hasBackend = Boolean(url && anonKey)

export const supabase: SupabaseClient | null = hasBackend
  ? createClient(url!, anonKey!, {
      auth: {
        // Persist the login so accounts follow the player across reloads.
        persistSession: true,
        autoRefreshToken: true,
        // PKCE puts the magic-link code in the query string (?code=), not the
        // URL hash, so it never collides with our hash-based router.
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : null

// ── Anonymous device identity ────────────────────────────────────────────────
// No login: each device gets a stable random id kept in localStorage. It ties a
// player's daily rows together for all-time totals without any account.
const CLIENT_ID_KEY = 'changamoto_client_id'

export function getClientId(): string {
  try {
    let id = localStorage.getItem(CLIENT_ID_KEY)
    if (!id) {
      id = (crypto?.randomUUID?.() ?? `c_${Date.now()}_${Math.random().toString(36).slice(2)}`)
      localStorage.setItem(CLIENT_ID_KEY, id)
    }
    return id
  } catch {
    return 'anonymous'
  }
}

// ── Remembered member ────────────────────────────────────────────────────────
// Who this device belongs to, written the moment a session exists and cleared
// only on a real sign-out. Restoring a session needs the network, and a player
// opening the app on a bad connection must not be met with "sign up" — they
// have an account, and this is what the app knows that from before (or without)
// the round trip. It is a memo, not a credential: reading data still needs the
// session, and forging it only mislabels the local UI.
const MEMBER_KEY = 'changamoto_member_v1'

export interface Member { id: string; email: string }

export function getCachedMember(): Member | null {
  try {
    const raw = localStorage.getItem(MEMBER_KEY)
    const m = raw ? JSON.parse(raw) as Member : null
    return m?.id ? m : null
  } catch { return null }
}

/**
 * Forget the stored session on this device.
 *
 * supabase-js keeps the session in storage when it can't reach the server to
 * revoke it, so a player who signs out on a bad connection is signed back in
 * the moment it recovers. Leaving has to be honoured locally whatever the
 * network is doing; the server-side revoke is the part that may fail.
 */
export function clearStoredSession(): void {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('sb-') && key.includes('-auth-token')) localStorage.removeItem(key)
    }
  } catch { /* ignore */ }
}

export function setCachedMember(member: Member | null): void {
  try {
    if (member) localStorage.setItem(MEMBER_KEY, JSON.stringify(member))
    else localStorage.removeItem(MEMBER_KEY)
  } catch { /* ignore */ }
  for (const listener of memberListeners) listener(member)
}

const memberListeners = new Set<(member: Member | null) => void>()

/**
 * Watch who this device belongs to.
 *
 * Every sign-in and sign-out passes through `setCachedMember`, including the
 * local half of a sign-out that can't reach the server — which is the case a
 * Supabase auth event alone would miss, leaving the UI showing a player as
 * signed in after they asked to leave.
 */
export function onMemberChange(listener: (member: Member | null) => void): () => void {
  memberListeners.add(listener)
  return () => { memberListeners.delete(listener) }
}

// ── Player name ──────────────────────────────────────────────────────────────
// The public username lives in this browser (the board and score submits read it
// from here) and on the account (user_metadata.username), so a member who signs
// in on a new phone gets their name back instead of "Mchezaji".
//
// Each copy carries the time it was last chosen, and the newer one wins. Names
// saved before this existed have no time (0); then we only fill whichever side
// is empty, never overwrite one name with another. The local name also records
// which account it was synced with, so signing into a different account on a
// shared device takes that account's name rather than pushing the last
// player's name onto it.
const NAME_KEY = 'changamoto_player_name'
const NAME_AT_KEY = 'changamoto_player_name_at'
const NAME_OWNER_KEY = 'changamoto_player_name_owner'

function readLocal(key: string): string {
  try { return localStorage.getItem(key) || '' } catch { return '' }
}
function writeLocal(key: string, value: string): void {
  try { localStorage.setItem(key, value) } catch { /* ignore */ }
}

export function getLocalPlayerName(): string { return readLocal(NAME_KEY) }
export function getLocalPlayerNameAt(): number { return Number(readLocal(NAME_AT_KEY)) || 0 }

/** Save a name the player just chose: here, and on their account if signed in. */
export function setLocalPlayerName(name: string): void {
  const clean = name.trim().slice(0, 20)
  const at = Date.now()
  writeLocal(NAME_KEY, clean)
  writeLocal(NAME_AT_KEY, String(at))
  if (authUserId) {
    writeLocal(NAME_OWNER_KEY, authUserId)
    void pushAccountName(clean, at)
  }
}

async function pushAccountName(name: string, at: number): Promise<void> {
  if (!supabase || !name) return
  const { error } = await supabase.auth.updateUser({ data: { username: name, username_set_at: at } })
  if (error) console.warn('saving username to account failed:', error.message)
}

/** Reconcile this browser's name with the signed-in account's. */
function syncAccountName(user: { id: string; user_metadata?: Record<string, unknown> }): void {
  const meta = user.user_metadata ?? {}
  const remote = typeof meta.username === 'string' ? meta.username.trim().slice(0, 20) : ''
  const remoteAt = Number(meta.username_set_at) || 0
  const owner = readLocal(NAME_OWNER_KEY)
  const otherAccount = owner !== '' && owner !== user.id
  const local = otherAccount ? '' : readLocal(NAME_KEY).trim()
  const localAt = otherAccount ? 0 : getLocalPlayerNameAt()

  if (remote && (!local || remoteAt > localAt)) {
    writeLocal(NAME_KEY, remote)
    writeLocal(NAME_AT_KEY, String(remoteAt))
  } else if (local && local !== remote && (!remote || localAt > remoteAt)) {
    void pushAccountName(local, localAt || Date.now())
  }
  writeLocal(NAME_OWNER_KEY, user.id)
}

// ── Leaderboard identity ─────────────────────────────────────────────────────
// A signed-in player is identified by their auth user id (so progress follows
// them across devices); otherwise the anonymous device id is used.
//
// The session is restored asynchronously, so anything that writes or matches a
// score must first await `identityReady` — otherwise a signed-in player's score
// races the session restore and lands under the device id instead, and their
// own row never gets recognised on the board. Resolving it here (at module
// load) rather than inside a component means the identity is settled on every
// route, including a cold load straight into #/leaderboard.
//
// Seeded from the remembered member so that a session which can't be restored
// right now still files today's games under the player's account rather than
// splitting their season across two ids.
let authUserId: string | null = getCachedMember()?.id ?? null

export function setAuthUserId(id: string | null): void { authUserId = id }
export function getAuthUserId(): string | null { return authUserId }

/** The id new rows are written under, and the single canonical id a player's own
 *  totals are read back under so they match on every device they sign in on. A
 *  signed-in player is their account id; an anonymous one is this device's id. */
export function identityId(): string { return authUserId ?? getClientId() }

/** Every id this player's games may be filed under, for *reading* their own
 *  totals. A signed-in player also owns the games this device played before
 *  they signed in (filed under the device id), so the profile and board count
 *  those too instead of showing "no games" next to a score on the board.
 *  New games are always written under `identityId()` alone. */
export function playerIds(): string[] {
  const device = getClientId()
  return authUserId && authUserId !== device ? [authUserId, device] : [device]
}

/**
 * How long to wait for the session before falling back to the remembered id.
 *
 * supabase-js retries a failing token refresh for about thirty seconds, and
 * every score submit and board read waits on this promise first. Capping the
 * wait is only safe when the remembered member already gives the same answer
 * the session would — without one, waiting is what stops a signed-in player's
 * game being filed under the device id and split from the rest of their season.
 */
const IDENTITY_TIMEOUT_MS = 4000

/** Resolves once the auth session (if any) has been restored — or, for a player
 *  we already recognise, once waiting for it stops being worth it. */
export const identityReady: Promise<void> = supabase
  ? (() => {
      const restored = supabase.auth.getSession()
        .then(({ data }) => { if (data.session?.user) rememberSession(data.session.user) })
        .catch(() => { /* keep the remembered member; the session may come back */ })
      if (!authUserId) return restored
      return Promise.race([
        restored,
        new Promise<void>(resolve => setTimeout(resolve, IDENTITY_TIMEOUT_MS)),
      ])
    })()
  : Promise.resolve()

function rememberSession(user: { id: string; email?: string; user_metadata?: Record<string, unknown> }): void {
  setAuthUserId(user.id)
  syncAccountName(user)   // before listeners fire, so the UI renders the right name
  setCachedMember({ id: user.id, email: user.email ?? '' })
}

// Keep the identity current as the player signs in or out.
//
// Only an explicit SIGNED_OUT forgets the player. Every other way a session can
// come back empty — a failed refresh, an unreachable backend, a read that threw
// — is a temporary loss of proof, not a sign-out, and dropping the identity
// there would file the player's next game under a stranger's id.
supabase?.auth.onAuthStateChange((event, session) => {
  if (session?.user) rememberSession(session.user)
  else if (event === 'SIGNED_OUT') { setAuthUserId(null); setCachedMember(null) }
})
