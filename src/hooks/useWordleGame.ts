import { useCallback, useEffect, useMemo, useState } from 'react'
import type { GameStatus, LetterState } from '../types'
import type { GameSource, Puzzle } from '../lib/sources'
import { foldAccents, letterFromKey, wordLength as countLetters } from '../lib/letters'
import { mergeKeyStates, scoreGuess } from '../lib/scoring'
import { loadGame, saveGame } from '../lib/storage'

export const MAX_GUESSES = 6

export interface UseWordleGame {
  answer: string | null
  /** The answer as the teacher wrote it, with any accents. */
  display: string | null
  wordLength: number
  guesses: string[]
  currentGuess: string
  status: GameStatus
  invalidShake: boolean
  scoredGuesses: LetterState[][]
  keyStates: Record<string, LetterState>
  error: string | null
  press: (key: string) => void
  reset: () => void
}

function computeStatus(guesses: string[], answer: string | null): GameStatus {
  if (!answer) return 'playing'
  if (guesses.length > 0 && guesses[guesses.length - 1] === answer) return 'won'
  if (guesses.length >= MAX_GUESSES) return 'lost'
  return 'playing'
}

// Mount one per word (key it by source and round).
export function useWordleGame(source: GameSource, day: number, round: number): UseWordleGame {
  const [puzzle] = useState<Puzzle | null>(() => source.pick(round))
  const answer = puzzle?.answer ?? null
  const wordLength = answer ? countLetters(answer) : 0

  const [guesses, setGuesses] = useState<string[]>(
    () => (answer ? loadGame(source.id, day, round, answer)?.guesses : undefined) ?? [],
  )
  const [currentGuess, setCurrentGuess] = useState('')
  const [invalidShake, setInvalidShake] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (answer) saveGame(source.id, day, round, { guesses, answer })
  }, [source.id, day, round, answer, guesses])

  const status = computeStatus(guesses, answer)

  const scoredGuesses = useMemo<LetterState[][]>(() => {
    if (!answer) return []
    return guesses.map((g) => scoreGuess(g, answer))
  }, [guesses, answer])

  const keyStates = useMemo<Record<string, LetterState>>(() => {
    let acc: Record<string, LetterState> = {}
    for (let i = 0; i < scoredGuesses.length; i++) {
      acc = mergeKeyStates(acc, guesses[i], scoredGuesses[i])
    }
    return acc
  }, [guesses, scoredGuesses])

  const flashError = useCallback((msg: string) => {
    setInvalidShake(true)
    setError(msg)
    window.setTimeout(() => setInvalidShake(false), 400)
    window.setTimeout(() => setError((prev) => (prev === msg ? null : prev)), 1500)
  }, [])

  const press = useCallback(
    (key: string) => {
      if (!answer) return
      if (status !== 'playing') return
      if (key === 'Enter') {
        if (currentGuess.length !== wordLength) {
          flashError('Not enough letters')
          return
        }
        if (!source.isValidGuess(currentGuess, answer)) {
          flashError('Not in word list')
          return
        }
        setError(null)
        setGuesses((prev) => [...prev, currentGuess])
        setCurrentGuess('')
        return
      }
      if (key === 'Backspace') {
        setCurrentGuess((prev) => prev.slice(0, -1))
        return
      }
      let letter = letterFromKey(key)
      if (!letter) return
      // ẞ folds to SS, which can't go in one tile; take it as S.
      if (source.ignoreAccents) letter = foldAccents(letter).slice(0, 1)
      const add = letter
      setCurrentGuess((prev) => (prev.length < wordLength ? prev + add : prev))
    },
    [answer, currentGuess, source, status, wordLength, flashError],
  )

  const reset = useCallback(() => {
    setGuesses([])
    setCurrentGuess('')
    setError(null)
    setInvalidShake(false)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Once the game ends the board takes no keys, so Enter still works on
      // a focused button such as "Play another word".
      if (status !== 'playing') return
      const letter = letterFromKey(e.key)
      if (e.metaKey) return
      // Ctrl/Alt shortcuts are left alone, but AltGr (Windows, reported as
      // Ctrl+Alt) and Option (Mac) are how many keyboards type letters like
      // ą, ø and å.
      if ((e.ctrlKey || e.altKey) && !(letter && !/^[A-Za-z]$/.test(e.key))) return
      // Typing belongs to an open popup (picker, How to Play, a confirm
      // dialog), not the board. Closed drawers stay in the DOM as inert.
      if (document.querySelector('[aria-modal="true"]:not([inert])')) return
      if (e.key === 'Enter' || e.key === 'Backspace') {
        e.preventDefault()
        press(e.key)
        return
      }
      if (letter) {
        press(e.key)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press, status])

  return {
    answer,
    display: puzzle?.display ?? null,
    wordLength,
    guesses,
    currentGuess,
    status,
    invalidShake,
    scoredGuesses,
    keyStates,
    error,
    press,
    reset,
  }
}
