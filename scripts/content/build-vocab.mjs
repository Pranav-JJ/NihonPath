// Builds public/data/vocab/n{5..1}.json from JMdict (CC BY-SA 4.0, EDRDG),
// attaching example sentences from the Tanaka Corpus (CC BY 2.0 FR, via EDRDG).
// Scope: the ~8k highest-frequency entries. JLPT level is an UNOFFICIAL estimate
// derived from corpus frequency. Run: npm run content:vocab
import path from 'node:path'
import { collect, decodeXml, first, gunzipText, VENDOR, writeJson } from './lib.mjs'

const JLPT_LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1']
// Keep every "common" JMdict entry (news1/ichi1/spec1/gai1). Cumulative rank
// cutoffs map frequency → unofficial level estimate (a widening pyramid).
const LEVEL_CUTOFFS = [
  ['N5', 1000],
  ['N4', 3000],
  ['N3', 6500],
  ['N2', 12000],
  ['N1', Infinity],
]
const MAX_EXAMPLES = 3

// Map common JMdict part-of-speech entity codes to readable labels.
const POS = {
  n: 'noun',
  pn: 'pronoun',
  'adj-i': 'i-adjective',
  'adj-na': 'na-adjective',
  'adj-no': 'no-adjective',
  adv: 'adverb',
  'adv-to': 'adverb',
  vs: 'suru verb',
  'vs-i': 'suru verb',
  vk: 'kuru verb',
  v1: 'ichidan verb',
  vi: 'intransitive verb',
  vt: 'transitive verb',
  exp: 'expression',
  int: 'interjection',
  conj: 'conjunction',
  prt: 'particle',
  'aux-v': 'auxiliary verb',
  ctr: 'counter',
  num: 'numeric',
  suf: 'suffix',
  pref: 'prefix',
}
function mapPos(code) {
  if (code.startsWith('v5')) return 'godan verb'
  return POS[code] ?? code
}

function nfRank(block) {
  let best = 99
  for (const m of block.matchAll(/nf(\d{2})/g)) best = Math.min(best, Number(m[1]))
  return best
}

console.log('Parsing JMdict…')
const xml = gunzipText(path.join(VENDOR, 'jmdict', 'raw', 'JMdict_e.gz'))
const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? []

const candidates = []
for (const block of entries) {
  const pri = block.match(/<(?:ke|re)_pri>([^<]+)<\/(?:ke|re)_pri>/g)?.map((p) => p.replace(/<[^>]+>/g, '')) ?? []
  // Keep only "common" entries (top frequency markers).
  const common = pri.some((p) => ['news1', 'ichi1', 'spec1', 'gai1'].includes(p))
  if (!common) continue

  const seq = first(block, 'ent_seq')
  const kebs = collect(block, 'keb')
  const rebs = collect(block, 'reb')
  const term = (kebs[0] ?? rebs[0])?.trim()
  const reading = (rebs[0] ?? kebs[0])?.trim()
  if (!term || !reading) continue

  const firstSense = block.match(/<sense>[\s\S]*?<\/sense>/)?.[0] ?? ''
  const meanings = collect(firstSense, 'gloss').map(decodeXml).slice(0, 4)
  if (meanings.length === 0) continue
  const partOfSpeech = Array.from(
    new Set(collect(firstSense, 'pos').map((p) => mapPos(p.replace(/[&;]/g, '')))),
  ).slice(0, 4)

  candidates.push({
    seq,
    term,
    reading,
    meanings,
    partOfSpeech,
    rank: nfRank(block),
    hasIchi: pri.includes('ichi1') ? 0 : 1,
  })
}

// Rank by news-frequency band, then ichiman-common flag; keep all common words.
candidates.sort((a, b) => a.rank - b.rank || a.hasIchi - b.hasIchi)
const kept = candidates
console.log(`JMdict: ${entries.length} entries → ${kept.length} common kept`)

// ---- Tanaka Corpus examples, indexed by headword (B-line base tokens) ----
console.log('Parsing Tanaka examples…')
const tanaka = gunzipText(path.join(VENDOR, 'tanaka', 'raw', 'examples.utf.gz'))
const lines = tanaka.split(/\r?\n/)
const termSet = new Set(kept.map((k) => k.term))
const examplesByTerm = new Map() // term → [{jp,en,sourceId}]

for (let i = 0; i < lines.length - 1; i++) {
  if (!lines[i].startsWith('A: ')) continue
  const bLine = lines[i + 1]
  if (!bLine?.startsWith('B: ')) continue
  const aMatch = lines[i].match(/^A: (.*?)\t(.*?)(?:#ID=(\S+))?$/)
  if (!aMatch) continue
  const [, jp, en, sourceId] = aMatch
  // B-line tokens: base headword is the text before any ( [ { ~ | marker.
  const heads = bLine
    .slice(3)
    .split(/\s+/)
    .map((tok) => tok.split(/[([{~|]/)[0])
    .filter(Boolean)
  const seen = new Set()
  for (const head of heads) {
    if (!termSet.has(head) || seen.has(head)) continue
    seen.add(head)
    const arr = examplesByTerm.get(head) ?? []
    if (arr.length < MAX_EXAMPLES) {
      arr.push(sourceId ? { jp, en, sourceId } : { jp, en })
      examplesByTerm.set(head, arr)
    }
  }
}

// ---- Assign levels and write shards ----
const byLevel = Object.fromEntries(JLPT_LEVELS.map((l) => [l, []]))
kept.forEach((k, i) => {
  const level = LEVEL_CUTOFFS.find(([, cut]) => i < cut)[0]
  byLevel[level].push({
    id: `vocab-${k.seq}`,
    term: k.term,
    reading: k.reading,
    meanings: k.meanings,
    partOfSpeech: k.partOfSpeech,
    jlpt: level,
    frequency: i + 1,
    examples: examplesByTerm.get(k.term) ?? [],
    sources: [{ source: 'jmdict', sourceId: k.seq, license: 'CC BY-SA 4.0' }],
  })
})

const manifestVocab = {}
const searchIndex = []
for (const level of JLPT_LEVELS) {
  const items = byLevel[level]
  writeJson(`vocab/${level.toLowerCase()}.json`, items)
  manifestVocab[level] = { file: `vocab/${level.toLowerCase()}.json`, count: items.length }
  for (const w of items) {
    searchIndex.push({ id: w.id, term: w.term, reading: w.reading, meanings: w.meanings, level })
  }
  console.log(`vocab ${level}: ${items.length}`)
}
// Slim all-levels index for dictionary search (no examples/sources → much smaller).
writeJson('vocab/index.json', searchIndex)
const withEx = kept.filter((k) => examplesByTerm.has(k.term)).length
console.log(`examples attached to ${withEx}/${kept.length} words; search index: ${searchIndex.length}`)
console.log('MANIFEST vocab:', JSON.stringify(manifestVocab))
