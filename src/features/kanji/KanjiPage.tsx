import { useMemo, useState } from 'react'
import { Check, Printer } from 'lucide-react'
import type { HandwritingMap, JlptLevel, Kanji, StrokeMap, StudyStatus } from '@/schemas'
import { loadHandwriting, loadKanji, loadStrokes, useContent } from '@/lib/content'
import { StrokeOrderDiagram } from '@/components/japanese/StrokeOrderDiagram'
import { progressRepo } from '@/lib/db'
import { useSettingsStore } from '@/stores/settings-store'
import { useProgressStatus } from '@/features/review/use-progress-status'
import { FlashcardSession } from '@/features/review/FlashcardSession'
import { StrokeQuiz, type StrokeQuizItem } from '@/features/strokes'
import { WritePractice, type WriteItem } from '@/features/handwriting'
import { SpeakPractice, type SpeakItem } from '@/features/speak'
import { PracticeSheet } from '@/features/practice'
import { LevelTabs } from '@/components/LevelTabs'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { SpeakButton } from '@/components/japanese/SpeakButton'
import { cn } from '@/lib/utils'

const RING: Record<StudyStatus, string> = {
  new: 'border-border',
  learning: 'border-amber-400 dark:border-amber-500',
  known: 'border-emerald-500',
}

function KanjiDetail({
  kanji,
  status,
  onOpenChange,
  onMarkKnown,
}: {
  kanji: Kanji | null
  status: StudyStatus
  onOpenChange: (open: boolean) => void
  onMarkKnown: (k: Kanji) => void
}) {
  // Load stroke data for this kanji's level (cached per level); [] if unavailable.
  const { data: strokes } = useContent(
    () =>
      kanji?.jlpt
        ? loadStrokes(`kanji-${kanji.jlpt.toLowerCase()}`)
        : Promise.resolve<StrokeMap>({}),
    [kanji?.jlpt],
  )
  const paths = kanji ? (strokes?.[kanji.literal] ?? []) : []

  return (
    <Dialog open={kanji !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-sm overflow-y-auto">
        {kanji && (
          <>
            <DialogHeader>
              <DialogTitle className="sr-only">{kanji.literal}</DialogTitle>
              <DialogDescription className="sr-only">Kanji detail</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center gap-3 py-2">
              {paths.length > 0 ? (
                <StrokeOrderDiagram paths={paths} />
              ) : (
                <span className="font-jp text-8xl leading-none">{kanji.literal}</span>
              )}
              <SpeakButton text={kanji.literal} size="icon" variant="outline" />
              <p className="text-center text-lg font-medium">{kanji.meanings.join(', ')}</p>
              <dl className="grid w-full grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                {kanji.onyomi.length > 0 && (
                  <>
                    <dt className="text-muted-foreground">On</dt>
                    <dd className="font-jp">{kanji.onyomi.join('、')}</dd>
                  </>
                )}
                {kanji.kunyomi.length > 0 && (
                  <>
                    <dt className="text-muted-foreground">Kun</dt>
                    <dd className="font-jp">{kanji.kunyomi.join('、')}</dd>
                  </>
                )}
                {kanji.strokeCount && (
                  <>
                    <dt className="text-muted-foreground">Strokes</dt>
                    <dd>{kanji.strokeCount}</dd>
                  </>
                )}
              </dl>
              {kanji.exampleWords.length > 0 && (
                <div className="w-full">
                  <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Example words
                  </h3>
                  <ul className="flex flex-col gap-1">
                    {kanji.exampleWords.map((w, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm">
                        <SpeakButton text={w.term} size="icon" variant="ghost" />
                        <span className="font-jp">{w.term}</span>
                        <span className="font-jp text-xs text-muted-foreground">{w.reading}</span>
                        <span className="ml-auto line-clamp-1 text-muted-foreground">{w.meaning}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <Button
              variant={status === 'known' ? 'secondary' : 'default'}
              className="w-full"
              onClick={() => onMarkKnown(kanji)}
            >
              <Check /> {status === 'known' ? 'Marked as known' : 'Mark as known'}
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export function KanjiPage() {
  const [level, setLevel] = useState<JlptLevel>('N5')
  const [view, setView] = useState<'browse' | 'practice' | 'strokes' | 'write' | 'speak'>('browse')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [selected, setSelected] = useState<Kanji | null>(null)
  const { data: kanji, loading } = useContent(() => loadKanji(level), [level])
  const { statusById, learned, refresh } = useProgressStatus('kanji')

  // Stroke data for this level (loaded only for the stroke quiz).
  const { data: strokes } = useContent(
    () => (view === 'strokes' ? loadStrokes(`kanji-${level.toLowerCase()}`) : Promise.resolve<StrokeMap>({})),
    [view, level],
  )
  const strokeItems = useMemo<StrokeQuizItem[]>(
    () =>
      (kanji ?? [])
        .filter((k) => strokes?.[k.literal]?.length)
        .map((k) => ({ id: k.id, char: k.literal, label: k.meanings[0] ?? '', paths: strokes![k.literal]! })),
    [kanji, strokes],
  )

  // Handwriting data for this level (loaded only for the write practice).
  const { data: handwriting } = useContent(
    () => (view === 'write' ? loadHandwriting(`kanji-${level.toLowerCase()}`) : Promise.resolve<HandwritingMap>({})),
    [view, level],
  )
  const hw = useSettingsStore((s) => s.handwriting)
  const writeItems = useMemo<WriteItem[]>(
    () =>
      (kanji ?? [])
        .filter((k) => handwriting?.[k.literal])
        .map((k) => ({ id: k.id, char: k.literal, label: k.meanings[0] ?? '', data: handwriting![k.literal]! })),
    [kanji, handwriting],
  )

  const markKnown = async (k: Kanji) => {
    await progressRepo.setStatus('kanji', k.id, 'known')
    setSelected(null)
    void refresh()
  }

  const items = kanji ?? []

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Kanji <span className="font-jp text-muted-foreground">漢字</span>
          </h1>
          <p className="text-sm text-muted-foreground">{learned} learned</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LevelTabs value={level} onChange={setLevel} />
          <div className="inline-flex rounded-md border p-0.5">
            <Button size="sm" variant={view === 'browse' ? 'secondary' : 'ghost'} onClick={() => setView('browse')}>
              Browse
            </Button>
            <Button size="sm" variant={view === 'practice' ? 'secondary' : 'ghost'} onClick={() => setView('practice')}>
              Practice
            </Button>
            <Button size="sm" variant={view === 'strokes' ? 'secondary' : 'ghost'} onClick={() => setView('strokes')}>
              Stroke quiz
            </Button>
            <Button size="sm" variant={view === 'write' ? 'secondary' : 'ghost'} onClick={() => setView('write')}>
              Write
            </Button>
            <Button size="sm" variant={view === 'speak' ? 'secondary' : 'ghost'} onClick={() => setView('speak')}>
              Speak
            </Button>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setSheetOpen(true)}
            disabled={items.length === 0}
          >
            <Printer /> Practice sheet
          </Button>
        </div>
      </header>

      {sheetOpen && items.length > 0 && (
        <PracticeSheet
          title={`Kanji 漢字 — ${level}`}
          characters={items.map((k) => ({
            char: k.literal,
            reading: [...k.onyomi, ...k.kunyomi][0],
            meaning: k.meanings[0],
          }))}
          onClose={() => setSheetOpen(false)}
        />
      )}

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {!loading && items.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No kanji for {level} yet — this level will fill in as content is added.
        </p>
      )}

      {items.length > 0 && view === 'browse' && (
        <>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {items.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setSelected(k)}
                className={cn(
                  'flex flex-col items-center justify-center rounded-md border-2 bg-card p-2 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  RING[statusById.get(k.id) ?? 'new'],
                )}
              >
                <span className="font-jp text-3xl leading-none">{k.literal}</span>
                <span className="mt-1 line-clamp-1 text-[11px] text-muted-foreground">
                  {k.meanings[0]}
                </span>
              </button>
            ))}
          </div>
          <KanjiDetail
            kanji={selected}
            status={selected ? (statusById.get(selected.id) ?? 'new') : 'new'}
            onOpenChange={(open) => !open && setSelected(null)}
            onMarkKnown={markKnown}
          />
        </>
      )}

      {items.length > 0 && view === 'practice' && (
        <FlashcardSession
          items={items}
          type="kanji"
          getId={(k) => k.id}
          onExit={() => {
            setView('browse')
            void refresh()
          }}
          front={(k) => (
            <div className="flex flex-col items-center gap-3">
              <span className="font-jp text-7xl leading-none">{k.literal}</span>
              <SpeakButton text={k.literal} size="icon" variant="outline" />
            </div>
          )}
          back={(k) => (
            <div className="flex flex-col items-center gap-1">
              <p className="text-lg font-medium">{k.meanings.join(', ')}</p>
              <p className="font-jp text-sm text-muted-foreground">
                {[...k.onyomi, ...k.kunyomi].join('、')}
              </p>
            </div>
          )}
        />
      )}

      {items.length > 0 &&
        view === 'strokes' &&
        (strokeItems.length > 0 ? (
          <StrokeQuiz items={strokeItems} type="kanji" onExit={() => setView('browse')} />
        ) : (
          <p className="text-sm text-muted-foreground">Loading stroke data…</p>
        ))}

      {items.length > 0 &&
        view === 'write' &&
        (writeItems.length > 0 ? (
          <WritePractice
            items={writeItems}
            type="kanji"
            leniency={hw.leniency}
            showOutline={hw.showOutline}
            onExit={() => setView('browse')}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Loading handwriting data…</p>
        ))}

      {items.length > 0 && view === 'speak' && (
        <SpeakPractice
          items={items.map<SpeakItem>((k) => ({
            id: k.id,
            prompt: k.literal,
            sub: k.meanings[0],
            // Accept any on/kun reading (matcher folds katakana→hiragana, strips . and -).
            forms: Array.from(new Set([k.literal, ...k.onyomi, ...k.kunyomi])),
          }))}
          type="kanji"
          mode="word"
          onExit={() => setView('browse')}
        />
      )}
    </div>
  )
}
