import { itemKey, type Rating, type ReviewCard, type StudyItemType } from '@/schemas'
import { progressRepo, reviewRepo, statsRepo } from '@/lib/db'
import { isPassingRating, newReviewCard, reviewCard } from './fsrs'

/**
 * Orchestrates a single review: FSRS scheduling (pure wrapper) + persistence
 * (review card, log, lightweight progress, daily stats). Framework-agnostic —
 * the UI layer (session hook) calls these; no React here.
 */

/** Get an item's review card, creating (and persisting) one if it's new. */
export async function ensureCard(type: StudyItemType, id: string): Promise<ReviewCard> {
  const key = itemKey(type, id)
  const existing = await reviewRepo.getCard(key)
  if (existing) return existing
  const card = newReviewCard(type, id)
  await reviewRepo.putCard(card)
  return card
}

/**
 * Grade a card: reschedule via FSRS, persist everything, and update progress +
 * today's stats. Returns the rescheduled card.
 */
export async function gradeCard(
  card: ReviewCard,
  rating: Rating,
  dailyGoal?: number,
): Promise<ReviewCard> {
  const { card: next, log } = reviewCard(card, rating)
  const passed = isPassingRating(rating)
  await reviewRepo.putCard(next)
  await reviewRepo.addLog(log)
  await progressRepo.recordAttempt(card.type, card.id, passed)
  await statsRepo.bumpToday({ studied: 1, correct: passed ? 1 : 0, reviews: 1 }, dailyGoal)
  return next
}

/** The due queue (soonest first), optionally capped. */
export function getDueCards(now?: number, limit?: number): Promise<ReviewCard[]> {
  return reviewRepo.getDueCards(now, limit)
}

export function countDue(now?: number): Promise<number> {
  return reviewRepo.countDue(now)
}

export function countDueByType(now?: number): Promise<Record<StudyItemType, number>> {
  return reviewRepo.countDueByType(now)
}
