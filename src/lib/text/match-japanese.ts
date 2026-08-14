import { toHiragana } from 'wanakana'

/**
 * Lenient Japanese matching for speech practice. We know the target, so instead
 * of open transcription we compare the ASR output against the target's known
 * forms (surface term, kana reading, romaji) after normalising to hiragana.
 *
 * This is transcription-matching ("did they say the right thing?"), not
 * phoneme-level pronunciation scoring.
 */

/** Fold to a comparable form: katakana/romaji → hiragana; drop spaces & punctuation. */
export function normalizeJa(input: string): string {
  // Strip whitespace, punctuation, and KANJIDIC okurigana/prefix markers ('.', '-')
  // BEFORE converting — otherwise wanakana turns '-' into the long-vowel mark 'ー'.
  const cleaned = input.replace(/[\s　、。，．・！？!?.,「」『』（）()＝=~〜…\-－−]/g, '')
  return toHiragana(cleaned, { passRomaji: false }).toLowerCase()
}

function levenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m
  let prev = Array.from({ length: n + 1 }, (_, i) => i)
  let curr = new Array<number>(n + 1)
  for (let i = 1; i <= m; i++) {
    curr[0] = i
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(prev[j]! + 1, curr[j - 1]! + 1, prev[j - 1]! + cost)
    }
    ;[prev, curr] = [curr, prev]
  }
  return prev[n]!
}

/** Similarity in [0,1]; 1 = identical after normalisation. */
export function similarity(a: string, b: string): number {
  if (!a && !b) return 1
  const max = Math.max(a.length, b.length)
  return max === 0 ? 1 : 1 - levenshtein(a, b) / max
}

export interface MatchOptions {
  /** 'word' allows filler/containment; 'sentence' compares whole utterances. */
  mode?: 'word' | 'sentence'
  /** Pass threshold in [0,1]; defaults lenient per mode. */
  threshold?: number
}

export interface MatchResult {
  match: boolean
  score: number
  heard: string
  /** The target form that scored best. */
  best: string
}

/**
 * Compare recognised speech against acceptable target forms.
 * `targets` are the item's known forms, e.g. ['水', 'みず', 'mizu'] or a sentence
 * plus its kana reading.
 */
export function matchJapanese(
  heard: string,
  targets: string[],
  options: MatchOptions = {},
): MatchResult {
  const mode = options.mode ?? 'sentence'
  const threshold = options.threshold ?? (mode === 'word' ? 0.5 : 0.6)
  const h = normalizeJa(heard)

  let best = 0
  let bestTarget = targets[0] ?? ''
  for (const target of targets) {
    const n = normalizeJa(target)
    if (!n) continue
    let score = similarity(h, n)
    // In word mode, a short target embedded in a longer utterance (filler) counts.
    if (mode === 'word' && h && (h.includes(n) || n.includes(h))) {
      score = Math.max(score, 0.85)
    }
    if (score > best) {
      best = score
      bestTarget = target
    }
  }

  return { match: best >= threshold, score: best, heard, best: bestTarget }
}
