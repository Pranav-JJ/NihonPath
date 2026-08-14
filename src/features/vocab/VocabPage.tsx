import { useMemo, useRef, useState } from 'react'
import { Check, Search } from 'lucide-react'
import MiniSearch from 'minisearch'
import type { JlptLevel, StudyStatus, VocabIndexEntry, VocabWord } from '@/schemas'
import { loadVocab, loadVocabIndex, useContent } from '@/lib/content'
import { progressRepo } from '@/lib/db'
import { useProgressStatus } from '@/features/review/use-progress-status'
import { FlashcardSession } from '@/features/review/FlashcardSession'
import { SpeakPractice, type SpeakItem } from '@/features/speak'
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
      <DialogContent className="max-h-[85vh] max-w-sm overflow-y-auto">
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

            {word.examples.length > 0 && (
              <div className="mb-2">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Examples
                </h3>
                <ul className="flex flex-col gap-2">
                  {word.examples.map((ex, i) => (
                    <li key={i} className="rounded-md border p-2 text-sm">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-jp">{ex.jp}</span>
                        <SpeakButton text={ex.jp} size="icon" variant="ghost" />
                      </div>
                      <p className="text-muted-foreground">{ex.en}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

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

interface WordLike {
  id: string
  term: string
  reading: string
  meanings: string[]
}

function VocabRow({
  word,
  status,
  onClick,
}: {
  word: WordLike
  status: StudyStatus
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className={cn('h-2 w-2 shrink-0 rounded-full', DOT[status])} />
      <span className="font-jp text-xl">{word.term}</span>
      <span className="font-jp text-sm text-muted-foreground">{word.reading}</span>
      <span className="ml-auto line-clamp-1 text-sm text-muted-foreground">
        {word.meanings.join('; ')}
      </span>
    </button>
  )
}

export function VocabPage() {
  const [level, setLevel] = useState<JlptLevel>('N5')
  const [view, setView] = useState<'browse' | 'practice' | 'speak'>('browse')
  const [selected, setSelected] = useState<VocabWord | null>(null)
  const [query, setQuery] = useState('')
  const { data: vocab, loading } = useContent(() => loadVocab(level), [level])
  const { statusById, learned, refresh } = useProgressStatus('vocab')

  // Cross-level dictionary search uses the slim index (loaded lazily once).
  const [index, setIndex] = useState<Map<string, VocabIndexEntry> | null>(null)
  const [indexing, setIndexing] = useState(false)
  const miniRef = useRef<MiniSearch | null>(null)

  const ensureIndex = async () => {
    if (index || indexing) return
    setIndexing(true)
    const entries = await loadVocabIndex()
    const map = new Map<string, VocabIndexEntry>()
    entries.forEach((e) => map.set(e.id, e))
    const ms = new MiniSearch({
      fields: ['term', 'reading', 'meanings'],
      storeFields: ['id'],
      searchOptions: { prefix: true, fuzzy: 0.2, combineWith: 'AND' },
    })
    ms.addAll(entries.map((e) => ({ ...e, meanings: e.meanings.join(' ') })))
    miniRef.current = ms
    setIndex(map)
    setIndexing(false)
  }

  const results = useMemo(() => {
    const q = query.trim()
    if (!q || !miniRef.current || !index) return []
    return miniRef.current
      .search(q)
      .slice(0, 60)
      .map((r) => index.get(r.id as string))
      .filter((e): e is VocabIndexEntry => Boolean(e))
  }, [query, index])

  // Search results carry only slim data; load the full word (with examples) on open.
  const openSearchResult = async (entry: VocabIndexEntry) => {
    const words = await loadVocab(entry.level)
    const full = words.find((w) => w.id === entry.id)
    if (full) setSelected(full)
  }

  const markKnown = async (w: VocabWord) => {
    await progressRepo.setStatus('vocab', w.id, 'known')
    setSelected(null)
    void refresh()
  }

  const items = vocab ?? []
  const searching = query.trim().length > 0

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
            <Button size="sm" variant={view === 'speak' ? 'secondary' : 'ghost'} onClick={() => setView('speak')}>
              Speak
            </Button>
          </div>
        </div>
      </header>

      {view === 'browse' && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            placeholder="Search all vocabulary (English, kana, or kanji)…"
            className="w-full rounded-md border bg-background py-2 pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              void ensureIndex()
            }}
          />
        </div>
      )}

      {loading && !searching && <p className="text-sm text-muted-foreground">Loading…</p>}

      {/* Search results (across all levels) */}
      {view === 'browse' && searching && (
        <>
          {indexing && !index ? (
            <p className="text-sm text-muted-foreground">Building dictionary index…</p>
          ) : results.length === 0 ? (
            <p className="text-sm text-muted-foreground">No matches for “{query}”.</p>
          ) : (
            <ul className="divide-y rounded-md border">
              {results.map((e) => (
                <li key={e.id}>
                  <VocabRow
                    word={e}
                    status={statusById.get(e.id) ?? 'new'}
                    onClick={() => void openSearchResult(e)}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {/* Level browse */}
      {view === 'browse' && !searching && items.length > 0 && (
        <ul className="divide-y rounded-md border">
          {items.map((w) => (
            <li key={w.id}>
              <VocabRow
                word={w}
                status={statusById.get(w.id) ?? 'new'}
                onClick={() => setSelected(w)}
              />
            </li>
          ))}
        </ul>
      )}

      {view === 'practice' && items.length > 0 && (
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

      {view === 'speak' && items.length > 0 && (
        <SpeakPractice
          items={items.map<SpeakItem>((w) => ({
            id: w.id,
            prompt: w.term,
            sub: w.meanings.join('; '),
            forms: [w.term, w.reading, ...(w.romaji ? [w.romaji] : [])],
          }))}
          type="vocab"
          mode="word"
          onExit={() => {
            setView('browse')
            void refresh()
          }}
        />
      )}

      <VocabDetail
        word={selected}
        status={selected ? (statusById.get(selected.id) ?? 'new') : 'new'}
        onOpenChange={(open) => !open && setSelected(null)}
        onMarkKnown={markKnown}
      />
    </div>
  )
}
