import { z } from 'zod'

/**
 * The content manifest describes which static JSON shards exist under
 * `public/data/`. It's the index the loader consults before fetching a shard,
 * so features never hardcode file paths and can show counts without loading.
 */

export const shardRefSchema = z.object({
  file: z.string(), // path relative to public/data, e.g. "kana/hiragana.json"
  count: z.number().int().nonnegative(),
})
export type ShardRef = z.infer<typeof shardRefSchema>

/** JLPT-partitioned collection (kanji / vocab / grammar): any level may be absent. */
export const levelShardsSchema = z
  .object({
    N5: shardRefSchema,
    N4: shardRefSchema,
    N3: shardRefSchema,
    N2: shardRefSchema,
    N1: shardRefSchema,
  })
  .partial()
export type LevelShards = z.infer<typeof levelShardsSchema>

export const manifestSchema = z.object({
  version: z.number().int(),
  generatedAt: z.string(),
  kana: z.object({
    hiragana: shardRefSchema,
    katakana: shardRefSchema,
  }),
  kanji: levelShardsSchema.optional(),
  vocab: levelShardsSchema.optional(),
  /** Slim, all-levels index that powers dictionary search (much smaller than the shards). */
  vocabIndex: shardRefSchema.optional(),
  grammar: levelShardsSchema.optional(),
  reading: shardRefSchema.optional(),
  listening: shardRefSchema.optional(),
  everyday: shardRefSchema.optional(),
})
export type ContentManifest = z.infer<typeof manifestSchema>
