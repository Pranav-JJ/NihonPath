// Builds hanzi-writer-format handwriting data from KanjiVG so users can practice
// drawing kana/kanji and have their strokes checked. Output: character →
// { strokes: [svg paths], medians: [[x,y]…] per stroke }, in hanzi-writer's
// coordinate space (x∈[0,1024], y∈[-124,900], Y-up).
//
// KanjiVG is 109×109, Y-down. Convert with matrix [s,0,0,-s,0,900], s=1024/109,
// which maps KanjiVG top(y=0)→hw 900 and bottom(y=109)→hw -124.
//
// Run: npm run content:handwriting -- <hiragana|katakana|kanji|kana|all>
import fs from 'node:fs'
import path from 'node:path'
import svgpath from 'svgpath'
import { svgPathProperties } from 'svg-path-properties'
import { DATA_DIR, gunzipText, VENDOR, writeJson } from './lib.mjs'

const scope = process.argv[2] ?? 'kana'
const LEVELS = ['n5', 'n4', 'n3', 'n2', 'n1']

const S = 1024 / 109
const MATRIX = [S, 0, 0, -S, 0, 900]
const transformPoint = (x, y) => [Math.round(S * x), Math.round(900 - S * y)]
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))

const inRange = (cp, lo, hi) => cp >= lo && cp <= hi
const isHiragana = (cp) => inRange(cp, 0x3041, 0x3096)
const isKatakana = (cp) => inRange(cp, 0x30a1, 0x30fa)
const isKanji = (cp) => inRange(cp, 0x4e00, 0x9fff)

// --- parse KanjiVG raw into char → [kvg path d, …] (stroke order) ---
const xml = gunzipText(path.join(VENDOR, 'kanjivg', 'raw', 'kanjivg.xml.gz'))
const kvg = new Map()
const re = /<kanji id="(kvg:kanji_[0-9a-f]+)">([\s\S]*?)<\/kanji>/g
let m
while ((m = re.exec(xml))) {
  const [, id, body] = m
  if (!/^kvg:kanji_[0-9a-f]+$/.test(id)) continue
  const cp = parseInt(id.slice('kvg:kanji_'.length), 16)
  const paths = [...body.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((p) => p[1])
  if (paths.length) kvg.set(cp, paths)
}

/** Convert one KanjiVG character to hanzi-writer { strokes, medians }. */
function toHanziWriter(kvgPaths) {
  const strokes = kvgPaths.map((d) => svgpath(d).matrix(MATRIX).round(1).toString())
  const medians = strokes.map((d) => {
    const props = new svgPathProperties(d)
    const len = props.getTotalLength()
    const n = clamp(Math.round(len / 60) + 1, 2, 30)
    return Array.from({ length: n }, (_, i) => {
      const pt = props.getPointAtLength((len * i) / (n - 1))
      return [Math.round(pt.x), Math.round(pt.y)]
    })
  })
  return { strokes, medians }
}

function pickMap(predicate) {
  const out = {}
  for (const [cp, paths] of kvg) {
    if (predicate(cp)) out[String.fromCodePoint(cp)] = toHanziWriter(paths)
  }
  return out
}

function writeKana(kind) {
  const map = pickMap(kind === 'hiragana' ? isHiragana : isKatakana)
  writeJson(`handwriting/${kind}.json`, map)
  console.log(`handwriting ${kind}: ${Object.keys(map).length} characters`)
}

function writeKanji() {
  const all = pickMap(isKanji)
  const literalLevel = new Map()
  for (const l of LEVELS) {
    const file = path.join(DATA_DIR, 'kanji', `${l}.json`)
    if (!fs.existsSync(file)) continue
    for (const k of JSON.parse(fs.readFileSync(file, 'utf8'))) literalLevel.set(k.literal, l)
  }
  const byLevel = Object.fromEntries(LEVELS.map((l) => [l, {}]))
  for (const [literal, data] of Object.entries(all)) {
    const l = literalLevel.get(literal)
    if (l) byLevel[l][literal] = data
  }
  for (const l of LEVELS) {
    writeJson(`handwriting/kanji-${l}.json`, byLevel[l])
    console.log(`handwriting kanji-${l}: ${Object.keys(byLevel[l]).length} characters`)
  }
}

// Sanity check: transformed coords must sit inside hanzi-writer's bounds.
const sample = transformPoint(0, 0)
if (sample[0] !== 0 || sample[1] !== 900) throw new Error('transform sanity check failed')

if (scope === 'hiragana' || scope === 'kana' || scope === 'all') writeKana('hiragana')
if (scope === 'katakana' || scope === 'kana' || scope === 'all') writeKana('katakana')
if (scope === 'kanji' || scope === 'all') writeKanji()
