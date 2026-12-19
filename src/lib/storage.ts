import type { GradeId, PersistedGame } from '../types'
import { isGradeId } from './grades'

// Every key starts with this prefix, which is also what a backup saves.
export const STORAGE_PREFIX = 'vocabsleuth:'

const GRADE_KEY = 'vocabsleuth:grade'
const SOURCE_KEY = 'vocabsleuth:source'

// Round 1 of a grade keeps the key it had before there were rounds, so
// today's progress survives the update.
function gameKey(sourceId: string, day: number, round: number): string {
  const base = `vocabsleuth:game:${sourceId}:${day}`
  return round === 1 && isGradeId(sourceId) ? base : `${base}:${round}`
}
const roundKey = (sourceId: string, day: number) => `vocabsleuth:round:${sourceId}:${day}`

function get(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function set(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // ignore
  }
}

export function loadSelectedGrade(): GradeId | null {
  const v = get(GRADE_KEY)
  return isGradeId(v) ? v : null
}

/** A grade id or `list:<id>`. */
export function loadSelectedSource(): string | null {
  return get(SOURCE_KEY) ?? loadSelectedGrade()
}

export function saveSelectedSource(sourceId: string): void {
  set(SOURCE_KEY, sourceId)
  if (isGradeId(sourceId)) set(GRADE_KEY, sourceId)
}

export function loadRound(sourceId: string, day: number): number {
  const n = Number(get(roundKey(sourceId, day)))
  return Number.isInteger(n) && n >= 1 ? n : 1
}

export function saveRound(sourceId: string, day: number, round: number): void {
  set(roundKey(sourceId, day), String(round))
}

/** The saved game, or null if there is none or it was for another word. */
export function loadGame(
  sourceId: string,
  day: number,
  round: number,
  answer: string,
): PersistedGame | null {
  try {
    const raw = get(gameKey(sourceId, day, round))
    if (!raw) return null
    const parsed = JSON.parse(raw) as PersistedGame
    if (!parsed || !Array.isArray(parsed.guesses)) return null
    // A list edited since this game was saved may have a different word now.
    if (parsed.answer !== undefined && parsed.answer !== answer) return null
    if (parsed.guesses.some((g) => typeof g !== 'string' || g.length !== answer.length)) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function saveGame(sourceId: string, day: number, round: number, game: PersistedGame): void {
  set(gameKey(sourceId, day, round), JSON.stringify(game))
}

const KEEP_DAYS = 7
const DAY_IN_KEY = /^vocabsleuth:(?:game|round):.+?:(\d+)(?::\d+)?$/

/** Forgets games and rounds from more than a week ago. */
export function pruneOldGames(today: number): void {
  try {
    const old: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      const day = key?.match(DAY_IN_KEY)?.[1]
      if (key && day && Number(day) < today - KEEP_DAYS) old.push(key)
    }
    for (const key of old) localStorage.removeItem(key)
  } catch {
    // ignore
  }
}
