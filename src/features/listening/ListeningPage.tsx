import { useState } from 'react'
import { ArrowLeft, Play } from 'lucide-react'
import type { ListeningLesson } from '@/schemas'
import { loadListening, useContent } from '@/lib/content'
import { useTts } from '@/services/providers/use-tts'
import { ComprehensionQuiz } from '@/components/japanese/ComprehensionQuiz'
import { SpeakButton } from '@/components/japanese/SpeakButton'
import { Button } from '@/components/ui/button'

function LessonPlayer({ lesson, onBack }: { lesson: ListeningLesson; onBack: () => void }) {
  // Listening-practice default: hide text so learners listen first, then reveal.
  const [showText, setShowText] = useState(false)
  const { speak, canSpeak } = useTts()
  const allText = lesson.lines.map((l) => l.jp).join('\n')

  return (
    <article className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft /> Back
        </Button>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => speak(allText)} disabled={!canSpeak}>
            <Play /> Play dialogue
          </Button>
          <Button size="sm" variant="outline" onClick={() => setShowText((v) => !v)}>
            {showText ? 'Hide text' : 'Show text'}
          </Button>
        </div>
      </div>

      <h1 className="text-xl font-bold">{lesson.title}</h1>

      <ul className="flex flex-col gap-3">
        {lesson.lines.map((line, i) => (
          <li key={i} className="flex items-start gap-3 rounded-md border p-3">
            <SpeakButton text={line.jp} size="icon" variant="ghost" />
            <div className="min-w-0">
              {line.speaker && (
                <span className="mr-2 rounded bg-muted px-1.5 py-0.5 font-jp text-xs">
                  {line.speaker}
                </span>
              )}
              {showText ? (
                <>
                  <p className="font-jp text-lg">{line.jp}</p>
                  {line.reading && (
                    <p className="font-jp text-xs text-muted-foreground">{line.reading}</p>
                  )}
                  {line.en && <p className="text-sm text-muted-foreground">{line.en}</p>}
                </>
              ) : (
                <span className="text-sm italic text-muted-foreground">
                  Tap ▶ to listen; reveal text when ready.
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>

      <ComprehensionQuiz questions={lesson.questions} />
    </article>
  )
}

export function ListeningPage() {
  const { data: lessons, loading } = useContent(() => loadListening(), [])
  const [selected, setSelected] = useState<ListeningLesson | null>(null)
  const { supported, hasJapaneseVoice } = useTts()

  if (selected) return <LessonPlayer lesson={selected} onBack={() => setSelected(null)} />

  const items = lessons ?? []

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">
          Listening <span className="font-jp text-muted-foreground">聴解</span>
        </h1>
        <p className="text-sm text-muted-foreground">
          Dialogue practice with text-to-speech audio
        </p>
      </header>

      {!supported ? (
        <p className="rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
          This browser doesn&apos;t support text-to-speech, so audio playback is unavailable. You
          can still read the dialogues.
        </p>
      ) : !hasJapaneseVoice ? (
        <p className="rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
          No Japanese voice was detected on this device — playback will try a default voice and may
          sound off or silent.
        </p>
      ) : null}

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
              className="flex w-full items-center justify-between rounded-md border p-4 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="font-medium">{l.title}</span>
              <span className="text-xs text-muted-foreground">{l.level}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
