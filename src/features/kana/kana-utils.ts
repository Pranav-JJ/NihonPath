import type { Kana, KanaVariant } from '@/schemas'

/** Ordered gojūon rows for chart layout (base syllabary). */
const BASE_ROW_ORDER = ['a', 'ka', 'sa', 'ta', 'na', 'ha', 'ma', 'ya', 'ra', 'wa', 'n']
const VOWEL_ORDER = ['a', 'i', 'u', 'e', 'o']

export interface KanaGroup {
  variant: KanaVariant
  label: string
  /** Rows of cells, aligned to the a/i/u/e/o columns (null = gap). */
  rows: (Kana | null)[][]
}

const VARIANT_LABELS: Record<KanaVariant, string> = {
  base: 'Gojūon 五十音',
  dakuten: 'Dakuten 濁音',
  handakuten: 'Handakuten 半濁音',
  yoon: 'Yōon 拗音',
}

function orderedRowKeys(kana: Kana[], variant: KanaVariant): string[] {
  const keys = Array.from(new Set(kana.filter((k) => k.variant === variant).map((k) => k.row)))
  if (variant === 'base') {
    return keys.sort((a, b) => BASE_ROW_ORDER.indexOf(a) - BASE_ROW_ORDER.indexOf(b))
  }
  return keys.sort()
}

/**
 * Group a syllabary into variant sections, each laid out as vowel-aligned rows
 * so the chart renders like a traditional kana table (with gaps for や/わ rows).
 */
export function groupKanaForChart(kana: Kana[]): KanaGroup[] {
  const variants: KanaVariant[] = ['base', 'dakuten', 'handakuten', 'yoon']
  const groups: KanaGroup[] = []

  for (const variant of variants) {
    const rowKeys = orderedRowKeys(kana, variant)
    if (rowKeys.length === 0) continue

    const rows = rowKeys.map((rowKey) => {
      const inRow = kana.filter((k) => k.variant === variant && k.row === rowKey)
      // Align to a/i/u/e/o columns; yōon aligns to a/u/o but we keep 5 slots for a tidy grid.
      const columns = variant === 'yoon' ? ['a', 'u', 'o'] : VOWEL_ORDER
      return columns.map((col) => inRow.find((k) => k.column === col) ?? null)
    })

    groups.push({ variant, label: VARIANT_LABELS[variant], rows })
  }

  return groups
}

/** Pick `count` unique romaji options including the correct one, shuffled. */
export function buildRomajiChoices(all: Kana[], correct: Kana, count = 4): string[] {
  const pool = Array.from(new Set(all.map((k) => k.romaji))).filter((r) => r !== correct.romaji)
  const distractors: string[] = []
  while (distractors.length < count - 1 && pool.length > 0) {
    const i = Math.floor(Math.random() * pool.length)
    distractors.push(pool.splice(i, 1)[0]!)
  }
  return shuffle([correct.romaji, ...distractors])
}

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle<T>(input: readonly T[]): T[] {
  const arr = [...input]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j]!, arr[i]!]
  }
  return arr
}
