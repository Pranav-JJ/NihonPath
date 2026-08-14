import { useEffect, useMemo, useState } from 'react'
import { Printer } from 'lucide-react'
import type { HandwritingMap, Kana, KanaType, StrokeMap } from '@/schemas'
import { loadHandwriting, loadKana, loadStrokes, useContent } from '@/lib/content'
import { progressRepo } from '@/lib/db'
import { useSettingsStore } from '@/stores/settings-store'
import { useProgressStatus } from '@/features/review/use-progress-status'
import { StrokeQuiz, type StrokeQuizItem } from '@/features/strokes'
import { WritePractice, type WriteItem } from '@/features/handwriting'
import { SpeakPractice, type SpeakItem } from '@/features/speak'
import { PracticeSheet } from '@/features/practice'
import { Button } from '@/components/ui/button'
import { KanaChart } from './KanaChart'
import { KanaDetailDialog } from './KanaDetailDialog'
import { KanaDrill } from './KanaDrill'

type View = 'chart' | 'practice' | 'strokes' | 'write' | 'speak'
const VIEWS: { key: View; label: string }[] = [
  { key: 'chart', label: 'Chart' },
  { key: 'practice', label: 'Practice' },
  { key: 'strokes', label: 'Stroke quiz' },
  { key: 'write', label: 'Write' },
  { key: 'speak', label: 'Speak' },
]

const META: Record<KanaType, { title: string; jp: string }> = {
  hiragana: { title: 'Hiragana', jp: 'ひらがな' },
  katakana: { title: 'Katakana', jp: 'カタカナ' },
}

export function KanaPage({ type }: { type: KanaType }) {
  const { data: kana, loading, error } = useContent(() => loadKana(type), [type])
  const [view, setView] = useState<View>('chart')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [selected, setSelected] = useState<Kana | null>(null)
  // hiragana & katakana share the 'kana' type, so filter by id prefix.
  const { statusById, learned, refresh } = useProgressStatus('kana', `${type}-`)

  // Stroke data (loaded only for the stroke quiz).
  const { data: strokes } = useContent(
    () => (view === 'strokes' ? loadStrokes(type) : Promise.resolve<StrokeMap>({})),
    [view, type],
  )
  const strokeItems = useMemo<StrokeQuizItem[]>(
    () =>
      (kana ?? [])
        .filter((k) => strokes?.[k.kana]?.length)
        .map((k) => ({ id: k.id, char: k.kana, label: k.romaji, paths: strokes![k.kana]! })),
    [kana, strokes],
  )

  // Handwriting data (loaded only for the write practice).
  const { data: handwriting } = useContent(
    () => (view === 'write' ? loadHandwriting(type) : Promise.resolve<HandwritingMap>({})),
    [view, type],
  )
  const hw = useSettingsStore((s) => s.handwriting)
  const writeItems = useMemo<WriteItem[]>(
    () =>
      (kana ?? [])
        .filter((k) => handwriting?.[k.kana])
        .map((k) => ({ id: k.id, char: k.kana, label: k.romaji, data: handwriting![k.kana]! })),
    [kana, handwriting],
  )

  // Re-pull progress whenever we return to the chart view.
  useEffect(() => {
    if (view === 'chart') void refresh()
  }, [view, refresh])

  const meta = META[type]
  const total = kana?.length ?? 0

  const markKnown = async (k: Kana) => {
    await progressRepo.setStatus('kana', k.id, 'known')
    setSelected(null)
    void refresh()
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {meta.title} <span className="font-jp text-muted-foreground">{meta.jp}</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            {learned} / {total} learned
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border p-0.5">
            {VIEWS.map((v) => (
              <Button
                key={v.key}
                size="sm"
                variant={view === v.key ? 'secondary' : 'ghost'}
                onClick={() => setView(v.key)}
              >
                {v.label}
              </Button>
            ))}
          </div>
          <Button size="sm" variant="outline" onClick={() => setSheetOpen(true)} disabled={!kana}>
            <Printer /> Practice sheet
          </Button>
        </div>
      </header>

      {sheetOpen && kana && (
        <PracticeSheet
          title={`${meta.title} ${meta.jp}`}
          characters={kana
            .filter((k) => k.variant !== 'yoon')
            .map((k) => ({ char: k.kana, reading: k.romaji }))}
          onClose={() => setSheetOpen(false)}
        />
      )}

      {loading && <p className="text-sm text-muted-foreground">Loading {meta.title}…</p>}
      {error && (
        <p className="text-sm text-destructive">Failed to load {meta.title}: {error.message}</p>
      )}

      {kana && view === 'chart' && (
        <>
          <KanaChart kana={kana} statusById={statusById} onSelect={setSelected} />
          <KanaDetailDialog
            kana={selected}
            status={selected ? (statusById.get(selected.id) ?? 'new') : 'new'}
            onOpenChange={(open) => !open && setSelected(null)}
            onMarkKnown={markKnown}
          />
        </>
      )}

      {kana && view === 'practice' && <KanaDrill kana={kana} onExit={() => setView('chart')} />}

      {view === 'strokes' &&
        (strokeItems.length > 0 ? (
          <StrokeQuiz items={strokeItems} type="kana" onExit={() => setView('chart')} />
        ) : (
          <p className="text-sm text-muted-foreground">Loading stroke data…</p>
        ))}

      {view === 'write' &&
        (writeItems.length > 0 ? (
          <WritePractice
            items={writeItems}
            type="kana"
            leniency={hw.leniency}
            showOutline={hw.showOutline}
            onExit={() => setView('chart')}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Loading handwriting data…</p>
        ))}

      {kana && view === 'speak' && (
        <SpeakPractice
          items={kana.map<SpeakItem>((k) => ({
            id: k.id,
            prompt: k.kana,
            sub: k.romaji,
            forms: [k.kana, k.romaji],
          }))}
          type="kana"
          mode="word"
          onExit={() => setView('chart')}
        />
      )}
    </div>
  )
}
