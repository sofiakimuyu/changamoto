// Site-wide facts shown to players (privacy page, "Report a problem", sharing).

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

/** Shown on the privacy page as "last updated". Change it whenever the text does. */
export const PRIVACY_UPDATED = '2026-12-22'
