import { z } from 'zod'
import {
  everydayLessonSchema,
  grammarPointSchema,
  kanaSchema,
  kanjiSchema,
  handwritingMapSchema,
  listeningLessonSchema,
  readingPassageSchema,
  strokeMapSchema,
  vocabIndexEntrySchema,
  vocabWordSchema,
  type EverydayLesson,
  type GrammarPoint,
  type HandwritingMap,
  type JlptLevel,
  type Kana,
  type KanaType,
  type Kanji,
  type ListeningLesson,
  type ReadingPassage,
  type StrokeMap,
  type VocabIndexEntry,
  type VocabWord,
} from '@/schemas'
import { manifestSchema, type ContentManifest } from './manifest'

/**
 * Loads static content shards from `public/data/`, validating each against its
 * zod schema at the load boundary. Results are cached in-memory (and the browser
 * HTTP/service-worker cache handles the network layer for offline use).
 *
 * All paths are resolved against Vite's BASE_URL so they work under the
 * GitHub Pages project-site sub-path (`/NihonPath/`).
 */

export class ContentLoadError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options)
    this.name = 'ContentLoadError'
  }
}

function dataUrl(file: string): string {
  const base = import.meta.env.BASE_URL // e.g. "/NihonPath/"
  return `${base}data/${file}`
}

// Dedupe concurrent + repeat loads by caching the validation Promise per URL.
const shardCache = new Map<string, Promise<unknown>>()

async function fetchAndValidate<S extends z.ZodTypeAny>(
  file: string,
  schema: S,
): Promise<z.output<S>> {
  const url = dataUrl(file)
  const existing = shardCache.get(url)
  if (existing) return existing as Promise<z.output<S>>

  const promise = (async () => {
    let json: unknown
    try {
      const res = await fetch(url)
      if (!res.ok) throw new ContentLoadError(`HTTP ${res.status} for ${url}`)
      json = await res.json()
    } catch (err) {
      throw new ContentLoadError(`Failed to fetch ${url}`, { cause: err })
    }
    const parsed = schema.safeParse(json)
    if (!parsed.success) {
      throw new ContentLoadError(`Content at ${url} failed validation`, { cause: parsed.error })
    }
    return parsed.data
  })()

  shardCache.set(url, promise)
  // Evict on failure so a transient error can be retried.
  promise.catch(() => shardCache.delete(url))
  return promise
}

function loadShard<S extends z.ZodTypeAny>(file: string, itemSchema: S): Promise<z.output<S>[]> {
  return fetchAndValidate(file, z.array(itemSchema))
}

/** Clears the in-memory shard cache (used after an import in M13). */
export function clearContentCache(): void {
  shardCache.clear()
}

/* ------------------------------------------------------------- manifest */

let manifestPromise: Promise<ContentManifest> | null = null

export function loadManifest(): Promise<ContentManifest> {
  if (!manifestPromise) {
    manifestPromise = fetchAndValidate('manifest.json', manifestSchema)
    manifestPromise.catch(() => {
      manifestPromise = null
    })
  }
  return manifestPromise
}

/* ---------------------------------------------------------- typed loaders */

export async function loadKana(type: KanaType): Promise<Kana[]> {
  const manifest = await loadManifest()
  return loadShard(manifest.kana[type].file, kanaSchema)
}

export async function loadKanji(level: JlptLevel): Promise<Kanji[]> {
  const manifest = await loadManifest()
  const ref = manifest.kanji?.[level]
  return ref ? loadShard(ref.file, kanjiSchema) : []
}

export async function loadVocab(level: JlptLevel): Promise<VocabWord[]> {
  const manifest = await loadManifest()
  const ref = manifest.vocab?.[level]
  return ref ? loadShard(ref.file, vocabWordSchema) : []
}

/** Slim all-levels index for dictionary search (falls back to [] if absent). */
export async function loadVocabIndex(): Promise<VocabIndexEntry[]> {
  const manifest = await loadManifest()
  return manifest.vocabIndex ? loadShard(manifest.vocabIndex.file, vocabIndexEntrySchema) : []
}

export async function loadGrammar(level: JlptLevel): Promise<GrammarPoint[]> {
  const manifest = await loadManifest()
  const ref = manifest.grammar?.[level]
  return ref ? loadShard(ref.file, grammarPointSchema) : []
}

export async function loadReading(): Promise<ReadingPassage[]> {
  const manifest = await loadManifest()
  return manifest.reading ? loadShard(manifest.reading.file, readingPassageSchema) : []
}

export async function loadListening(): Promise<ListeningLesson[]> {
  const manifest = await loadManifest()
  return manifest.listening ? loadShard(manifest.listening.file, listeningLessonSchema) : []
}

export async function loadEveryday(): Promise<EverydayLesson[]> {
  const manifest = await loadManifest()
  return manifest.everyday ? loadShard(manifest.everyday.file, everydayLessonSchema) : []
}

/**
 * Stroke-order data by convention path (strokes/<key>.json), e.g. "hiragana",
 * "katakana", "kanji-n5". Returns {} if the file is absent so callers degrade
 * gracefully when a set hasn't been generated yet.
 */
export async function loadStrokes(key: string): Promise<StrokeMap> {
  try {
    return await fetchAndValidate(`strokes/${key}.json`, strokeMapSchema)
  } catch {
    return {}
  }
}

/** Handwriting (draw-and-check) data by convention path (handwriting/<key>.json). */
export async function loadHandwriting(key: string): Promise<HandwritingMap> {
  try {
    return await fetchAndValidate(`handwriting/${key}.json`, handwritingMapSchema)
  } catch {
    return {}
  }
}
