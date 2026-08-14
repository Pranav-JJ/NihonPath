import { describe, expect, it } from 'vitest'
import { matchJapanese, normalizeJa, similarity } from './match-japanese'

describe('normalizeJa', () => {
  it('folds katakana and romaji to hiragana and strips punctuation/space', () => {
    expect(normalizeJa('ミズ')).toBe('みず')
    expect(normalizeJa('mizu')).toBe('みず')
    expect(normalizeJa('今日は、いい 天気ですね。')).toBe('今日はいい天気ですね')
  })
  it('strips KANJIDIC okurigana/prefix markers (. and -)', () => {
    expect(normalizeJa('み.る')).toBe('みる')
    expect(normalizeJa('おお-')).toBe('おお')
  })
  it('matches a spoken kun-reading against a KANJIDIC form', () => {
    // 見: ケン (on) / み.る (kun) — saying "みる" should match.
    expect(matchJapanese('みる', ['見', 'ケン', 'み.る'], { mode: 'word' }).match).toBe(true)
  })
})

describe('similarity', () => {
  it('is 1 for identical and lower for edits', () => {
    expect(similarity('みず', 'みず')).toBe(1)
    expect(similarity('みず', 'みす')).toBeCloseTo(0.5)
  })
})

describe('matchJapanese — word mode', () => {
  const targets = ['水', 'みず', 'mizu']

  it('accepts the kana reading', () => {
    expect(matchJapanese('みず', targets, { mode: 'word' }).match).toBe(true)
  })
  it('accepts katakana / romaji variants', () => {
    expect(matchJapanese('ミズ', targets, { mode: 'word' }).match).toBe(true)
    expect(matchJapanese('mizu', targets, { mode: 'word' }).match).toBe(true)
  })
  it('accepts the target embedded in filler (containment)', () => {
    expect(matchJapanese('えっと、水です', targets, { mode: 'word' }).match).toBe(true)
  })
  it('rejects a clearly different word', () => {
    expect(matchJapanese('ねこ', targets, { mode: 'word' }).match).toBe(false)
  })
})

describe('matchJapanese — sentence mode', () => {
  const targets = ['今日はいい天気ですね', 'きょうはいいてんきですね']

  it('accepts an exact reading', () => {
    expect(matchJapanese('きょうはいいてんきですね', targets).match).toBe(true)
  })
  it('is lenient to small ASR differences', () => {
    const r = matchJapanese('今日はいい天気ですねぇ', targets)
    expect(r.match).toBe(true)
    expect(r.score).toBeGreaterThan(0.6)
  })
  it('rejects an unrelated sentence', () => {
    expect(matchJapanese('猫が好きです', targets).match).toBe(false)
  })
})
