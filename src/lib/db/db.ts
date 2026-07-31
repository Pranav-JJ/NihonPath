import Dexie, { type Table } from 'dexie'
import type { DailyStat, ProgressRecord, ReviewCard, ReviewLog } from '@/schemas'

/** Review logs get a Dexie auto-increment id (not part of the domain schema). */
export type StoredReviewLog = ReviewLog & { id?: number }

/**
 * IndexedDB store for all *user* data (progress, SRS cards, stats).
 * Content is NOT stored here — it's loaded from static JSON shards (M6).
 * Primary keys use the unified itemKey ("type:id") so a single review queue
 * can mix kana / kanji / vocab / grammar.
 */
export class JlhDatabase extends Dexie {
  progress!: Table<ProgressRecord, string>
  reviewCards!: Table<ReviewCard, string>
  reviewLogs!: Table<StoredReviewLog, number>
  dailyStats!: Table<DailyStat, string>

  constructor() {
    super('jlh')
    // Indexes are declared on fields we query by; other fields are stored as-is.
    this.version(1).stores({
      progress: 'key, type, status, updatedAt',
      reviewCards: 'key, type, due, state',
      reviewLogs: '++id, key, reviewedAt',
      dailyStats: 'date',
    })
  }
}

export const db = new JlhDatabase()

/** Names of the user-data tables (used by export/import & reset in M13). */
export const USER_TABLES = ['progress', 'reviewCards', 'reviewLogs', 'dailyStats'] as const

/** Wipe all user data (used by Settings → reset and before an import). */
export async function clearAllUserData(): Promise<void> {
  await db.transaction('rw', db.progress, db.reviewCards, db.reviewLogs, db.dailyStats, async () => {
    await Promise.all([
      db.progress.clear(),
      db.reviewCards.clear(),
      db.reviewLogs.clear(),
      db.dailyStats.clear(),
    ])
  })
}
