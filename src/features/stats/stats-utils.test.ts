import { describe, expect, it } from 'vitest'
import type { DailyStat } from '@/schemas'
import { addDaysToKey, todayKey } from '@/lib/date'
import { computeStreak, computeTotals } from './stats-utils'

const day = (date: string, studied: number): DailyStat => ({
  date,
  studied,
  correct: studied,
  reviews: studied,
  goalMet: false,
})

describe('computeStreak', () => {
  const today = todayKey()
  const yesterday = addDaysToKey(today, -1)
  const twoAgo = addDaysToKey(today, -2)

  it('counts consecutive active days ending today', () => {
    expect(computeStreak([day(today, 5), day(yesterday, 3)])).toBe(2)
  })

  it('still counts a streak ending yesterday when today has no activity yet', () => {
    expect(computeStreak([day(yesterday, 3), day(twoAgo, 2)])).toBe(2)
  })

  it('returns 0 when the most recent activity is older than yesterday', () => {
    expect(computeStreak([day(twoAgo, 2)])).toBe(0)
  })
})

describe('computeTotals', () => {
  it('sums counters and computes accuracy', () => {
    const totals = computeTotals([day('2026-01-01', 4), day('2026-01-02', 6)])
    expect(totals.studied).toBe(10)
    expect(totals.accuracy).toBeCloseTo(1)
  })
})
