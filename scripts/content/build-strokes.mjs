// Builds stroke-order path data from KanjiVG (CC BY-SA 3.0, © Ulrich Apel /
// the KanjiVG project) into public/data/strokes/*.json, keyed by character.
// Each value is an array of SVG path `d` strings in stroke order (109x109 canvas).
//
// Run: npm run content:strokes -- <hiragana|katakana|kanji|kana|all>
import fs from 'node:fs'
import path from 'node:path'
import { DATA_DIR, gunzipText, VENDOR, writeJson } from './lib.mjs'

const scope = process.argv[2] ?? 'kana'
const LEVELS = ['n5', 'n4', 'n3', 'n2', 'n1']

const inRange = (cp, lo, hi) => cp >= lo && cp <= hi
const isHiragana = (cp) => inRange(cp, 0x3041, 0x3096)
const isKatakana = (cp) => inRange(cp, 0x30a1, 0x30fa)
const isKanji = (cp) => inRange(cp, 0x4e00, 0x9fff)

const xml = gunzipText(path.join(VENDOR, 'kanjivg', 'raw', 'kanjivg.xml.gz'))

// Extract { char -> [path d, …] } for every base (non-variant) KanjiVG entry.
const strokesByChar = new Map()
const re = /<kanji id="(kvg:kanji_[0-9a-f]+)">([\s\S]*?)<\/kanji>/g
let m
while ((m = re.exec(xml))) {
  const [, id, body] = m
  if (!/^kvg:kanji_[0-9a-f]+$/.test(id)) continue // skip variants (e.g. -Kaisho)
  const cp = parseInt(id.slice('kvg:kanji_'.length), 16)
  const paths = [...body.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((p) => p[1])
  if (paths.length) strokesByChar.set(cp, paths)
}

function pick(predicate) {
  const out = {}
  for (const [cp, paths] of strokesByChar) {
    if (predicate(cp)) out[String.fromCodePoint(cp)] = paths
  }
  return out
}

function writeKana(kind) {
  const map = pick(kind === 'hiragana' ? isHiragana : isKatakana)
  writeJson(`strokes/${kind}.json`, map)
  console.log(`strokes ${kind}: ${Object.keys(map).length} characters`)
}

function writeKanji() {
  // Bucket kanji strokes by the level from our generated kanji shards.
  const all = pick(isKanji)
  const literalLevel = new Map()
  for (const l of LEVELS) {
    const file = path.join(DATA_DIR, 'kanji', `${l}.json`)
    if (!fs.existsSync(file)) continue
    for (const k of JSON.parse(fs.readFileSync(file, 'utf8'))) literalLevel.set(k.literal, l)
  }
  const byLevel = Object.fromEntries(LEVELS.map((l) => [l, {}]))
  for (const [literal, paths] of Object.entries(all)) {
    const l = literalLevel.get(literal)
    if (l) byLevel[l][literal] = paths
  }
  for (const l of LEVELS) {
    writeJson(`strokes/kanji-${l}.json`, byLevel[l])
    console.log(`strokes kanji-${l}: ${Object.keys(byLevel[l]).length} characters`)
  }
}

if (scope === 'hiragana' || scope === 'kana' || scope === 'all') writeKana('hiragana')
if (scope === 'katakana' || scope === 'kana' || scope === 'all') writeKana('katakana')
if (scope === 'kanji' || scope === 'all') writeKanji()
