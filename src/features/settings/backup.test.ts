// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { clearAllUserData, progressRepo } from '@/lib/db'
import { reviewService } from '@/lib/srs'
import { useSettingsStore } from '@/stores/settings-store'
import { exportUserData, importUserData } from './backup'

// jsdom gives us localStorage (settings store) + fake-indexeddb gives us IDB (Dexie).
beforeEach(async () => {
  await clearAllUserData()
  useSettingsStore.getState().reset()
})

describe('backup export/import round-trip', () => {
  it('restores progress, review cards, and settings from an exported blob', async () => {
    // Seed some state.
    await progressRepo.recordAttempt('kana', 'hiragana-a', true)
    await reviewService.ensureCard('vocab', 'vocab-mizu')
    useSettingsStore.getState().setDailyGoal(42)

    const blob = await exportUserData()
    expect(blob.progress.length).toBe(1)
    expect(blob.reviewCards.length).toBe(1)
    expect(blob.settings?.dailyGoal).toBe(42)

    // Wipe, then restore.
    await clearAllUserData()
    useSettingsStore.getState().reset()
    expect(await progressRepo.getProgress('kana:hiragana-a')).toBeUndefined()
    expect(useSettingsStore.getState().dailyGoal).not.toBe(42)

    await importUserData(blob)
    expect(await progressRepo.getProgress('kana:hiragana-a')).toBeDefined()
    expect(useSettingsStore.getState().dailyGoal).toBe(42)
  })

  it('rejects a non-backup payload without touching data', async () => {
    await progressRepo.recordAttempt('kana', 'hiragana-a', true)
    await expect(importUserData({ nonsense: true })).rejects.toThrow()
    expect(await progressRepo.getProgress('kana:hiragana-a')).toBeDefined()
  })
})
