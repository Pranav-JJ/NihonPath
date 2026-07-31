import { z } from 'zod'
import {
  dailyStatSchema,
  progressRecordSchema,
  reviewCardSchema,
  reviewLogSchema,
  settingsSchema,
} from '@/schemas'
import { clearAllUserData, db } from '@/lib/db'
import { clearContentCache } from '@/lib/content'
import { getSettingsSnapshot, useSettingsStore } from '@/stores/settings-store'

/**
 * Local backup: export/import all user data + settings as a single JSON blob.
 * This is the no-backend safety net — the only way users move progress between
 * devices or recover it, so it's an explicit, first-class feature.
 */

const BACKUP_VERSION = 1

export const backupSchema = z.object({
  version: z.number().int(),
  exportedAt: z.string().optional(),
  settings: settingsSchema.partial().optional(),
  progress: z.array(progressRecordSchema).default([]),
  reviewCards: z.array(reviewCardSchema).default([]),
  // Stored logs carry a Dexie auto-increment id not present in the domain schema.
  reviewLogs: z.array(reviewLogSchema.extend({ id: z.number().optional() })).default([]),
  dailyStats: z.array(dailyStatSchema).default([]),
})
export type BackupData = z.infer<typeof backupSchema>

export async function exportUserData(): Promise<BackupData> {
  const [progress, reviewCards, reviewLogs, dailyStats] = await Promise.all([
    db.progress.toArray(),
    db.reviewCards.toArray(),
    db.reviewLogs.toArray(),
    db.dailyStats.toArray(),
  ])
  return {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    settings: getSettingsSnapshot(),
    progress,
    reviewCards,
    reviewLogs,
    dailyStats,
  }
}

/**
 * Replace all local data with a validated backup. Throws if the payload is not a
 * recognisable backup, so the caller can surface an error without data loss.
 */
export async function importUserData(raw: unknown): Promise<void> {
  const parsed = backupSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error('This file is not a valid Japanese Learning Hub backup.')
  }
  const data = parsed.data

  await clearAllUserData()
  await db.transaction('rw', db.progress, db.reviewCards, db.reviewLogs, db.dailyStats, async () => {
    await db.progress.bulkPut(data.progress)
    await db.reviewCards.bulkPut(data.reviewCards)
    await db.reviewLogs.bulkPut(data.reviewLogs)
    await db.dailyStats.bulkPut(data.dailyStats)
  })

  if (data.settings) {
    useSettingsStore.getState().replaceAll(settingsSchema.parse(data.settings))
  }
  clearContentCache()
}

/** Wipe all progress and reset settings to defaults. */
export async function resetAllData(): Promise<void> {
  await clearAllUserData()
  useSettingsStore.getState().reset()
}
