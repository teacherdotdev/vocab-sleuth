import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Header } from '../components/Header'
import { Footer } from '../components/Footer'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { navigate } from '../hooks/useRoute'
import { listSourceId } from '../lib/sources'
import { saveSelectedSource } from '../lib/storage'
import { MAX_WORD_LENGTH, MIN_WORD_LENGTH, extraLetters, foldAccents } from '../lib/letters'
import {
  MAX_LIST_NAME,
  deleteList,
  loadLists,
  parseWords,
  upsertList,
  type CustomWordList,
} from '../lib/wordLists'
import {
  BackupError,
  downloadBackup,
  readBackup,
  restoreBackup,
  type Backup,
} from '../lib/backup'

const buttonClass =
  'rounded-md bg-white px-3 py-1.5 text-sm font-medium text-slate-800 ring-1 ring-slate-300 hover:bg-amber-50 hover:ring-amber-400'
const primaryClass =
  'rounded-md bg-slate-800 px-3 py-1.5 text-sm font-semibold text-white ring-1 ring-slate-800 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-slate-800'

type Editing = { id: string | null } | null

export function MyListsPage() {
  const [lists, setLists] = useState<CustomWordList[]>(loadLists)
  const [editing, setEditing] = useState<Editing>(null)
  const [deleting, setDeleting] = useState<CustomWordList | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const refresh = () => setLists(loadLists())

  const play = (list: CustomWordList) => {
    saveSelectedSource(listSourceId(list.id))
    navigate('/')
  }

  const editingList = editing?.id ? lists.find((l) => l.id === editing.id) : undefined

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header rightLink={{ href: '/', label: '← Back to game' }} />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        {editing ? (
          <ListEditor
            key={editing.id ?? 'new'}
            list={editingList}
            onCancel={() => setEditing(null)}
            onSaved={(name) => {
              refresh()
              setEditing(null)
              setNotice(`Saved “${name}”.`)
            }}
          />
        ) : (
          <>
            <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0 flex-1 basis-72">
                <h1 className="mb-1 text-2xl font-bold">My Word Lists</h1>
                <p className="text-sm text-slate-600">
                  Play your own spelling, vocabulary or subject words, in English or any language
                  written with the Latin alphabet.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <BackupMenu />
                <button
                  type="button"
                  onClick={() => {
                    setNotice(null)
                    setEditing({ id: null })
                  }}
                  className={primaryClass}
                >
                  New word list
                </button>
              </div>
            </div>

            {notice && (
              <p role="status" className="mb-4 rounded-md bg-green-50 px-3 py-2 text-sm text-green-900 ring-1 ring-green-200">
                {notice}
              </p>
            )}

            {lists.length === 0 ? (
              <p className="mb-8 rounded-lg bg-white p-5 text-sm text-slate-600 ring-1 ring-slate-200">
                You haven't made any word lists yet. Make one, then pick it from{' '}
                <span className="font-medium">Change grade</span> on the game.
              </p>
            ) : (
              <ListsTable
                lists={lists}
                onPlay={play}
                onEdit={(l) => {
                  setNotice(null)
                  setEditing({ id: l.id })
                }}
                onDelete={setDeleting}
              />
            )}
          </>
        )}
      </main>
      <Footer />
      {deleting && (
        <ConfirmDialog
          title={`Delete “${deleting.name}”?`}
          confirmLabel="Delete"
          danger
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            deleteList(deleting.id)
            refresh()
            setNotice(`Deleted “${deleting.name}”.`)
            setDeleting(null)
          }}
        >
          Its {deleting.words.length} words will be removed from this browser.
        </ConfirmDialog>
      )}
    </div>
  )
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

interface ListsTableProps {
  lists: CustomWordList[]
  onPlay: (l: CustomWordList) => void
  onEdit: (l: CustomWordList) => void
  onDelete: (l: CustomWordList) => void
}

function ListsTable({ lists, onPlay, onEdit, onDelete }: ListsTableProps) {
  return (
    <div className="mb-8 overflow-x-auto rounded-lg bg-white ring-1 ring-slate-200">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className="px-3 py-2 sm:px-4 font-semibold">Name</th>
            <th scope="col" className="px-3 py-2 sm:px-4 font-semibold">Words</th>
            <th scope="col" className="hidden px-3 sm:px-4 py-2 font-semibold sm:table-cell">Updated</th>
            <th scope="col" className="px-3 py-2 sm:px-4"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {lists.map((l) => (
            <tr key={l.id}>
              <td className="px-3 py-3 sm:px-4">
                <div className="font-medium text-slate-900">{l.name}</div>
              </td>
              <td className="px-3 py-3 sm:px-4 tabular-nums text-slate-700">{l.words.length}</td>
              <td className="hidden px-3 sm:px-4 py-3 text-slate-600 sm:table-cell">{formatDate(l.updatedAt)}</td>
              <td className="px-3 py-3 sm:px-4">
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" onClick={() => onPlay(l)} className={primaryClass}>
                    Play
                  </button>
                  <button type="button" onClick={() => onEdit(l)} className={buttonClass}>
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(l)}
                    aria-label={`Delete ${l.name}`}
                    className={buttonClass + ' hover:bg-red-50 hover:text-red-800 hover:ring-red-300'}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

interface ListEditorProps {
  list?: CustomWordList
  onCancel: () => void
  onSaved: (name: string) => void
}

function ListEditor({ list, onCancel, onSaved }: ListEditorProps) {
  const ids = useId()
  const [name, setName] = useState(list?.name ?? '')
  const [text, setText] = useState(list?.words.join('\n') ?? '')
  const [ignoreAccents, setIgnoreAccents] = useState(list?.ignoreAccents ?? false)

  const parsed = useMemo(() => parseWords(text, ignoreAccents), [text, ignoreAccents])
  const hasAccents = parsed.words.some((w) => foldAccents(w) !== w)
  const keys = extraLetters(ignoreAccents ? parsed.words.map(foldAccents) : parsed.words)
  const canSave = parsed.words.length > 0

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!canSave) return
    const finalName = name.trim() || 'Untitled list'
    upsertList({ name: finalName, words: parsed.words, ignoreAccents }, list?.id)
    onSaved(finalName)
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <h1 className="text-2xl font-bold">{list ? 'Edit word list' : 'New word list'}</h1>

      <div>
        <label htmlFor={`${ids}-name`} className="mb-1 block text-sm font-semibold text-slate-800">
          Name
        </label>
        <input
          id={`${ids}-name`}
          value={name}
          maxLength={MAX_LIST_NAME}
          onChange={(e) => setName(e.target.value)}
          placeholder="Week 12 spelling"
          className="w-full rounded-md bg-white px-3 py-2 text-sm ring-1 ring-slate-300 outline-none focus:ring-2 focus:ring-amber-500"
        />
      </div>

      <div>
        <label htmlFor={`${ids}-words`} className="mb-1 block text-sm font-semibold text-slate-800">
          Words
        </label>
        <p id={`${ids}-words-help`} className="mb-2 text-sm text-slate-600">
          Type or paste words, one per line or separated by commas. Each word needs{' '}
          {MIN_WORD_LENGTH} to {MAX_WORD_LENGTH} letters.
        </p>
        <textarea
          id={`${ids}-words`}
          aria-describedby={`${ids}-words-help ${ids}-summary`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={10}
          spellCheck={false}
          autoCapitalize="characters"
          placeholder={'planet\norbit\ngravity'}
          className="w-full rounded-md bg-white px-3 py-2 font-mono text-sm ring-1 ring-slate-300 outline-none focus:ring-2 focus:ring-amber-500"
        />
        <div id={`${ids}-summary`} className="mt-2 space-y-1 text-sm" aria-live="polite">
          <p className="font-medium text-slate-800">
            {parsed.words.length} {parsed.words.length === 1 ? 'word' : 'words'} ready
            {parsed.duplicates > 0 &&
              ` · ${parsed.duplicates} repeated ${parsed.duplicates === 1 ? 'word' : 'words'} left out`}
          </p>
          {parsed.problems.length > 0 && (
            <div className="rounded-md bg-amber-50 px-3 py-2 text-slate-700 ring-1 ring-amber-200">
              <p className="font-medium">These won't be saved:</p>
              <ul className="mt-1 list-disc pl-5">
                {parsed.problems.slice(0, 10).map((p, i) => (
                  <li key={i}>
                    <span className="font-mono font-semibold">{p.word}</span> {p.reason}
                  </li>
                ))}
              </ul>
              {parsed.problems.length > 10 && (
                <p className="mt-1">…and {parsed.problems.length - 10} more.</p>
              )}
            </div>
          )}
        </div>
      </div>

      <div>
        <label className="flex items-start gap-2 text-sm text-slate-800">
          <input
            type="checkbox"
            checked={ignoreAccents}
            onChange={(e) => setIgnoreAccents(e.target.checked)}
            className="mt-0.5 size-4 accent-slate-800"
          />
          <span>
            <span className="font-semibold">Ignore accent marks</span>
            <span className="block text-slate-600">
              Students type E for É and N for Ñ, and the answer shows its accents at the end.
              {!hasAccents && ' None of these words have accents yet.'}
            </span>
          </span>
        </label>
        {keys.length > 0 && (
          <p className="mt-2 text-sm text-slate-600">
            The keyboard will also have: <span className="font-semibold text-slate-800">{keys.join(' ')}</span>
          </p>
        )}
      </div>

      <div className="flex gap-2">
        <button type="submit" disabled={!canSave} className={primaryClass}>
          Save list
        </button>
        <button type="button" onClick={onCancel} className={buttonClass}>
          Cancel
        </button>
      </div>
    </form>
  )
}

// "Backup" at the top right: a menu with download and restore. It closes on
// Escape, on a click outside and after a choice, and gives focus back to its
// button.
function BackupMenu() {
  const menuId = useId()
  const fileRef = useRef<HTMLInputElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState<{ file: string; backup: Backup } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [restoreError, setRestoreError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  const choose = (action: () => void) => {
    setOpen(false)
    buttonRef.current?.focus()
    action()
  }

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError(null)
    try {
      setPending({ file: file.name, backup: await readBackup(file) })
    } catch (err) {
      setError(err instanceof BackupError ? err.message : 'This backup could not be read.')
    }
  }

  const restore = () => {
    if (!pending) return
    try {
      restoreBackup(pending.backup)
      window.location.reload()
    } catch (err) {
      setRestoreError(err instanceof BackupError ? err.message : 'The backup could not be restored.')
    }
  }

  const made = pending?.backup.createdAt ? new Date(pending.backup.createdAt) : null
  const itemClass =
    'block w-full rounded-md px-3 py-2 text-left text-sm font-medium text-slate-800 hover:bg-amber-50'

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => {
          setError(null)
          setOpen((o) => !o)
        }}
        className={buttonClass + ' inline-flex items-center gap-1.5'}
      >
        Backup
        <svg viewBox="0 0 12 12" aria-hidden="true" className={'size-3 transition ' + (open ? 'rotate-180' : '')}>
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute left-0 z-30 mt-2 w-64 sm:right-0 sm:left-auto rounded-lg bg-white p-1.5 shadow-lg ring-1 ring-slate-200"
        >
          <p className="px-3 pt-1.5 pb-2 text-xs leading-relaxed text-slate-500">
            Your word lists are saved in this browser. Download a backup now and then, and restore
            it here or in another browser.
          </p>
          <button type="button" role="menuitem" className={itemClass} onClick={() => choose(downloadBackup)}>
            Download backup
          </button>
          <button
            type="button"
            role="menuitem"
            className={itemClass}
            onClick={() => choose(() => fileRef.current?.click())}
          >
            Restore from backup…
          </button>
        </div>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        onChange={onFile}
        className="hidden"
      />
      {error && (
        <p
          role="alert"
          className="absolute left-0 z-20 mt-2 w-64 sm:right-0 sm:left-auto rounded-md bg-red-50 px-3 py-2 text-sm font-medium text-red-800 ring-1 ring-red-200"
        >
          {error}
        </p>
      )}
      {pending && (
        <ConfirmDialog
          title="Restore this backup?"
          confirmLabel="Replace and reload"
          danger
          error={restoreError}
          onCancel={() => {
            setPending(null)
            setRestoreError(null)
          }}
          onConfirm={restore}
          extra={{ label: 'Download current work first', onClick: downloadBackup }}
        >
          <p>
            <span className="font-medium">{pending.file}</span>
            {made && !Number.isNaN(made.getTime()) && <>, made {made.toLocaleString()}</>}.
          </p>
          <p className="mt-2">
            Restoring replaces everything Vocab Sleuth has saved in this browser, including your
            word lists.
          </p>
        </ConfirmDialog>
      )}
    </div>
  )
}
