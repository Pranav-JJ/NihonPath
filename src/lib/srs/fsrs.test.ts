import { describe, expect, it } from 'vitest'
import { newReviewCard, previewIntervals, reviewCard } from './fsrs'

const NOW = new Date('2026-01-01T00:00:00Z')

describe('newReviewCard', () => {
  it('creates a fresh card that is due immediately', () => {
    const card = newReviewCard('kana', 'hiragana-a', NOW)
    expect(card.state).toBe('new')
    expect(card.reps).toBe(0)
    expect(card.due).toBe(NOW.getTime())
    expect(card.key).toBe('kana:hiragana-a')
  })
})

describe('reviewCard', () => {
  const fresh = newReviewCard('kana', 'hiragana-a', NOW)

  it('increments reps and leaves the "new" state after a review', () => {
    const { card } = reviewCard(fresh, 'good', NOW)
    expect(card.reps).toBe(1)
    expect(card.state).not.toBe('new')
    expect(card.due).toBeGreaterThan(NOW.getTime())
  })

  it('schedules "again" sooner than "good", and "good" no later than "easy"', () => {
    const again = reviewCard(fresh, 'again', NOW).card.due
    const good = reviewCard(fresh, 'good', NOW).card.due
    const easy = reviewCard(fresh, 'easy', NOW).card.due
    expect(again).toBeLessThan(good)
    expect(good).toBeLessThanOrEqual(easy)
  })

  it('emits a log stamped with the review time and rating', () => {
    const { log } = reviewCard(fresh, 'good', NOW)
    expect(log.rating).toBe('good')
    expect(log.reviewedAt).toBe(NOW.getTime())
    expect(log.key).toBe(fresh.key)
  })
})

describe('previewIntervals', () => {
  it('returns monotonically non-decreasing due times across ratings', () => {
    const fresh = newReviewCard('vocab', 'v1', NOW)
    const p = previewIntervals(fresh, NOW)
    expect(p.again).toBeLessThanOrEqual(p.hard)
    expect(p.hard).toBeLessThanOrEqual(p.good)
    expect(p.good).toBeLessThanOrEqual(p.easy)
  })
})
