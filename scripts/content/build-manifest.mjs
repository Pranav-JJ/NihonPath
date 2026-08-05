// Regenerates public/data/manifest.json from whatever shards actually exist,
// so counts never drift from the files. Run: npm run content:manifest
import fs from 'node:fs'
import path from 'node:path'
import { DATA_DIR } from './lib.mjs'

const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1']

function count(relFile) {
  const abs = path.join(DATA_DIR, relFile)
  if (!fs.existsSync(abs)) return null
  return JSON.parse(fs.readFileSync(abs, 'utf8')).length
}

function ref(relFile) {
  const c = count(relFile)
  return c === null ? null : { file: relFile, count: c }
}

function levelShards(type) {
  const out = {}
  for (const level of LEVELS) {
    const r = ref(`${type}/${level.toLowerCase()}.json`)
    if (r) out[level] = r
  }
  return Object.keys(out).length ? out : undefined
}

const manifest = {
  version: 1,
  generatedAt: new Date().toISOString(),
  kana: {
    hiragana: ref('kana/hiragana.json'),
    katakana: ref('kana/katakana.json'),
  },
  kanji: levelShards('kanji'),
  vocab: levelShards('vocab'),
  vocabIndex: ref('vocab/index.json') ?? undefined,
  grammar: levelShards('grammar'),
  reading: ref('reading/index.json') ?? undefined,
  listening: ref('listening/index.json') ?? undefined,
  everyday: ref('everyday/index.json') ?? undefined,
}

// Drop undefined optional keys for a clean manifest.
for (const k of Object.keys(manifest)) if (manifest[k] === undefined) delete manifest[k]

fs.writeFileSync(path.join(DATA_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
console.log('manifest written:', JSON.stringify({
  kanji: manifest.kanji && Object.fromEntries(Object.entries(manifest.kanji).map(([k, v]) => [k, v.count])),
  vocab: manifest.vocab && Object.fromEntries(Object.entries(manifest.vocab).map(([k, v]) => [k, v.count])),
  grammar: manifest.grammar && Object.fromEntries(Object.entries(manifest.grammar).map(([k, v]) => [k, v.count])),
}))
