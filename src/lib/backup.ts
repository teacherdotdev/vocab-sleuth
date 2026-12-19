import { STORAGE_PREFIX } from './storage'

// One file with everything Vocab Sleuth keeps in this browser (word lists,
// the chosen grade or list, and recent games), to move to another browser or
// keep in case this one is cleared.

const FORMAT = 'vocabsleuth-account'
const VERSION = 1

export interface Backup {
  format: typeof FORMAT
  version: number
  createdAt: string
  localStorage: Record<string, string>
}

function ownKeys(): string[] {
  const keys: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key?.startsWith(STORAGE_PREFIX)) keys.push(key)
  }
  return keys
}

export function createBackup(): Backup {
  const data: Record<string, string> = {}
  for (const key of ownKeys().sort()) data[key] = localStorage.getItem(key) ?? ''
  return { format: FORMAT, version: VERSION, createdAt: new Date().toISOString(), localStorage: data }
}

function today(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function downloadBackup(): void {
  const blob = new Blob([JSON.stringify(createBackup(), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `vocabsleuth-backup-${today()}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export class BackupError extends Error {}

/** Reads and checks a backup file. Changes nothing. */
export async function readBackup(file: File): Promise<Backup> {
  let parsed: unknown
  try {
    parsed = JSON.parse(await file.text())
  } catch {
    throw new BackupError('This backup could not be read.')
  }
  const b = parsed as Partial<Backup> | null
  if (!b || b.format !== FORMAT) {
    throw new BackupError("This file isn't a Vocab Sleuth backup.")
  }
  if (typeof b.version !== 'number' || b.version > VERSION) {
    throw new BackupError(
      'This backup is from a newer version of Vocab Sleuth. Reload the page and try again.',
    )
  }
  const data = b.localStorage
  if (
    !data ||
    typeof data !== 'object' ||
    Object.entries(data).some(([k, v]) => !k.startsWith(STORAGE_PREFIX) || typeof v !== 'string')
  ) {
    throw new BackupError('This backup could not be read.')
  }
  return {
    format: FORMAT,
    version: b.version,
    createdAt: typeof b.createdAt === 'string' ? b.createdAt : '',
    localStorage: data,
  }
}

/**
 * Replaces everything Vocab Sleuth keeps in this browser with the backup. If
 * the browser refuses a write (it's full), puts back what was there before.
 */
export function restoreBackup(backup: Backup): void {
  const before: Record<string, string> = {}
  for (const key of ownKeys()) before[key] = localStorage.getItem(key) ?? ''
  const replaceWith = (data: Record<string, string>) => {
    for (const key of ownKeys()) localStorage.removeItem(key)
    for (const [key, value] of Object.entries(data)) localStorage.setItem(key, value)
  }
  try {
    replaceWith(backup.localStorage)
  } catch {
    replaceWith(before)
    throw new BackupError(
      'This browser ran out of room for the backup. Nothing in this browser was changed.',
    )
  }
}
