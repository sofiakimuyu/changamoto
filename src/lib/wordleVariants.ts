// Word data for the 3, 4 and 6-letter games. Only WordlePage imports this, and
// WordlePage is lazy-loaded, so these lists download when a variant is opened
// rather than with the home page.
import guesses3 from '../data/wordlists/guesses-3.json'
import guesses4 from '../data/wordlists/guesses-4.json'
import guesses6 from '../data/wordlists/guesses-6.json'
import { ANSWERS_3 } from '../data/answers-3'
import { ANSWERS_4 } from '../data/answers-4'
import { ANSWERS_6 } from '../data/answers-6'
import { buildConfig, WordLength, WordleConfig } from './wordleConfig'
import { WORDLE_5 } from './wordle5'

const CONFIGS: Record<WordLength, WordleConfig> = {
  3: buildConfig(3, guesses3 as string[], ANSWERS_3),
  4: buildConfig(4, guesses4 as string[], ANSWERS_4),
  5: WORDLE_5,
  6: buildConfig(6, guesses6 as string[], ANSWERS_6),
}

export function getWordleConfig(length: WordLength): WordleConfig {
  return CONFIGS[length]
}
