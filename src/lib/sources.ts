import type { GradeId, GradeMeta } from '../types'
import { GRADES, getGrade, isGradeId } from './grades'
import { isValidGuess as isDictionaryGuess } from './guesses'
import { extraLetters, foldAccents } from './letters'
import { hashString, pickRoundWord } from './dailyWord'
import { getList, type CustomWordList } from './wordLists'

// What a game draws its words from: one of the built-in grade bands, or a
// teacher's own word list.

export interface Puzzle {
  /** The word as it's played, accents folded away if the list ignores them. */
  answer: string
  /** The word as the teacher wrote it, shown when the game ends. */
  display: string
}

export interface GameSource {
  /** Saved as the selected source, and part of each saved game's key. */
  id: string
  label: string
  /** How many different words a class can get. */
  size: number
  /** Letters for the keyboard row above Q-W-E-R-T-Y. */
  extraKeys: string[]
  ignoreAccents: boolean
  pick: (round: number) => Puzzle | null
  isValidGuess: (guess: string, answer: string) => boolean
}

export const LIST_PREFIX = 'list:'

export function listSourceId(listId: string): string {
  return LIST_PREFIX + listId
}

function gradeSource(grade: GradeMeta): GameSource {
  const words = grade.list.words
  return {
    id: grade.id,
    label: grade.label,
    size: words.length,
    extraKeys: [],
    ignoreAccents: false,
    pick(round) {
      const i = pickRoundWord(words, grade.id, round)
      return i === null ? null : { answer: words[i], display: words[i] }
    },
    isValidGuess: (guess, answer) => isDictionaryGuess(guess, answer.length, words),
  }
}

function listSource(list: CustomWordList): GameSource {
  const answers: string[] = []
  const displays: string[] = []
  const seen = new Set<string>()
  for (const word of list.words) {
    const answer = list.ignoreAccents ? foldAccents(word) : word
    if (seen.has(answer)) continue
    seen.add(answer)
    answers.push(answer)
    displays.push(word)
  }
  // Seeded by the words, not the list's id, so a class that imports the same
  // list on every device gets the same word in each round.
  const seedKey = `list|${hashString([...answers].sort().join('|'))}`
  return {
    id: listSourceId(list.id),
    label: list.name,
    size: answers.length,
    extraKeys: extraLetters(answers),
    ignoreAccents: list.ignoreAccents,
    pick(round) {
      const i = pickRoundWord(answers, seedKey, round)
      return i === null ? null : { answer: answers[i], display: displays[i] }
    },
    // No dictionary for other languages or subject words, so any letters go.
    isValidGuess: (guess, answer) => guess.length === answer.length,
  }
}

export function getSource(id: string): GameSource | null {
  if (isGradeId(id)) return gradeSource(getGrade(id as GradeId))
  if (id.startsWith(LIST_PREFIX)) {
    const list = getList(id.slice(LIST_PREFIX.length))
    return list ? listSource(list) : null
  }
  return null
}

export const DEFAULT_WORD_LENGTH = GRADES[0]?.list.wordLength ?? 5
