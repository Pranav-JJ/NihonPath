import type { Rating } from '@/schemas'

/**
 * Framework-agnostic session state machine. It manages an ordered queue, the
 * current position, and per-item outcomes — but knows nothing about React,
 * FSRS, or how items are rendered. Reused by section drills (M8) and the unified
 * review queue.
 */

export interface SessionOutcome {
  key: string
  rating: Rating
  correct: boolean
}

export interface SessionState<T> {
  items: readonly T[]
  index: number
  outcomes: SessionOutcome[]
  done: boolean
}

export interface SessionSummary {
  total: number
  correct: number
  /** 0–1; 0 when nothing has been answered. */
  accuracy: number
}

export function createSession<T>(items: readonly T[]): SessionState<T> {
  return { items, index: 0, outcomes: [], done: items.length === 0 }
}

export function currentItem<T>(state: SessionState<T>): T | undefined {
  return state.items[state.index]
}

/** Record an outcome for the current item and advance the queue. */
export function recordOutcome<T>(
  state: SessionState<T>,
  outcome: SessionOutcome,
): SessionState<T> {
  if (state.done) return state
  const index = state.index + 1
  return {
    ...state,
    outcomes: [...state.outcomes, outcome],
    index,
    done: index >= state.items.length,
  }
}

export function sessionSummary<T>(state: SessionState<T>): SessionSummary {
  const total = state.outcomes.length
  const correct = state.outcomes.reduce((n, o) => n + (o.correct ? 1 : 0), 0)
  return { total, correct, accuracy: total === 0 ? 0 : correct / total }
}
