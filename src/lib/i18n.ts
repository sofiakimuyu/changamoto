// Interface language: Swahili (default) or English.
//
// Only the interface switches — menus, buttons, instructions, messages. The
// games themselves stay Swahili (that's the point), and the English glosses the
// word data already carries are shown as they are.
//
// Strings are written inline as pairs rather than looked up by key, so each one
// reads naturally where it's used and a missing translation is impossible:
//
//   const t = useT()
//   <h1>{t('Viongozi', 'Leaderboard')}</h1>
//
// Outside components (lib code that builds labels), use `tr(sw, en)`, which
// reads the current language; components re-render on a switch, so labels built
// during render follow it.
import { useSyncExternalStore } from 'react'

export type Lang = 'sw' | 'en'

const KEY = 'changamoto_lang'

function readStored(): Lang {
  try { return localStorage.getItem(KEY) === 'en' ? 'en' : 'sw' } catch { return 'sw' }
}

let current: Lang = readStored()
const listeners = new Set<() => void>()

function applyToDocument(lang: Lang): void {
  if (typeof document !== 'undefined') document.documentElement.lang = lang
}
applyToDocument(current)

export function getLang(): Lang { return current }

export function setLang(lang: Lang): void {
  if (lang === current) return
  current = lang
  try { localStorage.setItem(KEY, lang) } catch { /* ignore */ }
  applyToDocument(lang)
  for (const l of listeners) l()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** The current language; the component re-renders when it changes. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getLang, getLang)
}

/** Pick the Swahili or English text for the current language. */
export function tr(sw: string, en: string): string {
  return current === 'en' ? en : sw
}

/** `tr` for components: subscribes, so the text updates on a switch. */
export function useT(): (sw: string, en: string) => string {
  const lang = useLang()
  return (sw: string, en: string) => (lang === 'en' ? en : sw)
}

/** English count with the right noun: plural(1, 'game') → "1 game", plural(3, 'game') → "3 games". */
export function plural(n: number, noun: string, nouns = `${noun}s`): string {
  return `${n} ${n === 1 ? noun : nouns}`
}

/** BCP 47 locale for dates and numbers in the current language. */
export function useLocale(): string {
  return useLang() === 'en' ? 'en' : 'sw'
}
