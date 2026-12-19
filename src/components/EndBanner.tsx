import type { GameStatus } from '../types'

interface EndBannerProps {
  status: GameStatus
  answer: string | null
  /** Shown when there's another word to play. */
  onNext?: () => void
}

export function EndBanner({ status, answer, onNext }: EndBannerProps) {
  if (status === 'playing') return null
  return (
    <div
      className="flex min-h-10 flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center"
      aria-live="polite"
    >
      <p className="text-base font-semibold text-slate-800">
        {status === 'won' ? (
          'Nice work — you got it!'
        ) : (
          <>
            Out of guesses. The word was <span className="font-bold">{answer}</span>.
          </>
        )}
      </p>
      {onNext && (
        <button
          type="button"
          onClick={onNext}
          className="rounded-md bg-white px-3 py-1.5 text-sm font-medium text-slate-800 ring-1 ring-slate-300 hover:bg-amber-50 hover:ring-amber-400"
        >
          Play another word
        </button>
      )}
    </div>
  )
}
