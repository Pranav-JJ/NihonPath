import { z } from 'zod'

/**
 * Canonical shared primitives used across content, progress, and review schemas.
 * This is the single source of truth for JLPT levels and study-item types.
 */

export const JLPT_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'] as const
export const jlptLevelSchema = z.enum(JLPT_LEVELS)
export type JlptLevel = z.infer<typeof jlptLevelSchema>

/**
 * The item categories that participate in the unified review/SRS system.
 * Reading/listening/everyday are lesson-style content, not individually SRS-scheduled.
 */
export const STUDY_ITEM_TYPES = ['kana', 'kanji', 'vocab', 'grammar'] as const
export const studyItemTypeSchema = z.enum(STUDY_ITEM_TYPES)
export type StudyItemType = z.infer<typeof studyItemTypeSchema>

/**
 * Stable composite key `"type:id"` used as the primary key in the progress and
 * review stores, so a single queue can mix kana, kanji, vocab, and grammar.
 */
export type ItemKey = `${StudyItemType}:${string}`

export function itemKey(type: StudyItemType, id: string): ItemKey {
  return `${type}:${id}`
}

export function parseItemKey(key: string): { type: StudyItemType; id: string } {
  const sep = key.indexOf(':')
  if (sep === -1) throw new Error(`Malformed item key: ${key}`)
  const type = key.slice(0, sep)
  const parsed = studyItemTypeSchema.safeParse(type)
  if (!parsed.success) throw new Error(`Unknown study item type in key: ${key}`)
  return { type: parsed.data, id: key.slice(sep + 1) }
}
