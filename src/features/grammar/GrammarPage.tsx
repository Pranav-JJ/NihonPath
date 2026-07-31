import { useState } from 'react'
import type { GrammarExample, GrammarPoint, JlptLevel } from '@/schemas'
import { loadGrammar, useContent } from '@/lib/content'
import { FlashcardSession } from '@/features/review/FlashcardSession'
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

/** One example sentence: JP (with reading), English, and pronunciation. */
function ExampleRow({ example }: { example: GrammarExample }) {
  return (
    <li className="rounded-md border p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-jp text-lg">{example.jp}</p>
          {example.reading && (
            <p className="font-jp text-xs text-muted-foreground">{example.reading}</p>
          )}
        </div>
        <SpeakButton text={example.jp} size="icon" variant="ghost" />
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{example.en}</p>
    </li>
  )
}

/** The grammar-point renderer: pattern, meaning, formation, skeleton notes, examples. */
function GrammarDetail({
  point,
  onOpenChange,
}: {
  point: GrammarPoint | null
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={point !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
        {point && (
          <>
            <DialogHeader>
              <DialogTitle className="font-jp text-2xl">{point.title}</DialogTitle>
              <DialogDescription>{point.meaning}</DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-4">
              <div className="rounded-md bg-muted p-3 text-center font-jp text-sm">
                {point.pattern}
              </div>

              {point.formation && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Formation
                  </h3>
                  <p className="font-jp text-sm">{point.formation}</p>
                </div>
              )}

              {point.notes && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Notes
                  </h3>
                  <p className="whitespace-pre-line text-sm leading-relaxed">{point.notes}</p>
                </div>
              )}

              {point.examples.length > 0 && (
                <div>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Examples
                  </h3>
                  <ul className="flex flex-col gap-2">
                    {point.examples.map((ex, i) => (
                      <ExampleRow key={i} example={ex} />
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export function GrammarPage() {
  const [level, setLevel] = useState<JlptLevel>('N5')
  const [view, setView] = useState<'browse' | 'practice'>('browse')
  const [selected, setSelected] = useState<GrammarPoint | null>(null)
  const { data: grammar, loading } = useContent(() => loadGrammar(level), [level])

  const items = grammar ?? []

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Grammar <span className="font-jp text-muted-foreground">文法</span>
          </h1>
          <p className="text-sm text-muted-foreground">{items.length} points in {level}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LevelTabs value={level} onChange={setLevel} />
          <div className="inline-flex rounded-md border p-0.5">
            <Button size="sm" variant={view === 'browse' ? 'secondary' : 'ghost'} onClick={() => setView('browse')}>
              Browse
            </Button>
            <Button
              size="sm"
              variant={view === 'practice' ? 'secondary' : 'ghost'}
              onClick={() => setView('practice')}
              disabled={items.length === 0}
            >
              Practice
            </Button>
          </div>
        </div>
      </header>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {!loading && items.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No grammar points for {level} yet — coverage grows over time, starting from skeletons.
        </p>
      )}

      {items.length > 0 && view === 'browse' && (
        <>
          <ul className="flex flex-col gap-2">
            {items.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => setSelected(p)}
                  className="flex w-full flex-col items-start rounded-md border p-4 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="font-jp text-lg font-semibold">{p.title}</span>
                  <span className="text-sm text-muted-foreground">{p.meaning}</span>
                  <span className="mt-1 font-jp text-xs text-muted-foreground">{p.pattern}</span>
                </button>
              </li>
            ))}
          </ul>
          <GrammarDetail point={selected} onOpenChange={(open) => !open && setSelected(null)} />
        </>
      )}

      {items.length > 0 && view === 'practice' && (
        <FlashcardSession
          items={items}
          type="grammar"
          getId={(p) => p.id}
          onExit={() => setView('browse')}
          front={(p) => (
            <div className="flex flex-col items-center gap-2">
              <span className="font-jp text-3xl font-semibold">{p.title}</span>
              <span className="rounded bg-muted px-2 py-1 font-jp text-sm">{p.pattern}</span>
            </div>
          )}
          back={(p) => (
            <div className="flex flex-col items-center gap-2">
              <p className="text-lg font-medium">{p.meaning}</p>
              {p.examples[0] && (
                <p className="font-jp text-sm text-muted-foreground">{p.examples[0].jp}</p>
              )}
            </div>
          )}
        />
      )}
    </div>
  )
}
