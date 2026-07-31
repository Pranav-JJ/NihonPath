import { useCallback, useEffect, useMemo, useState } from 'react'
import type { StudyItemType, StudyStatus } from '@/schemas'
import { progressRepo } from '@/lib/db'

/**
 * Loads the mastery status for items of a type into an id→status map, with a
 * `refresh` to re-pull after study. Optionally filter by id prefix (kana uses
 * this to split hiragana vs katakana, which share the 'kana' type).
 */
export function useProgressStatus(type: StudyItemType, idPrefix?: string) {
  const [statusById, setStatusById] = useState<Map<string, StudyStatus>>(new Map())

  const refresh = useCallback(async () => {
    const records = await progressRepo.getProgressForType(type)
    const map = new Map<string, StudyStatus>()
    for (const r of records) {
      if (!idPrefix || r.id.startsWith(idPrefix)) map.set(r.id, r.status)
    }
    setStatusById(map)
  }, [type, idPrefix])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const learned = useMemo(
    () => [...statusById.values()].filter((s) => s === 'known').length,
    [statusById],
  )

  return { statusById, learned, refresh }
}
