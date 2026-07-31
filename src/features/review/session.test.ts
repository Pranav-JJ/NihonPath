import { describe, expect, it } from 'vitest'
import { createSession, currentItem, recordOutcome, sessionSummary } from './session'

const grade = (key: string, correct: boolean) =>
  ({ key, rating: correct ? ('good' as const) : ('again' as const), correct })

describe('session state machine', () => {
  it('is immediately done when there are no items', () => {
    const s = createSession([])
    expect(s.done).toBe(true)
    expect(currentItem(s)).toBeUndefined()
  })

  it('walks the queue in order and completes at the end', () => {
    let s = createSession(['a', 'b'])
    expect(s.done).toBe(false)
    expect(currentItem(s)).toBe('a')

    s = recordOutcome(s, grade('a', true))
    expect(currentItem(s)).toBe('b')
    expect(s.done).toBe(false)

    s = recordOutcome(s, grade('b', false))
    expect(s.done).toBe(true)
    expect(currentItem(s)).toBeUndefined()
  })

  it('ignores outcomes recorded after completion', () => {
    let s = createSession(['a'])
    s = recordOutcome(s, grade('a', true))
    const after = recordOutcome(s, grade('a', true))
    expect(after.outcomes).toHaveLength(1)
  })

  it('summarizes correct count and accuracy', () => {
    let s = createSession(['a', 'b', 'c', 'd'])
    s = recordOutcome(s, grade('a', true))
    s = recordOutcome(s, grade('b', true))
    s = recordOutcome(s, grade('c', false))
    s = recordOutcome(s, grade('d', true))
    const summary = sessionSummary(s)
    expect(summary.total).toBe(4)
    expect(summary.correct).toBe(3)
    expect(summary.accuracy).toBeCloseTo(0.75)
  })
})
