import type { CSSProperties } from 'react'
import type { LetterState } from '../types'
import { MAX_GUESSES } from '../hooks/useWordleGame'
import { Cell } from './Cell'

interface BoardProps {
  wordLength: number
  guesses: string[]
  scoredGuesses: LetterState[][]
  currentGuess: string
  invalidShake: boolean
}

export function Board({
  wordLength,
  guesses,
  scoredGuesses,
  currentGuess,
  invalidShake,
}: BoardProps) {
  const rows: { letters: string; states: (LetterState | 'empty' | 'pending')[]; isCurrent: boolean }[] = []

  for (let r = 0; r < MAX_GUESSES; r++) {
    if (r < guesses.length) {
      const word = guesses[r]
      rows.push({
        letters: word,
        states: scoredGuesses[r] as (LetterState | 'empty' | 'pending')[],
        isCurrent: false,
      })
    } else if (r === guesses.length) {
      const padded = currentGuess.padEnd(wordLength, ' ')
      const states: ('empty' | 'pending')[] = []
      for (let c = 0; c < wordLength; c++) {
        states.push(c < currentGuess.length ? 'pending' : 'empty')
      }
      rows.push({ letters: padded, states, isCurrent: true })
    } else {
      rows.push({
        letters: ' '.repeat(wordLength),
        states: new Array(wordLength).fill('empty'),
        isCurrent: false,
      })
    }
  }

  // Tiles shrink to fit long words on a phone: at most 3.5rem each, and never
  // wider together than the screen minus the page's padding.
  const gaps = (wordLength - 1) * 0.375
  const tileSize = `min(3.5rem, calc((100vw - 2rem - ${gaps}rem) / ${wordLength}))`

  return (
    <div
      className="flex flex-col items-center gap-1.5"
      style={{ '--tile': tileSize } as CSSProperties}
    >
      {rows.map((row, r) => (
        <div
          key={r}
          className={
            'flex gap-1.5 ' + (row.isCurrent && invalidShake ? 'animate-[shake_0.4s_ease-in-out]' : '')
          }
        >
          {row.letters.split('').map((letter, c) => (
            <Cell key={c} letter={letter.trim()} state={row.states[c]} />
          ))}
        </div>
      ))}
    </div>
  )
}
