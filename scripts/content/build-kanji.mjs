// Builds public/data/kanji/n{5..1}.json from KANJIDIC2 (CC BY-SA 4.0, EDRDG).
// Scope: the ~2,136 Jōyō kanji. JLPT level is an UNOFFICIAL estimate from the
// Jōyō grade. Run: npm run content:kanji
import path from 'node:path'
import { first, gunzipText, VENDOR, writeJson } from './lib.mjs'

const JLPT_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1']

// Unofficial estimate: map Jōyō grade → JLPT level. Documented as an estimate in the UI.
const GRADE_TO_LEVEL = { 1: 'N5', 2: 'N4', 3: 'N3', 4: 'N2', 5: 'N2', 6: 'N1', 8: 'N1' }

const xml = gunzipText(path.join(VENDOR, 'kanjidic2', 'raw', 'kanjidic2.xml.gz'))
const blocks = xml.match(/<character>[\s\S]*?<\/character>/g) ?? []

const byLevel = Object.fromEntries(JLPT_LEVELS.map((l) => [l, []]))

for (const block of blocks) {
  const literal = first(block, 'literal')
  const grade = Number(first(block, 'grade'))
  const level = GRADE_TO_LEVEL[grade]
  if (!literal || !level) continue // non-Jōyō (or no grade) → skip

  // English meanings are <meaning> with no m_lang attribute.
  const meanings = (block.match(/<meaning>([^<]+)<\/meaning>/g) ?? [])
    .map((m) => m.replace(/<\/?meaning>/g, ''))
    .slice(0, 5)
  if (meanings.length === 0) continue

  const on = (block.match(/<reading r_type="ja_on">([^<]*)<\/reading>/g) ?? [])
    .map((r) => r.replace(/<[^>]+>/g, ''))
    .slice(0, 6)
  const kun = (block.match(/<reading r_type="ja_kun">([^<]*)<\/reading>/g) ?? [])
    .map((r) => r.replace(/<[^>]+>/g, ''))
    .slice(0, 6)

  const strokeCount = Number(first(block, 'stroke_count')) || undefined
  const freq = Number(first(block, 'freq')) || undefined

  byLevel[level].push({
    id: `kanji-${literal}`,
    literal,
    meanings,
    onyomi: on,
    kunyomi: kun,
    ...(strokeCount ? { strokeCount } : {}),
    grade,
    jlpt: level,
    ...(freq ? { frequency: freq } : {}),
    sources: [{ source: 'kanjidic2', sourceId: literal, license: 'CC BY-SA 4.0' }],
  })
}

const manifestKanji = {}
for (const level of JLPT_LEVELS) {
  const items = byLevel[level].sort((a, b) => (a.frequency ?? 9999) - (b.frequency ?? 9999))
  writeJson(`kanji/${level.toLowerCase()}.json`, items)
  manifestKanji[level] = { file: `kanji/${level.toLowerCase()}.json`, count: items.length }
  console.log(`kanji ${level}: ${items.length}`)
}
console.log('MANIFEST kanji:', JSON.stringify(manifestKanji))
