import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating as FsrsRating,
  State as FsrsState,
  type Card as FsrsCard,
  type FSRS,
  type Grade,
} from 'ts-fsrs'
import { itemKey } from '@/schemas'
import type { Rating, ReviewCard, ReviewCardState, ReviewLog, StudyItemType } from '@/schemas'

/**
 * Pure wrapper around ts-fsrs. This is the ONLY module that imports the library:
 * it maps between our framework-agnostic, serializable {@link ReviewCard} schema
 * and the library's `Card`, so ts-fsrs types never leak into storage or the UI.
 */

let instance: FSRS | null = null
function engine(): FSRS {
  if (!instance) instance = fsrs(generatorParameters())
  return instance
}

const STATE_TO_FSRS: Record<ReviewCardState, FsrsState> = {
  new: FsrsState.New,
  learning: FsrsState.Learning,
  review: FsrsState.Review,
  relearning: FsrsState.Relearning,
}
const STATE_FROM_FSRS: Record<FsrsState, ReviewCardState> = {
  [FsrsState.New]: 'new',
  [FsrsState.Learning]: 'learning',
  [FsrsState.Review]: 'review',
  [FsrsState.Relearning]: 'relearning',
}
const RATING_TO_FSRS: Record<Rating, Grade> = {
  again: FsrsRating.Again,
  hard: FsrsRating.Hard,
  good: FsrsRating.Good,
  easy: FsrsRating.Easy,
}

/** Ratings that count as a successful recall (drive lightweight progress). */
export function isPassingRating(rating: Rating): boolean {
  return rating !== 'again'
}

/**
 * Rebuild a ts-fsrs Card from our stored shape. Starting from an empty card keeps
 * us robust if the library adds new Card fields — we only overwrite what we own.
 */
function toFsrsCard(rc: ReviewCard): FsrsCard {
  const base = createEmptyCard(new Date(rc.lastReview ?? rc.due))
  return {
    ...base,
    due: new Date(rc.due),
    stability: rc.stability,
    difficulty: rc.difficulty,
    elapsed_days: rc.elapsedDays,
    scheduled_days: rc.scheduledDays,
    reps: rc.reps,
    lapses: rc.lapses,
    state: STATE_TO_FSRS[rc.state],
    ...(rc.lastReview !== undefined ? { last_review: new Date(rc.lastReview) } : {}),
  }
}

function fromFsrsCard(
  card: FsrsCard,
  ref: { key: string; type: StudyItemType; id: string },
): ReviewCard {
  return {
    key: ref.key,
    type: ref.type,
    id: ref.id,
    due: card.due.getTime(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsedDays: card.elapsed_days,
    scheduledDays: card.scheduled_days,
    reps: card.reps,
    lapses: card.lapses,
    state: STATE_FROM_FSRS[card.state],
    ...(card.last_review ? { lastReview: card.last_review.getTime() } : {}),
  }
}

/** A brand-new card for an item, due immediately. */
export function newReviewCard(
  type: StudyItemType,
  id: string,
  now: Date = new Date(),
): ReviewCard {
  const key = itemKey(type, id)
  return fromFsrsCard(createEmptyCard(now), { key, type, id })
}

export interface ReviewOutcome {
  card: ReviewCard
  log: ReviewLog
}

/** Apply a rating, returning the rescheduled card and a review log entry. */
export function reviewCard(
  rc: ReviewCard,
  rating: Rating,
  now: Date = new Date(),
): ReviewOutcome {
  const { card } = engine().next(toFsrsCard(rc), now, RATING_TO_FSRS[rating])
  const next = fromFsrsCard(card, { key: rc.key, type: rc.type, id: rc.id })
  const log: ReviewLog = {
    key: rc.key,
    rating,
    state: next.state,
    due: next.due,
    stability: next.stability,
    difficulty: next.difficulty,
    elapsedDays: next.elapsedDays,
    reviewedAt: now.getTime(),
  }
  return { card: next, log }
}

/** Preview the next due timestamp for each rating (for "Good → in 3d" hints). */
export function previewIntervals(
  rc: ReviewCard,
  now: Date = new Date(),
): Record<Rating, number> {
  const card = toFsrsCard(rc)
  const eng = engine()
  const out = {} as Record<Rating, number>
  ;(['again', 'hard', 'good', 'easy'] as const).forEach((rating) => {
    out[rating] = eng.next(card, now, RATING_TO_FSRS[rating]).card.due.getTime()
  })
  return out
}
