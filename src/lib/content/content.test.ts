import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'
import { describe, expect, it } from 'vitest'
import {
  everydayLessonSchema,
  grammarPointSchema,
  kanaSchema,
  kanjiSchema,
  listeningLessonSchema,
  readingPassageSchema,
  vocabIndexEntrySchema,
  vocabWordSchema,
} from '@/schemas'
import { manifestSchema, type ShardRef } from './manifest'

// Validates the actual shipped content in public/data against the schemas so a
// malformed or miscounted shard fails CI, never the user's browser.
const DATA_DIR = join(process.cwd(), 'public', 'data')
const readJson = (file: string): unknown =>
  JSON.parse(readFileSync(join(DATA_DIR, file), 'utf8'))

const manifest = manifestSchema.parse(readJson('manifest.json'))

function expectShard<S extends z.ZodTypeAny>(ref: ShardRef, itemSchema: S) {
  const items = z.array(itemSchema).parse(readJson(ref.file))
  expect(items.length).toBe(ref.count)
  const ids = new Set(items.map((i) => (i as { id: string }).id))
  expect(ids.size).toBe(items.length) // ids are unique
}

describe('shipped content validates against schemas', () => {
  it('kana shards', () => {
    expectShard(manifest.kana.hiragana, kanaSchema)
    expectShard(manifest.kana.katakana, kanaSchema)
  })

  it('kanji shards', () => {
    for (const ref of Object.values(manifest.kanji ?? {})) expectShard(ref, kanjiSchema)
  })

  it('vocab shards', () => {
    for (const ref of Object.values(manifest.vocab ?? {})) expectShard(ref, vocabWordSchema)
  })

  it('grammar shards', () => {
    for (const ref of Object.values(manifest.grammar ?? {})) expectShard(ref, grammarPointSchema)
  })

  it('reading & listening shards', () => {
    if (manifest.reading) expectShard(manifest.reading, readingPassageSchema)
    if (manifest.listening) expectShard(manifest.listening, listeningLessonSchema)
  })

  it('everyday shards', () => {
    if (manifest.everyday) expectShard(manifest.everyday, everydayLessonSchema)
  })

  it('vocab search index', () => {
    if (manifest.vocabIndex) expectShard(manifest.vocabIndex, vocabIndexEntrySchema)
  })
})
