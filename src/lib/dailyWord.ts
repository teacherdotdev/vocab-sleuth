const EPOCH = new Date(2026, 0, 1)
const SEED = 0x76_63_73_31 // "vcs1" — change to rotate the daily mapping

function cyrb53(input: string, seed = SEED): number {
  let h1 = 0xdeadbeef ^ seed
  let h2 = 0x41c6ce57 ^ seed
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return 4294967296 * (2097151 & h2) + (h1 >>> 0)
}

export function hashString(input: string): string {
  return cyrb53(input).toString(36)
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function dayIndex(now: Date = new Date()): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.floor((today.getTime() - EPOCH.getTime()) / 86_400_000)
}

function dateKey(now: Date): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * The word for one round of one day. Everyone with the same words, seed key
 * and date gets the same word for the same round, so a class can play word 3
 * together. Round 1 is the daily word (the same pick Vocab Sleuth has always
 * made for a grade). Later rounds go through every other word, in an order
 * shuffled for the day, before any word comes back.
 */
export function pickRoundWord(
  words: readonly string[],
  seedKey: string,
  round: number,
  now: Date = new Date(),
): number | null {
  const n = words.length
  if (n === 0) return null
  const date = dateKey(now)
  const first = cyrb53(`${date}|${seedKey}`) % n
  const slot = (Math.max(1, round) - 1) % n
  if (slot === 0) return first
  // Fisher-Yates over the other words, stopping once `slot` is placed.
  const rest: number[] = []
  for (let i = 0; i < n; i++) if (i !== first) rest.push(i)
  const rand = mulberry32(cyrb53(`${date}|${seedKey}|rounds`))
  for (let i = 0; i < slot; i++) {
    const j = i + Math.floor(rand() * (rest.length - i))
    ;[rest[i], rest[j]] = [rest[j], rest[i]]
  }
  return rest[slot - 1]
}
