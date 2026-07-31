import { useState } from 'react'
import { Check } from 'lucide-react'
import type { JlptLevel, StudyStatus, VocabWord } from '@/schemas'
import { loadVocab, useContent } from '@/lib/content'
import { progressRepo } from '@/lib/db'
import { useProgressStatus } from '@/features/review/use-progress-status'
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
import { cn } from '@/lib/utils'

const DOT: Record<StudyStatus, string> = {
  new: 'bg-muted-foreground/30',
  learning: 'bg-amber-400',
  known: 'bg-emerald-500',
}

function VocabDetail({
  word,
  status,
  onOpenChange,
  onMarkKnown,
}: {
  word: VocabWord | null
  status: StudyStatus
  onOpenChange: (open: boolean) => void
  onMarkKnown: (w: VocabWord) => void
}) {
  return (
    <Dialog open={word !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        {word && (
          <>
            <DialogHeader>
              <DialogTitle className="sr-only">{word.term}</DialogTitle>
              <DialogDescription className="sr-only">Vocabulary detail</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center gap-2 py-2">
              <span className="font-jp text-5xl leading-none">{word.term}</span>
              <div className="flex items-center gap-2">
                <span className="font-jp text-lg text-muted-foreground">{word.reading}</span>
                <SpeakButton text={word.term} size="icon" variant="outline" />
              </div>
              <p className="text-center text-lg font-medium">{word.meanings.join('; ')}</p>
              {word.partOfSpeech.length > 0 && (
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  {word.partOfSpeech.join(' · ')}
                </p>
              )}
            </div>
            <Button
              variant={status === 'known' ? 'secondary' : 'default'}
              className="w-full"
              onClick={() => onMarkKnown(word)}
            >
              <Check /> {status === 'known' ? 'Marked as known' : 'Mark as known'}
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export function VocabPage() {
  const [level, setLevel] = useState<JlptLevel>('N5')
  const [view, setView] = useState<'browse' | 'practice'>('browse')
  const [selected, setSelected] = useState<VocabWord | null>(null)
  const { data: vocab, loading } = useContent(() => loadVocab(level), [level])
  const { statusById, learned, refresh } = useProgressStatus('vocab')

  const markKnown = async (w: VocabWord) => {
    await progressRepo.setStatus('vocab', w.id, 'known')
    setSelected(null)
    void refresh()
  }

  const items = vocab ?? []

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Vocabulary <span className="font-jp text-muted-foreground">単語</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            {learned} learned · {items.length} words in {level}
          </p>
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
          </div>
        </div>
      </header>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {!loading && items.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No vocabulary for {level} yet — this level will fill in as content is added.
        </p>
      )}

      {items.length > 0 && view === 'browse' && (
        <>
          <ul className="divide-y rounded-md border">
            {items.map((w) => (
              <li key={w.id}>
                <button
                  type="button"
                  onClick={() => setSelected(w)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className={cn('h-2 w-2 shrink-0 rounded-full', DOT[statusById.get(w.id) ?? 'new'])} />
                  <span className="font-jp text-xl">{w.term}</span>
                  <span className="font-jp text-sm text-muted-foreground">{w.reading}</span>
                  <span className="ml-auto line-clamp-1 text-sm text-muted-foreground">
                    {w.meanings.join('; ')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <VocabDetail
            word={selected}
            status={selected ? (statusById.get(selected.id) ?? 'new') : 'new'}
            onOpenChange={(open) => !open && setSelected(null)}
            onMarkKnown={markKnown}
          />
        </>
      )}

      {items.length > 0 && view === 'practice' && (
        <FlashcardSession
          items={items}
          type="vocab"
          getId={(w) => w.id}
          onExit={() => {
            setView('browse')
            void refresh()
          }}
          front={(w) => (
            <div className="flex flex-col items-center gap-3">
              <span className="font-jp text-5xl leading-none">{w.term}</span>
              <SpeakButton text={w.term} size="icon" variant="outline" />
            </div>
          )}
          back={(w) => (
            <div className="flex flex-col items-center gap-1">
              <p className="font-jp text-lg text-muted-foreground">{w.reading}</p>
              <p className="text-lg font-medium">{w.meanings.join('; ')}</p>
            </div>
          )}
        />
      )}
    </div>
  )
}
