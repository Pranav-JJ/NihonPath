// Generates the hiragana & katakana datasets under public/data/kana/.
// Kana are factual (non-copyrightable) data authored here; katakana is derived
// from hiragana by the +0x60 Unicode shift so romaji is written only once.
//
// Run: npm run content:kana
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = join(HERE, '..', '..', 'public', 'data', 'kana')

/** Monograph + dakuten/handakuten rows. cell = [kana, key(unique), romaji(display), column]. */
const ROWS = [
  { row: 'a', variant: 'base', cells: [['あ', 'a', 'a', 'a'], ['い', 'i', 'i', 'i'], ['う', 'u', 'u', 'u'], ['え', 'e', 'e', 'e'], ['お', 'o', 'o', 'o']] },
  { row: 'ka', variant: 'base', cells: [['か', 'ka', 'ka', 'a'], ['き', 'ki', 'ki', 'i'], ['く', 'ku', 'ku', 'u'], ['け', 'ke', 'ke', 'e'], ['こ', 'ko', 'ko', 'o']] },
  { row: 'sa', variant: 'base', cells: [['さ', 'sa', 'sa', 'a'], ['し', 'si', 'shi', 'i'], ['す', 'su', 'su', 'u'], ['せ', 'se', 'se', 'e'], ['そ', 'so', 'so', 'o']] },
  { row: 'ta', variant: 'base', cells: [['た', 'ta', 'ta', 'a'], ['ち', 'ti', 'chi', 'i'], ['つ', 'tu', 'tsu', 'u'], ['て', 'te', 'te', 'e'], ['と', 'to', 'to', 'o']] },
  { row: 'na', variant: 'base', cells: [['な', 'na', 'na', 'a'], ['に', 'ni', 'ni', 'i'], ['ぬ', 'nu', 'nu', 'u'], ['ね', 'ne', 'ne', 'e'], ['の', 'no', 'no', 'o']] },
  { row: 'ha', variant: 'base', cells: [['は', 'ha', 'ha', 'a'], ['ひ', 'hi', 'hi', 'i'], ['ふ', 'hu', 'fu', 'u'], ['へ', 'he', 'he', 'e'], ['ほ', 'ho', 'ho', 'o']] },
  { row: 'ma', variant: 'base', cells: [['ま', 'ma', 'ma', 'a'], ['み', 'mi', 'mi', 'i'], ['む', 'mu', 'mu', 'u'], ['め', 'me', 'me', 'e'], ['も', 'mo', 'mo', 'o']] },
  { row: 'ya', variant: 'base', cells: [['や', 'ya', 'ya', 'a'], ['ゆ', 'yu', 'yu', 'u'], ['よ', 'yo', 'yo', 'o']] },
  { row: 'ra', variant: 'base', cells: [['ら', 'ra', 'ra', 'a'], ['り', 'ri', 'ri', 'i'], ['る', 'ru', 'ru', 'u'], ['れ', 're', 're', 'e'], ['ろ', 'ro', 'ro', 'o']] },
  { row: 'wa', variant: 'base', cells: [['わ', 'wa', 'wa', 'a'], ['を', 'wo', 'wo', 'o']] },
  { row: 'n', variant: 'base', cells: [['ん', 'n', 'n', '']] },
  { row: 'ga', variant: 'dakuten', cells: [['が', 'ga', 'ga', 'a'], ['ぎ', 'gi', 'gi', 'i'], ['ぐ', 'gu', 'gu', 'u'], ['げ', 'ge', 'ge', 'e'], ['ご', 'go', 'go', 'o']] },
  { row: 'za', variant: 'dakuten', cells: [['ざ', 'za', 'za', 'a'], ['じ', 'zi', 'ji', 'i'], ['ず', 'zu', 'zu', 'u'], ['ぜ', 'ze', 'ze', 'e'], ['ぞ', 'zo', 'zo', 'o']] },
  { row: 'da', variant: 'dakuten', cells: [['だ', 'da', 'da', 'a'], ['ぢ', 'di', 'ji', 'i'], ['づ', 'du', 'zu', 'u'], ['で', 'de', 'de', 'e'], ['ど', 'do', 'do', 'o']] },
  { row: 'ba', variant: 'dakuten', cells: [['ば', 'ba', 'ba', 'a'], ['び', 'bi', 'bi', 'i'], ['ぶ', 'bu', 'bu', 'u'], ['べ', 'be', 'be', 'e'], ['ぼ', 'bo', 'bo', 'o']] },
  { row: 'pa', variant: 'handakuten', cells: [['ぱ', 'pa', 'pa', 'a'], ['ぴ', 'pi', 'pi', 'i'], ['ぷ', 'pu', 'pu', 'u'], ['ぺ', 'pe', 'pe', 'e'], ['ぽ', 'po', 'po', 'o']] },
]

/** Yōon (contracted) sounds: base i-kana + small ya/yu/yo. */
const YOON_CONSONANTS = [
  { base: 'き', keyPrefix: 'ky', displayPrefix: 'ky' },
  { base: 'し', keyPrefix: 'sy', displayPrefix: 'sh' },
  { base: 'ち', keyPrefix: 'ty', displayPrefix: 'ch' },
  { base: 'に', keyPrefix: 'ny', displayPrefix: 'ny' },
  { base: 'ひ', keyPrefix: 'hy', displayPrefix: 'hy' },
  { base: 'み', keyPrefix: 'my', displayPrefix: 'my' },
  { base: 'り', keyPrefix: 'ry', displayPrefix: 'ry' },
  { base: 'ぎ', keyPrefix: 'gy', displayPrefix: 'gy' },
  { base: 'じ', keyPrefix: 'zy', displayPrefix: 'j' },
  { base: 'び', keyPrefix: 'by', displayPrefix: 'by' },
  { base: 'ぴ', keyPrefix: 'py', displayPrefix: 'py' },
]
const YOON_SMALL = [
  ['ゃ', 'a'],
  ['ゅ', 'u'],
  ['ょ', 'o'],
]

const toKatakana = (s) =>
  [...s].map((ch) => String.fromCodePoint(ch.codePointAt(0) + 0x60)).join('')

function buildHiragana() {
  const entries = []
  for (const { row, variant, cells } of ROWS) {
    for (const [kana, key, romaji, column] of cells) {
      const e = { id: `hiragana-${key}`, kana, romaji, type: 'hiragana', row, variant }
      if (column) e.column = column
      entries.push(e)
    }
  }
  for (const { base, keyPrefix, displayPrefix } of YOON_CONSONANTS) {
    for (const [small, vowel] of YOON_SMALL) {
      entries.push({
        id: `hiragana-${keyPrefix}${vowel}`,
        kana: base + small,
        romaji: displayPrefix + vowel,
        type: 'hiragana',
        row: keyPrefix,
        column: vowel,
        variant: 'yoon',
      })
    }
  }
  return entries
}

function deriveKatakana(hiragana) {
  return hiragana.map((h) => ({
    ...h,
    id: h.id.replace(/^hiragana-/, 'katakana-'),
    kana: toKatakana(h.kana),
    type: 'katakana',
  }))
}

mkdirSync(OUT_DIR, { recursive: true })
const hiragana = buildHiragana()
const katakana = deriveKatakana(hiragana)
writeFileSync(join(OUT_DIR, 'hiragana.json'), JSON.stringify(hiragana, null, 2) + '\n')
writeFileSync(join(OUT_DIR, 'katakana.json'), JSON.stringify(katakana, null, 2) + '\n')
console.log(`Wrote ${hiragana.length} hiragana and ${katakana.length} katakana entries.`)
