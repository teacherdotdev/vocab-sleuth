import {
  foldAccents,
  MAX_WORD_LENGTH,
  MIN_WORD_LENGTH,
  isLatinWord,
  normalizeWord,
  wordLength,
} from './letters'

// Word lists a teacher makes, saved in this browser's localStorage.

export interface CustomWordList {
  id: string
  name: string
  /** Normalized (NFC, uppercase) and unique. */
  words: string[]
  /** When true, É and E (and Ñ and N, ...) count as the same letter. */
  ignoreAccents: boolean
  createdAt: string
  updatedAt: string
  /** When the list was last played on the board. */
  playedAt?: string
}

const LISTS_KEY = 'vocabsleuth:lists'
export const MAX_LIST_NAME = 60

export interface WordProblem {
  word: string
  reason: string
}

export interface ParsedWords {
  words: string[]
  problems: WordProblem[]
  duplicates: number
}

/**
 * Words separated by new lines, commas, semicolons, tabs or spaces. With
 * ignoreAccents the length limit applies to the word as played, where ß
 * becomes SS.
 */
export function parseWords(text: string, ignoreAccents = false): ParsedWords {
  const words: string[] = []
  const problems: WordProblem[] = []
  const seen = new Set<string>()
  let duplicates = 0
  for (const piece of text.split(/[\s,;]+/)) {
    if (!piece) continue
    const word = normalizeWord(piece)
    const len = wordLength(ignoreAccents ? foldAccents(word) : word)
    if (!isLatinWord(word)) {
      problems.push({ word: piece, reason: 'has something other than letters' })
    } else if (len < MIN_WORD_LENGTH) {
      problems.push({ word: piece, reason: `is shorter than ${MIN_WORD_LENGTH} letters` })
    } else if (len > MAX_WORD_LENGTH) {
      problems.push({ word: piece, reason: `is longer than ${MAX_WORD_LENGTH} letters` })
    } else if (seen.has(word)) {
      duplicates++
    } else {
      seen.add(word)
      words.push(word)
    }
  }
  return { words, problems, duplicates }
}

function isList(value: unknown): value is CustomWordList {
  const l = value as CustomWordList
  return (
    !!l &&
    typeof l.id === 'string' &&
    typeof l.name === 'string' &&
    Array.isArray(l.words) &&
    l.words.every((w) => typeof w === 'string')
  )
}

// Anything stored is checked again on load, so a hand-edited backup can't put
// a word the game can't show on the board.
function clean(list: CustomWordList): CustomWordList | null {
  const { words } = parseWords(list.words.join('\n'), list.ignoreAccents === true)
  if (words.length === 0) return null
  return {
    id: list.id,
    name: list.name.slice(0, MAX_LIST_NAME) || 'Untitled list',
    words,
    ignoreAccents: list.ignoreAccents === true,
    createdAt: typeof list.createdAt === 'string' ? list.createdAt : new Date(0).toISOString(),
    updatedAt: typeof list.updatedAt === 'string' ? list.updatedAt : new Date(0).toISOString(),
    ...(typeof list.playedAt === 'string' ? { playedAt: list.playedAt } : {}),
  }
}

export function loadLists(): CustomWordList[] {
  try {
    const raw = JSON.parse(localStorage.getItem(LISTS_KEY) ?? '[]') as unknown
    if (!Array.isArray(raw)) return []
    return raw.filter(isList).map(clean).filter((l): l is CustomWordList => l !== null)
  } catch {
    return []
  }
}

export function getList(id: string): CustomWordList | null {
  return loadLists().find((l) => l.id === id) ?? null
}

function saveLists(lists: CustomWordList[]): void {
  localStorage.setItem(LISTS_KEY, JSON.stringify(lists))
}

// Starts with a letter so an id is never all digits (see pruneOldGames).
function newId(): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  return `l${rand}`
}

export interface ListInput {
  name: string
  words: string[]
  ignoreAccents: boolean
}

/** Creates the list, or updates it when id is given. Returns its id. */
export function upsertList(input: ListInput, id?: string): string {
  const lists = loadLists()
  const now = new Date().toISOString()
  const name = input.name.trim().slice(0, MAX_LIST_NAME) || 'Untitled list'
  const existing = id ? lists.find((l) => l.id === id) : undefined
  if (existing) {
    Object.assign(existing, { ...input, name, updatedAt: now })
    saveLists(lists)
    return existing.id
  }
  const list: CustomWordList = { id: newId(), ...input, name, createdAt: now, updatedAt: now }
  saveLists([...lists, list])
  return list.id
}

export function markListPlayed(id: string): void {
  const lists = loadLists()
  const list = lists.find((l) => l.id === id)
  if (!list) return
  list.playedAt = new Date().toISOString()
  try {
    saveLists(lists)
  } catch {
    // ignore: only the picker's order depends on it
  }
}

/** Last played or edited, whichever is later. */
function lastTouched(list: CustomWordList): string {
  return list.playedAt && list.playedAt > list.updatedAt ? list.playedAt : list.updatedAt
}

/** Most recently played or edited first. */
export function recentFirst(lists: CustomWordList[]): CustomWordList[] {
  return [...lists].sort((a, b) => lastTouched(b).localeCompare(lastTouched(a)))
}

export function deleteList(id: string): void {
  saveLists(loadLists().filter((l) => l.id !== id))
}
