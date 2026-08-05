// Augments the generated kanji shards with example vocab words that contain
// each kanji, chosen from the most frequent JMdict words. Run AFTER kanji + vocab.
// Run: npm run content:kanji-examples
import fs from 'node:fs'
import path from 'node:path'
import { DATA_DIR } from './lib.mjs'

const LEVELS = ['n5', 'n4', 'n3', 'n2', 'n1']
const MAX_PER_KANJI = 4

const readShard = (rel) => {
  const abs = path.join(DATA_DIR, rel)
  return fs.existsSync(abs) ? JSON.parse(fs.readFileSync(abs, 'utf8')) : []
}

// Load all vocab, most-frequent first (frequency = global rank, lower = commoner).
const vocab = LEVELS.flatMap((l) => readShard(`vocab/${l}.json`)).sort(
  (a, b) => (a.frequency ?? 1e9) - (b.frequency ?? 1e9),
)

// Kanji literals we care about.
const kanjiFiles = LEVELS.map((l) => `kanji/${l}.json`).filter((f) =>
  fs.existsSync(path.join(DATA_DIR, f)),
)
const literals = new Set()
for (const f of kanjiFiles) for (const k of readShard(f)) literals.add(k.literal)

// Map each kanji → up to MAX_PER_KANJI frequent words containing it.
const byKanji = new Map()
const KANJI_RE = /[一-龯]/
for (const w of vocab) {
  const chars = new Set([...w.term].filter((c) => KANJI_RE.test(c) && literals.has(c)))
  for (const c of chars) {
    const arr = byKanji.get(c) ?? []
    if (arr.length < MAX_PER_KANJI && !arr.some((e) => e.term === w.term)) {
      arr.push({ term: w.term, reading: w.reading, meaning: w.meanings[0] ?? '' })
      byKanji.set(c, arr)
    }
  }
}

let augmented = 0
for (const f of kanjiFiles) {
  const items = readShard(f)
  for (const k of items) {
    k.exampleWords = byKanji.get(k.literal) ?? []
    if (k.exampleWords.length) augmented++
  }
  fs.writeFileSync(path.join(DATA_DIR, f), JSON.stringify(items) + '\n')
}
console.log(`kanji example words attached to ${augmented} kanji`)
