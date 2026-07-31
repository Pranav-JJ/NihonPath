import { db, type StoredReviewLog } from './db'
import type { ReviewCard, ReviewLog, StudyItemType } from '@/schemas'

/**
 * Review repository — persistence for the unified FSRS queue.
 * Scheduling math lives in the framework-agnostic FSRS wrapper (M7); this layer
 * only reads/writes cards and logs.
 */

export function getCard(key: string): Promise<ReviewCard | undefined> {
  return db.reviewCards.get(key)
}

export async function getCards(keys: string[]): Promise<Map<string, ReviewCard>> {
  const cards = await db.reviewCards.bulkGet(keys)
  const map = new Map<string, ReviewCard>()
  cards.forEach((c) => {
    if (c) map.set(c.key, c)
  })
  return map
}

export function putCard(card: ReviewCard): Promise<string> {
  return db.reviewCards.put(card)
}

export function putCards(cards: ReviewCard[]): Promise<string> {
  return db.reviewCards.bulkPut(cards)
}

/** Cards due at or before `now` (epoch ms), soonest first. */
export function getDueCards(now: number = Date.now(), limit?: number): Promise<ReviewCard[]> {
  const coll = db.reviewCards.where('due').belowOrEqual(now)
  return limit ? coll.limit(limit).sortBy('due') : coll.sortBy('due')
}

export function countDue(now: number = Date.now()): Promise<number> {
  return db.reviewCards.where('due').belowOrEqual(now).count()
}

export async function countDueByType(
  now: number = Date.now(),
): Promise<Record<StudyItemType, number>> {
  const due = await db.reviewCards.where('due').belowOrEqual(now).toArray()
  const counts: Record<StudyItemType, number> = { kana: 0, kanji: 0, vocab: 0, grammar: 0 }
  for (const c of due) counts[c.type]++
  return counts
}

export function addLog(log: ReviewLog): Promise<number> {
  return db.reviewLogs.add(log as StoredReviewLog)
}
