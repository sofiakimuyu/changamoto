// Site-wide facts shown to players (privacy page, feedback links, sharing).

/** The public address. Share links must use this, never the GitHub Pages
 *  address, or link previews show github.io instead of the site. */
export const SITE_URL = 'https://tatuafumbo.com/'

/** Human-friendly puzzle number ("#152"), counted from launch. */
export function editionNumber(dayIndex: number): number {
  const n = dayIndex - 20657
  return n > 0 ? n : 1
}

/**
 * The one address players write to: privacy requests (a copy of their data,
 * deleting an anonymous player's scores), problem reports and questions. Must
 * be a monitored inbox — the privacy page promises a reply as quickly as possible.
 * Hosted on Zoho (the domain's MX records).
 */
export const CONTACT_EMAIL = 'hello@tatuafumbo.com'

/**
 * A mailto link for feedback, problems or ideas, all to CONTACT_EMAIL.
 * `context` (e.g. the game and puzzle number) goes at the bottom of the body,
 * below the space the player writes in, so reports say where they came from.
 */
export function feedbackMailto(context?: string): string {
  const subject = 'Fumbo — maoni / feedback'
  const body = context ? `\n\n\n—\n${context}` : ''
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ''}`
}

/** Shown on the privacy page as "last updated". Change it whenever the text does. */
export const PRIVACY_UPDATED = '2026-12-22'
