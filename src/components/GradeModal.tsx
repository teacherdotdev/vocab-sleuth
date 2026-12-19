import { useEffect, useMemo } from 'react'
import { GRADES } from '../lib/grades'
import { listSourceId } from '../lib/sources'
import { loadLists, recentFirst, type CustomWordList } from '../lib/wordLists'
import { Link } from './Link'
import { openHowToPlay } from './HowToPlayModal'

interface GradeModalProps {
  open: boolean
  /** A grade id, or a `list:<id>` source id. */
  onSelect: (sourceId: string) => void
  onClose?: () => void
  currentSource: string | null
  /** Nothing has ever been picked in this browser: show the welcome. */
  firstVisit: boolean
}

const choiceClass = (active: boolean) =>
  'flex flex-col items-start rounded-lg px-4 py-3 text-left ring-1 transition ' +
  (active
    ? 'bg-slate-800 text-amber-50 ring-slate-800'
    : 'bg-slate-100 text-slate-900 ring-slate-300 hover:bg-amber-100 hover:ring-amber-500')

const detailClass = (active: boolean) => 'text-xs ' + (active ? 'text-amber-100' : 'text-slate-600')

export function GradeModal({ open, onSelect, onClose, currentSource, firstVisit }: GradeModalProps) {
  // Read again each time the modal opens.
  const lists = useMemo<CustomWordList[]>(() => (open ? recentFirst(loadLists()) : []), [open])

  useEffect(() => {
    if (!open || !onClose) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/60 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="grade-modal-title"
    >
      <div
        className="flex max-h-full w-full max-w-md flex-col rounded-xl bg-white p-6 shadow-2xl ring-1 ring-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {firstVisit ? (
          <>
            <h2 id="grade-modal-title" className="mb-1 text-xl font-semibold text-slate-900">
              Welcome to Vocab Sleuth
            </h2>
            <p className="mb-2 text-sm text-slate-600">
              A daily Wordle-style word puzzle with answers pulled from a grade-appropriate
              vocabulary list.
            </p>
            <p className="mb-4 text-sm font-medium text-slate-700">
              Pick a grade level to get started:
            </p>
          </>
        ) : (
          <>
            <h2 id="grade-modal-title" className="mb-1 text-xl font-semibold text-slate-900">
              {lists.length > 0 ? 'Pick a grade or word list' : 'Pick your grade level'}
            </h2>
            <p className="mb-4 text-sm text-slate-600">
              Each grade band has its own word list and word length.
            </p>
          </>
        )}
        <div className="grid grid-cols-2 gap-3">
          {GRADES.map((g) => {
            const active = g.id === currentSource
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => onSelect(g.id)}
                className={choiceClass(active)}
              >
                <span className="text-base font-semibold">{g.label}</span>
                <span className={detailClass(active)}>{g.list.wordLength} letters</span>
              </button>
            )
          })}
        </div>

        <h3 className="mt-5 mb-2 text-sm font-semibold text-slate-800">Your word lists</h3>
        {lists.length > 0 && (
          // Only the lists scroll; the grades above and the link below stay put.
          <div className="-mx-1 mb-3 grid max-h-72 min-h-16 grid-cols-1 gap-2 overflow-y-auto overscroll-contain p-1">
            {lists.map((l) => {
              const id = listSourceId(l.id)
              const active = id === currentSource
              return (
                <button key={l.id} type="button" onClick={() => onSelect(id)} className={choiceClass(active)}>
                  <span className="text-base font-semibold">{l.name}</span>
                  <span className={detailClass(active)}>
                    {l.words.length} {l.words.length === 1 ? 'word' : 'words'}
                  </span>
                </button>
              )
            })}
          </div>
        )}
        <p className="text-sm text-slate-600">
          {lists.length === 0 && 'Play your own spelling or vocabulary words, in any language. '}
          <Link
            href="/my-lists"
            className="font-medium text-amber-700 underline-offset-4 hover:underline"
          >
            {lists.length === 0 ? 'Make a word list' : 'Make or edit word lists'}
          </Link>
        </p>

        {firstVisit && (
          <p className="mt-4 text-center text-sm text-slate-600">
            New to the game?{' '}
            <button
              type="button"
              onClick={openHowToPlay}
              className="font-medium text-amber-700 underline-offset-4 hover:underline"
            >
              Learn how to play
            </button>
          </p>
        )}
      </div>
    </div>
  )
}
