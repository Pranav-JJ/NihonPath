import { z } from 'zod'
import { studyItemTypeSchema } from './common'

/**
 * User progress & review models (persisted in IndexedDB via Dexie in M5).
 *
 * The review-card shape mirrors an FSRS card but is defined here as our OWN
 * framework-agnostic, serializable schema — the ts-fsrs wrapper (M7) maps to/from
 * this so review logic never leaks the library's types into storage.
 */

/** Lightweight mastery status shown on section dashboards (MVP). */
export const studyStatusSchema = z.enum(['new', 'learning', 'known'])
export type StudyStatus = z.infer<typeof studyStatusSchema>

export const progressRecordSchema = z.object({
  key: z.string(), // itemKey: "kana:hiragana-a"
  type: studyItemTypeSchema,
  id: z.string(),
  status: studyStatusSchema.default('new'),
  correct: z.number().int().nonnegative().default(0),
  incorrect: z.number().int().nonnegative().default(0),
  lastSeenAt: z.number().optional(), // epoch ms
  createdAt: z.number(),
  updatedAt: z.number(),
})
export type ProgressRecord = z.infer<typeof progressRecordSchema>

/** Grades a learner can give an item during review (maps to FSRS ratings in M7). */
export const ratingSchema = z.enum(['again', 'hard', 'good', 'easy'])
export type Rating = z.infer<typeof ratingSchema>

/** FSRS scheduling state, serialized (maps to ts-fsrs numeric State in M7). */
export const reviewCardStateSchema = z.enum(['new', 'learning', 'review', 'relearning'])
export type ReviewCardState = z.infer<typeof reviewCardStateSchema>

export const reviewCardSchema = z.object({
  key: z.string(), // itemKey (primary key)
  type: studyItemTypeSchema,
  id: z.string(),
  due: z.number(), // epoch ms when next due
  stability: z.number(),
  difficulty: z.number(),
  elapsedDays: z.number(),
  scheduledDays: z.number(),
  reps: z.number().int().nonnegative(),
  lapses: z.number().int().nonnegative(),
  state: reviewCardStateSchema,
  lastReview: z.number().optional(), // epoch ms
})
export type ReviewCard = z.infer<typeof reviewCardSchema>

/** Optional audit log of each review (kept small; useful for stats). */
export const reviewLogSchema = z.object({
  key: z.string(),
  rating: ratingSchema,
  state: reviewCardStateSchema,
  due: z.number(),
  stability: z.number(),
  difficulty: z.number(),
  elapsedDays: z.number(),
  reviewedAt: z.number(),
})
export type ReviewLog = z.infer<typeof reviewLogSchema>

/** Per-day rollup powering the streak and stats dashboard. */
export const dailyStatSchema = z.object({
  date: z.string(), // 'YYYY-MM-DD' (local)
  studied: z.number().int().nonnegative().default(0),
  correct: z.number().int().nonnegative().default(0),
  reviews: z.number().int().nonnegative().default(0),
  goalMet: z.boolean().default(false),
})
export type DailyStat = z.infer<typeof dailyStatSchema>
