import { db } from './db'
import { itemKey, type StudyItemType } from '@/schemas'
import type { ProgressRecord, StudyStatus } from '@/schemas'

/**
 * Progress repository — lightweight mastery tracking (MVP).
 * Pure async functions over Dexie; no React/framework coupling.
 */

export function getProgress(key: string): Promise<ProgressRecord | undefined> {
  return db.progress.get(key)
}

export function getProgressForType(type: StudyItemType): Promise<ProgressRecord[]> {
  return db.progress.where('type').equals(type).toArray()
}

export async function getProgressMap(keys: string[]): Promise<Map<string, ProgressRecord>> {
  const records = await db.progress.bulkGet(keys)
  const map = new Map<string, ProgressRecord>()
  records.forEach((r) => {
    if (r) map.set(r.key, r)
  })
  return map
}

/** Status counts among *recorded* items of a type (callers derive `new` from totals). */
export async function getStatusCounts(
  type: StudyItemType,
): Promise<{ learning: number; known: number }> {
  const records = await getProgressForType(type)
  let learning = 0
  let known = 0
  for (const r of records) {
    if (r.status === 'known') known++
    else if (r.status === 'learning') learning++
  }
  return { learning, known }
}

/** Derive the next lightweight status from a graded attempt. */
function nextStatus(prevCorrect: number, correct: boolean): StudyStatus {
  if (!correct) return 'learning'
  return prevCorrect + 1 >= 3 ? 'known' : 'learning'
}

/**
 * Record a single graded attempt, creating the record if needed.
 * Returns the updated record.
 */
export async function recordAttempt(
  type: StudyItemType,
  id: string,
  correct: boolean,
): Promise<ProgressRecord> {
  const key = itemKey(type, id)
  const now = Date.now()
  return db.transaction('rw', db.progress, async () => {
    const existing = await db.progress.get(key)
    const base: ProgressRecord = existing ?? {
      key,
      type,
      id,
      status: 'new',
      correct: 0,
      incorrect: 0,
      createdAt: now,
      updatedAt: now,
    }
    const updated: ProgressRecord = {
      ...base,
      correct: base.correct + (correct ? 1 : 0),
      incorrect: base.incorrect + (correct ? 0 : 1),
      status: nextStatus(base.correct, correct),
      lastSeenAt: now,
      updatedAt: now,
    }
    await db.progress.put(updated)
    return updated
  })
}

/** Directly set a status (e.g. "mark as known" from a browse view). */
export async function setStatus(
  type: StudyItemType,
  id: string,
  status: StudyStatus,
): Promise<void> {
  const key = itemKey(type, id)
  const now = Date.now()
  const existing = await db.progress.get(key)
  const base: ProgressRecord = existing ?? {
    key,
    type,
    id,
    status: 'new',
    correct: 0,
    incorrect: 0,
    createdAt: now,
    updatedAt: now,
  }
  await db.progress.put({ ...base, status, updatedAt: now })
}
