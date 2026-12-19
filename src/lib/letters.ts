// Letters for custom word lists, which can be in any language written in the
// Latin alphabet (French, Spanish, German, Polish, Vietnamese, ...). Each tile
// holds one letter, so words are kept in Unicode NFC form, where an accented
// letter like É is a single character.

export const MIN_WORD_LENGTH = 3
export const MAX_WORD_LENGTH = 12

const LATIN_LETTERS = /^\p{Script=Latin}+$/u
const A_TO_Z = /^[A-Z]$/

function upperLetter(c: string): string {
  // ß has no single-letter capital in toUpperCase ("SS"), so use ẞ.
  if (c === 'ß') return 'ẞ'
  const u = c.toUpperCase()
  return u.length === c.length ? u : c
}

/** NFC and uppercase, one letter at a time so no word changes length. */
export function normalizeWord(raw: string): string {
  return Array.from(raw.trim().normalize('NFC'), upperLetter).join('')
}

/** Drops accent marks: É → E, Ñ → N, Ü → U, ẞ → SS. Æ, Ø, Œ stay. */
export function foldAccents(word: string): string {
  return word
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/ẞ/g, 'SS')
    .normalize('NFC')
}

export function wordLength(word: string): number {
  return Array.from(word).length
}

// The game indexes words as strings, so every letter must be one UTF-16 unit.
// That holds for every Latin letter except a few rare phonetic ones.
export function isLatinWord(word: string): boolean {
  return LATIN_LETTERS.test(word) && word.length === wordLength(word)
}

/** A single typed letter, uppercased, or null if it isn't one. */
export function letterFromKey(key: string): string | null {
  if (Array.from(key).length !== 1) return null
  const n = normalizeWord(key)
  return isLatinWord(n) && wordLength(n) === 1 ? n : null
}

/** Letters used in these words that aren't on the A-Z keyboard, sorted. */
export function extraLetters(words: readonly string[]): string[] {
  const set = new Set<string>()
  for (const w of words) for (const c of w) if (!A_TO_Z.test(c)) set.add(c)
  return [...set].sort((a, b) => a.localeCompare(b))
}
