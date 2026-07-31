import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import type { EverydayLesson, LessonBlock } from '@/schemas'
import { loadEveryday, useContent } from '@/lib/content'
import { SpeakButton } from '@/components/japanese/SpeakButton'
import { Button } from '@/components/ui/button'

function BlockView({ block }: { block: LessonBlock }) {
  switch (block.kind) {
    case 'prose':
      return <p className="whitespace-pre-line leading-relaxed">{block.markdown}</p>
    case 'note':
      return (
        <p className="rounded-md border-l-4 border-primary bg-muted/50 p-3 text-sm">{block.text}</p>
      )
    case 'vocab':
      return (
        <div>
          {block.title && <h3 className="mb-2 text-sm font-semibold">{block.title}</h3>}
          <ul className="divide-y rounded-md border">
            {block.items.map((it, i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-2">
                <SpeakButton text={it.jp} size="icon" variant="ghost" />
                <span className="font-jp text-lg">{it.jp}</span>
                {it.romaji && <span className="text-xs text-muted-foreground">{it.romaji}</span>}
                <span className="ml-auto text-sm text-muted-foreground">{it.en}</span>
              </li>
            ))}
          </ul>
        </div>
      )
    case 'dialogue':
      return (
        <div>
          {block.title && <h3 className="mb-2 text-sm font-semibold">{block.title}</h3>}
          <ul className="flex flex-col gap-2">
            {block.lines.map((line, i) => (
              <li key={i} className="flex items-start gap-3 rounded-md border p-3">
                <SpeakButton text={line.jp} size="icon" variant="ghost" />
                <div>
                  {line.speaker && (
                    <span className="mr-2 rounded bg-muted px-1.5 py-0.5 font-jp text-xs">
                      {line.speaker}
                    </span>
                  )}
                  <span className="font-jp text-lg">{line.jp}</span>
                  {line.en && <p className="text-sm text-muted-foreground">{line.en}</p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )
  }
}

function LessonView({ lesson, onBack }: { lesson: EverydayLesson; onBack: () => void }) {
  return (
    <article className="flex flex-col gap-5">
      <Button variant="ghost" size="sm" className="self-start" onClick={onBack}>
        <ArrowLeft /> Back
      </Button>
      <h1 className="text-xl font-bold">
        {lesson.title} {lesson.jp && <span className="font-jp text-muted-foreground">{lesson.jp}</span>}
      </h1>
      {lesson.blocks.map((block, i) => (
        <BlockView key={i} block={block} />
      ))}
    </article>
  )
}

export function EverydayPage() {
  const { data: lessons, loading } = useContent(() => loadEveryday(), [])
  const [selected, setSelected] = useState<EverydayLesson | null>(null)

  if (selected) return <LessonView lesson={selected} onBack={() => setSelected(null)} />

  const items = [...(lessons ?? [])].sort((a, b) => a.order - b.order)

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">
          Everyday Japanese <span className="font-jp text-muted-foreground">日常</span>
        </h1>
        <p className="text-sm text-muted-foreground">Practical lessons for beginners</p>
      </header>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {!loading && items.length === 0 && (
        <p className="text-sm text-muted-foreground">No lessons yet.</p>
      )}

      <ul className="flex flex-col gap-2">
        {items.map((l) => (
          <li key={l.id}>
            <button
              type="button"
              onClick={() => setSelected(l)}
              className="flex w-full flex-col items-start rounded-md border p-4 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="font-medium">
                {l.title} {l.jp && <span className="font-jp text-muted-foreground">{l.jp}</span>}
              </span>
              {l.summary && <span className="text-sm text-muted-foreground">{l.summary}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
