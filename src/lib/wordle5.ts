// The 5-letter home game's word data. Imported by the home page, so it ships in
// the main bundle; the other lengths are split out (see wordleVariants.ts).
import guesses5 from '../data/wordlists/guesses-5.json'
import { ANSWERS_5 } from '../data/answers-5'
import { buildConfig } from './wordleConfig'

export const WORDLE_5 = buildConfig(5, guesses5 as string[], ANSWERS_5)
