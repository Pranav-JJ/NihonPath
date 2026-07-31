import type { DailyStat } from '@/schemas'
import { addDaysToKey, todayKey } from '@/lib/date'

/**
 * Current study streak: consecutive days with activity ending today (or, if
 * today has no activity yet, ending yesterday so an in-progress day isn't
 * prematurely counted as a break).
 */
export function computeStreak(days: DailyStat[]): number {
  const active = new Set(days.filter((d) => d.studied > 0).map((d) => d.date))
  let cursor = todayKey()
  if (!active.has(cursor)) cursor = addDaysToKey(cursor, -1)
  let streak = 0
  while (active.has(cursor)) {
    streak++
    cursor = addDaysToKey(cursor, -1)
  }
  return streak
}

export interface StatsTotals {
  studied: number
  correct: number
  reviews: number
  accuracy: number
}

export function computeTotals(days: DailyStat[]): StatsTotals {
  const studied = days.reduce((n, d) => n + d.studied, 0)
  const correct = days.reduce((n, d) => n + d.correct, 0)
  const reviews = days.reduce((n, d) => n + d.reviews, 0)
  return { studied, correct, reviews, accuracy: studied === 0 ? 0 : correct / studied }
}
