// Length-parameterized Wordle configuration. Each supported word length gets its
// own guess-validator (built from the generated dictionary list ∪ the curated
// answer pool) and daily-answer selector, so the same game engine drives the
// classic 5-letter home game and the 3/4/6-letter variants on the More Games page.
//
// This module holds no word data itself, so importing it is cheap. The lists
// live in wordle5.ts (the home game, in the main bundle) and wordleVariants.ts
// (3/4/6 letters, loaded only when one of those games is opened).
import type { WordleEntry } from '../data/wordle-words'
import { createGuessValidator, normalizeGuess, isPlausibleSwahili } from '../data/wordleValidation'

export type WordLength = 3 | 4 | 5 | 6

export interface WordleConfig {
  length: WordLength
  label: string          // Game name — Swahili in both interface languages
  sublabel: string       // Description, Swahili
  sublabelEn: string     // Description, English
  /** True only when the guess list loaded and is large enough to trust. */
  loaded: boolean
  /** Validate a raw guess (normalizes internally). Fails closed on a bad load. */
  isValidGuess(raw: string): boolean
  /** The curated answer pool (words with definitions). */
  answers: WordleEntry[]
}

const LABELS: Record<WordLength, { label: string; sublabel: string; sublabelEn: string }> = {
  3: { label: 'Neno la Herufi 3', sublabel: 'Bahatisha neno la herufi 3', sublabelEn: 'Guess the 3-letter word' },
  4: { label: 'Neno la Herufi 4', sublabel: 'Bahatisha neno la herufi 4', sublabelEn: 'Guess the 4-letter word' },
  5: { label: 'Neno la Leo',      sublabel: 'Bahatisha neno la herufi 5', sublabelEn: 'Guess the 5-letter word' },
  6: { label: 'Neno la Herufi 6', sublabel: 'Bahatisha neno la herufi 6', sublabelEn: 'Guess the 6-letter word' },
}

export function buildConfig(length: WordLength, guesses: string[], answers: WordleEntry[]): WordleConfig {
  // The answer pool must always be guessable, so union it into the valid set.
  const answerWords = answers.map(a => normalizeGuess(a.word))
  const validator = createGuessValidator([...guesses, ...answerWords])
  return {
    length,
    ...LABELS[length],
    loaded: validator.loaded,
    // Accept any word in the bundled dictionary OR any phonotactically valid
    // Swahili word of the right length, so real words outside the static list
    // are never wrongly rejected.
    isValidGuess: (raw: string) =>
      validator.isValid(raw) ||
      (normalizeGuess(raw).length === length && isPlausibleSwahili(raw)),
    answers,
  }
}

export const SUPPORTED_LENGTHS: WordLength[] = [3, 4, 5, 6]
