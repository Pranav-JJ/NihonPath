import type { ReactNode } from 'react'
import {
  JLPT_LEVELS,
  type GrammarPoint,
  type Kana,
  type Kanji,
  type ReviewCard,
  type StudyItemType,
  type VocabWord,
} from '@/schemas'
import { loadGrammar, loadKana, loadKanji, loadVocab } from '@/lib/content'
import { SpeakButton } from '@/components/japanese/SpeakButton'

/** A due card resolved to renderable front/back content. */
export interface ReviewEntry {
  card: ReviewCard
  front: ReactNode
  back: ReactNode
}

/** Load every item of a type (all syllabaries / all JLPT levels) indexed by id. */
async function itemsForType(type: StudyItemType): Promise<Map<string, unknown>> {
  const map = new Map<string, unknown>()
  if (type === 'kana') {
    for (const t of ['hiragana', 'katakana'] as const) {
      for (const k of await loadKana(t)) map.set(k.id, k)
    }
    return map
  }
  const loader = type === 'kanji' ? loadKanji : type === 'vocab' ? loadVocab : loadGrammar
  for (const level of JLPT_LEVELS) {
    for (const item of await loader(level)) map.set((item as { id: string }).id, item)
  }
  return map
}

function render(type: StudyItemType, item: unknown): { front: ReactNode; back: ReactNode } {
  switch (type) {
    case 'kana': {
      const k = item as Kana
      return {
        front: (
          <div className="flex flex-col items-center gap-3">
            <span className="font-jp text-7xl leading-none">{k.kana}</span>
            <SpeakButton text={k.kana} size="icon" variant="outline" />
          </div>
        ),
        back: <p className="text-2xl font-semibold">{k.romaji}</p>,
      }
    }
    case 'kanji': {
      const k = item as Kanji
      return {
        front: (
          <div className="flex flex-col items-center gap-3">
            <span className="font-jp text-7xl leading-none">{k.literal}</span>
            <SpeakButton text={k.literal} size="icon" variant="outline" />
          </div>
        ),
        back: (
          <div className="flex flex-col items-center gap-1">
            <p className="text-lg font-medium">{k.meanings.join(', ')}</p>
            <p className="font-jp text-sm text-muted-foreground">
              {[...k.onyomi, ...k.kunyomi].join('、')}
            </p>
          </div>
        ),
      }
    }
    case 'vocab': {
      const w = item as VocabWord
      return {
        front: (
          <div className="flex flex-col items-center gap-3">
            <span className="font-jp text-5xl leading-none">{w.term}</span>
            <SpeakButton text={w.term} size="icon" variant="outline" />
          </div>
        ),
        back: (
          <div className="flex flex-col items-center gap-1">
            <p className="font-jp text-lg text-muted-foreground">{w.reading}</p>
            <p className="text-lg font-medium">{w.meanings.join('; ')}</p>
          </div>
        ),
      }
    }
    case 'grammar': {
      const g = item as GrammarPoint
      return {
        front: <span className="font-jp text-3xl font-semibold">{g.title}</span>,
        back: (
          <div className="flex flex-col items-center gap-1">
            <p className="text-lg font-medium">{g.meaning}</p>
            {g.examples[0] && (
              <p className="font-jp text-sm text-muted-foreground">{g.examples[0].jp}</p>
            )}
          </div>
        ),
      }
    }
  }
}

/**
 * Resolve due cards to renderable entries. Cards whose content can't be found
 * (e.g. removed from a shard) are skipped so the queue stays consistent.
 */
export async function loadReviewEntries(cards: ReviewCard[]): Promise<ReviewEntry[]> {
  const types = Array.from(new Set(cards.map((c) => c.type)))
  const maps = new Map<StudyItemType, Map<string, unknown>>()
  await Promise.all(types.map(async (t) => maps.set(t, await itemsForType(t))))

  const entries: ReviewEntry[] = []
  for (const card of cards) {
    const item = maps.get(card.type)?.get(card.id)
    if (!item) continue
    const { front, back } = render(card.type, item)
    entries.push({ card, front, back })
  }
  return entries
}
