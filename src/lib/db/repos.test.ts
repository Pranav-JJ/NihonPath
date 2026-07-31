import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { clearAllUserData, progressRepo, reviewRepo, statsRepo } from '@/lib/db'
import { reviewService } from '@/lib/srs'

// Integration test for the exact DB + FSRS path the kana drill uses at runtime.
beforeEach(async () => {
  await clearAllUserData()
})

describe('review-service ↔ repositories', () => {
  it('ensureCard persists a due card; gradeCard reschedules and records progress + stats', async () => {
    const card = await reviewService.ensureCard('kana', 'hiragana-a')
    expect(card.reps).toBe(0)
    expect(await reviewRepo.getCard('kana:hiragana-a')).toBeDefined()
    expect(await reviewRepo.countDue()).toBe(1)

    const next = await reviewService.gradeCard(card, 'good', 20)
    expect(next.reps).toBe(1)
    expect(next.due).toBeGreaterThan(Date.now())
    // "good" pushed the card into the future, so nothing is due now.
    expect(await reviewRepo.countDue()).toBe(0)

    const progress = await progressRepo.getProgress('kana:hiragana-a')
    expect(progress?.correct).toBe(1)
    expect(progress?.status).not.toBe('new')

    const today = await statsRepo.getDay()
    expect(today?.reviews).toBe(1)
    expect(today?.correct).toBe(1)
  })

  it('recordAttempt promotes an item to "known" after three correct answers', async () => {
    await progressRepo.recordAttempt('kana', 'hiragana-i', true)
    await progressRepo.recordAttempt('kana', 'hiragana-i', true)
    const third = await progressRepo.recordAttempt('kana', 'hiragana-i', true)
    expect(third.status).toBe('known')
    expect(third.correct).toBe(3)
  })

  it('countDueByType buckets due cards by study type', async () => {
    await reviewService.ensureCard('kana', 'hiragana-a')
    await reviewService.ensureCard('vocab', 'v1')
    const counts = await reviewService.countDueByType()
    expect(counts.kana).toBe(1)
    expect(counts.vocab).toBe(1)
    expect(counts.kanji).toBe(0)
  })
})
