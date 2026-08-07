import { z } from 'zod'
import { jlptLevelSchema } from './common'

/**
 * Content models. Every learning asset the app ships (kana → JLPT) has an
 * explicit schema here; the content pipeline (M6) validates shards against these
 * at load time, and features consume the inferred output types.
 *
 * Provenance/licensing note: any field sourced from third-party open data carries
 * a `source` + `license` so the Attribution page and CC BY-SA obligations stay
 * traceable. JLPT levels are UNOFFICIAL estimates.
 */

/* ------------------------------------------------------------------ shared */

/** A ruby segment: base text with an optional reading rendered above it. */
export const furiganaSegmentSchema = z.object({
  text: z.string(),
  reading: z.string().optional(),
})
export type FuriganaSegment = z.infer<typeof furiganaSegmentSchema>

/** Multiple-choice comprehension question, shared by reading & listening. */
export const comprehensionQuestionSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  choices: z.array(z.string()).min(2),
  answerIndex: z.number().int().nonnegative(),
  explanation: z.string().optional(),
})
export type ComprehensionQuestion = z.infer<typeof comprehensionQuestionSchema>

/** Attribution stamp for third-party-derived items. */
export const sourceRefSchema = z.object({
  source: z.string(), // e.g. 'jmdict', 'kanjidic2', 'tatoeba', 'authored'
  sourceId: z.string().optional(),
  license: z.string(), // e.g. 'CC BY-SA 4.0', 'CC BY 2.0 FR', 'MIT (authored)'
})
export type SourceRef = z.infer<typeof sourceRefSchema>

/* -------------------------------------------------------------------- kana */

export const kanaTypeSchema = z.enum(['hiragana', 'katakana'])
export type KanaType = z.infer<typeof kanaTypeSchema>

export const kanaVariantSchema = z.enum(['base', 'dakuten', 'handakuten', 'yoon'])
export type KanaVariant = z.infer<typeof kanaVariantSchema>

/**
 * Stroke-order data (from KanjiVG): character → ordered list of SVG path `d`
 * strings drawn on a 109×109 canvas.
 */
export const strokeMapSchema = z.record(z.string(), z.array(z.string()))
export type StrokeMap = z.infer<typeof strokeMapSchema>

/**
 * hanzi-writer handwriting data (derived from KanjiVG): character →
 * { strokes: SVG paths, medians: [x,y] points per stroke } in hanzi-writer's
 * coordinate space. Powers draw-and-check practice.
 */
export const handwritingCharSchema = z.object({
  strokes: z.array(z.string()),
  medians: z.array(z.array(z.tuple([z.number(), z.number()]))),
})
export type HandwritingChar = z.infer<typeof handwritingCharSchema>

export const handwritingMapSchema = z.record(z.string(), handwritingCharSchema)
export type HandwritingMap = z.infer<typeof handwritingMapSchema>

export const kanaSchema = z.object({
  id: z.string(), // e.g. 'hiragana-a'
  kana: z.string(), // 'あ'
  romaji: z.string(), // 'a'
  type: kanaTypeSchema,
  row: z.string(), // gojūon row group: 'a','ka','sa',... or 'n'
  column: z.string().optional(), // vowel column: 'a','i','u','e','o'
  variant: kanaVariantSchema.default('base'),
})
export type Kana = z.infer<typeof kanaSchema>

/* ------------------------------------------------------------------- kanji */

/** A common vocab word that uses a kanji, shown on the kanji detail. */
export const kanjiExampleWordSchema = z.object({
  term: z.string(),
  reading: z.string(),
  meaning: z.string(),
})
export type KanjiExampleWord = z.infer<typeof kanjiExampleWordSchema>

export const kanjiSchema = z.object({
  id: z.string(), // usually the literal
  literal: z.string(), // '水'
  meanings: z.array(z.string()).min(1),
  onyomi: z.array(z.string()).default([]),
  kunyomi: z.array(z.string()).default([]),
  strokeCount: z.number().int().positive().optional(),
  grade: z.number().int().optional(), // Jōyō grade
  jlpt: jlptLevelSchema.optional(), // unofficial estimate
  frequency: z.number().int().optional(), // corpus rank, lower = more common
  radicals: z.array(z.string()).default([]),
  exampleWords: z.array(kanjiExampleWordSchema).default([]),
  sources: z.array(sourceRefSchema).default([]),
})
export type Kanji = z.infer<typeof kanjiSchema>

/* ------------------------------------------------------------------- vocab */

/** Lightweight usage example embedded on a vocab word (from the Tanaka Corpus). */
export const usageExampleSchema = z.object({
  jp: z.string(),
  en: z.string(),
  sourceId: z.string().optional(),
})
export type UsageExample = z.infer<typeof usageExampleSchema>

export const vocabWordSchema = z.object({
  id: z.string(),
  term: z.string(), // surface form, may contain kanji: '食べる'
  reading: z.string(), // kana reading: 'たべる'
  romaji: z.string().optional(),
  meanings: z.array(z.string()).min(1),
  partOfSpeech: z.array(z.string()).default([]), // JMdict POS tags (kept as strings)
  jlpt: jlptLevelSchema.optional(), // unofficial estimate
  frequency: z.number().int().optional(),
  examples: z.array(usageExampleSchema).default([]),
  tags: z.array(z.string()).default([]),
  sources: z.array(sourceRefSchema).default([]),
})
export type VocabWord = z.infer<typeof vocabWordSchema>

/** Slim vocab record used only to power the cross-level dictionary search. */
export const vocabIndexEntrySchema = z.object({
  id: z.string(),
  term: z.string(),
  reading: z.string(),
  meanings: z.array(z.string()),
  level: jlptLevelSchema,
})
export type VocabIndexEntry = z.infer<typeof vocabIndexEntrySchema>

/** Example sentence (Tatoeba or authored). License is carried per-item. */
export const sentenceSchema = z.object({
  id: z.string(),
  jp: z.string(),
  reading: z.string().optional(),
  en: z.string(),
  source: sourceRefSchema,
})
export type Sentence = z.infer<typeof sentenceSchema>

/* ----------------------------------------------------------------- grammar */

export const grammarExampleSchema = z.object({
  jp: z.string(),
  reading: z.string().optional(),
  en: z.string(),
})
export type GrammarExample = z.infer<typeof grammarExampleSchema>

export const grammarPointSchema = z.object({
  id: z.string(),
  title: z.string(), // display name, e.g. '～てもいい'
  jlpt: jlptLevelSchema,
  pattern: z.string(), // formation pattern
  meaning: z.string(), // short gloss
  formation: z.string().optional(),
  /** Markdown body; ships as a skeleton and gains richer prose over time. */
  notes: z.string().optional(),
  examples: z.array(grammarExampleSchema).default([]),
  relatedGrammarIds: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
})
export type GrammarPoint = z.infer<typeof grammarPointSchema>

/* ----------------------------------------------------------------- reading */

export const readingPassageSchema = z.object({
  id: z.string(),
  title: z.string(),
  level: jlptLevelSchema,
  segments: z.array(furiganaSegmentSchema), // body as ruby segments
  translation: z.string().optional(),
  glossary: z
    .array(
      z.object({
        term: z.string(),
        reading: z.string().optional(),
        meaning: z.string(),
      }),
    )
    .default([]),
  questions: z.array(comprehensionQuestionSchema).default([]),
  source: sourceRefSchema.optional(),
})
export type ReadingPassage = z.infer<typeof readingPassageSchema>

/* --------------------------------------------------------------- listening */

export const dialogueLineSchema = z.object({
  speaker: z.string().optional(),
  jp: z.string(),
  reading: z.string().optional(),
  en: z.string().optional(),
})
export type DialogueLine = z.infer<typeof dialogueLineSchema>

export const listeningLessonSchema = z.object({
  id: z.string(),
  title: z.string(),
  level: jlptLevelSchema,
  lines: z.array(dialogueLineSchema),
  questions: z.array(comprehensionQuestionSchema).default([]),
  source: sourceRefSchema.optional(),
})
export type ListeningLesson = z.infer<typeof listeningLessonSchema>

/* --------------------------------------------------------- everyday lesson */

/** Discriminated block types that compose an "Everyday Japanese" lesson. */
export const lessonBlockSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('prose'), markdown: z.string() }),
  z.object({ kind: z.literal('note'), text: z.string() }),
  z.object({
    kind: z.literal('dialogue'),
    title: z.string().optional(),
    lines: z.array(dialogueLineSchema),
  }),
  z.object({
    kind: z.literal('vocab'),
    title: z.string().optional(),
    items: z.array(
      z.object({
        jp: z.string(),
        reading: z.string().optional(),
        romaji: z.string().optional(),
        en: z.string(),
      }),
    ),
  }),
])
export type LessonBlock = z.infer<typeof lessonBlockSchema>

export const everydayLessonSchema = z.object({
  id: z.string(),
  title: z.string(),
  jp: z.string().optional(),
  summary: z.string().optional(),
  level: jlptLevelSchema.optional(), // everyday content isn't strictly JLPT-scoped
  order: z.number().int().default(0),
  blocks: z.array(lessonBlockSchema),
})
export type EverydayLesson = z.infer<typeof everydayLessonSchema>
