import { useState } from 'react'
import { ArrowLeft, Mic, Volume2 } from 'lucide-react'
import type { ReadingPassage } from '@/schemas'
import { loadReading, useContent } from '@/lib/content'
import { useSettingsStore } from '@/stores/settings-store'
import { FuriganaText } from '@/components/japanese/FuriganaText'
import { ComprehensionQuiz } from '@/components/japanese/ComprehensionQuiz'
import { SpeakButton } from '@/components/japanese/SpeakButton'
import { SpeakPractice, type SpeakItem } from '@/features/speak'
import { Button } from '@/components/ui/button'

function PassageReader({ passage, onBack }: { passage: ReadingPassage; onBack: () => void }) {
  const showFurigana = useSettingsStore((s) => s.showFurigana)
  const setShowFurigana = useSettingsStore((s) => s.setShowFurigana)
  const [showTranslation, setShowTranslation] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const plainText = passage.segments.map((s) => s.text).join('')
  const kanaReading = passage.segments.map((s) => s.reading ?? s.text).join('')

  return (
    <article className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft /> Back
        </Button>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setShowFurigana(!showFurigana)}>
            {showFurigana ? 'Hide furigana' : 'Show furigana'}
          </Button>
          <SpeakButton text={plainText} size="sm" variant="outline" label="Read aloud" />
          <Button
            size="sm"
            variant={speaking ? 'secondary' : 'outline'}
            onClick={() => setSpeaking((v) => !v)}
          >
            <Mic /> Practice speaking
          </Button>
        </div>
      </div>

      <h1 className="text-xl font-bold">{passage.title}</h1>

      <p className="text-2xl leading-loose">
        <FuriganaText segments={passage.segments} showFurigana={showFurigana} />
      </p>

      {speaking && (
        <SpeakPractice
          mode="sentence"
          onExit={() => setSpeaking(false)}
          items={[
            {
              id: passage.id,
              prompt: plainText,
              sub: 'Read the whole passage aloud',
              forms: [plainText, kanaReading],
            } satisfies SpeakItem,
          ]}
        />
      )}

      {passage.translation && (
        <div>
          <Button variant="link" className="h-auto p-0" onClick={() => setShowTranslation((v) => !v)}>
            {showTranslation ? 'Hide translation' : 'Show translation'}
          </Button>
          {showTranslation && (
            <p className="mt-1 text-sm text-muted-foreground">{passage.translation}</p>
          )}
        </div>
      )}

      {passage.glossary.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Glossary
          </h3>
          <ul className="flex flex-col gap-1 text-sm">
            {passage.glossary.map((g, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="font-jp">{g.term}</span>
                {g.reading && <span className="font-jp text-muted-foreground">（{g.reading}）</span>}
                <span className="text-muted-foreground">— {g.meaning}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ComprehensionQuiz questions={passage.questions} />
    </article>
  )
}

export function ReadingPage() {
  const { data: passages, loading } = useContent(() => loadReading(), [])
  const [selected, setSelected] = useState<ReadingPassage | null>(null)

  if (selected) return <PassageReader passage={selected} onBack={() => setSelected(null)} />

  const items = passages ?? []

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">
          Reading <span className="font-jp text-muted-foreground">読解</span>
        </h1>
        <p className="text-sm text-muted-foreground">Graded passages with furigana &amp; questions</p>
      </header>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {!loading && items.length === 0 && (
        <p className="text-sm text-muted-foreground">No passages yet.</p>
      )}

      <ul className="flex flex-col gap-2">
        {items.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => setSelected(p)}
              className="flex w-full items-center justify-between rounded-md border p-4 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="font-medium">{p.title}</span>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                {p.level}
                <Volume2 className="h-4 w-4" />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
