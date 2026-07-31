import { db } from './db'
import { dailyStatSchema, type DailyStat } from '@/schemas'
import { todayKey } from '@/lib/date'

/**
 * Daily stats repository — powers streaks and the progress dashboard (M12).
 * One row per local calendar day.
 */

export function getDay(date: string = todayKey()): Promise<DailyStat | undefined> {
  return db.dailyStats.get(date)
}

/** Most recent `days` stat rows, oldest → newest. */
export async function getRecentDays(days: number): Promise<DailyStat[]> {
  const all = await db.dailyStats.orderBy('date').reverse().limit(days).toArray()
  return all.reverse()
}

export function getAllDays(): Promise<DailyStat[]> {
  return db.dailyStats.orderBy('date').toArray()
}

type DailyDelta = Partial<Pick<DailyStat, 'studied' | 'correct' | 'reviews'>>

/** Add to today's counters, creating the row if needed. */
export async function bumpToday(delta: DailyDelta, dailyGoal?: number): Promise<DailyStat> {
  const date = todayKey()
  return db.transaction('rw', db.dailyStats, async () => {
    const existing = await db.dailyStats.get(date)
    const base: DailyStat = existing ?? dailyStatSchema.parse({ date })
    const updated: DailyStat = {
      ...base,
      studied: base.studied + (delta.studied ?? 0),
      correct: base.correct + (delta.correct ?? 0),
      reviews: base.reviews + (delta.reviews ?? 0),
    }
    updated.goalMet = dailyGoal ? updated.studied >= dailyGoal : base.goalMet
    await db.dailyStats.put(updated)
    return updated
  })
}
