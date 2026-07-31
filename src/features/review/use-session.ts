import { useCallback, useEffect, useRef, useState } from 'react'
import type { Rating } from '@/schemas'
import { isPassingRating } from '@/lib/srs'
import {
  createSession,
  currentItem,
  recordOutcome,
  sessionSummary,
  type SessionState,
  type SessionSummary,
} from './session'

interface UseSessionOptions<T> {
  /** Stable key for an item (used to record outcomes). */
  getKey: (item: T) => string
  /** Persist a grade (e.g. reviewService.gradeCard or a drill's progress write). */
  onGrade: (item: T, rating: Rating) => Promise<void> | void
}

export interface UseSessionResult<T> {
  state: SessionState<T>
  current: T | undefined
  index: number
  total: number
  done: boolean
  summary: SessionSummary
  /** Grade the current item; `correct` defaults to (rating !== 'again'). */
  submit: (rating: Rating, correct?: boolean) => Promise<void>
  restart: () => void
}

/**
 * Drives a {@link SessionState} for the UI: exposes the current item, progress,
 * and a `submit` that persists the grade then advances. Generic over item type
 * so kana drills and mixed reviews share one runner.
 */
export function useSession<T>(
  items: readonly T[],
  options: UseSessionOptions<T>,
): UseSessionResult<T> {
  const [state, setState] = useState<SessionState<T>>(() => createSession(items))

  // Keep handlers in a ref so `submit` stays stable and effects don't churn.
  const optionsRef = useRef(options)
  optionsRef.current = options

  // Rebuild the session when the item list identity changes.
  useEffect(() => {
    setState(createSession(items))
  }, [items])

  const current = currentItem(state)

  const submit = useCallback(
    async (rating: Rating, correct?: boolean) => {
      const item = currentItem(state)
      if (!item || state.done) return
      await optionsRef.current.onGrade(item, rating)
      setState((s) =>
        recordOutcome(s, {
          key: optionsRef.current.getKey(item),
          rating,
          correct: correct ?? isPassingRating(rating),
        }),
      )
    },
    [state],
  )

  const restart = useCallback(() => setState(createSession(items)), [items])

  return {
    state,
    current,
    index: state.index,
    total: state.items.length,
    done: state.done,
    summary: sessionSummary(state),
    submit,
    restart,
  }
}
