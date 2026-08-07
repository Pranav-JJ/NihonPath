import { useEffect, useState } from 'react'
import { ArrowRight, Eye, EyeOff, SkipForward } from 'lucide-react'
import type { HandwritingChar, Rating, StudyItemType } from '@/schemas'
import { reviewService } from '@/lib/srs'
import { useSession } from '@/features/review/use-session'
import { useSettingsStore } from '@/stores/settings-store'
import { shuffle } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { HandwritingPad } from '@/components/japanese/HandwritingPad'

export interface WriteItem {
  id: string
  char: string
  /** Prompt shown to the learner (romaji for kana, meaning for kanji). */
  label: string
  data: HandwritingChar
}

const SESSION_SIZES = [5, 10, 20] as const

/** Fewer mistakes → longer interval. Drives the unified SRS. */
function ratingFor(mistakes: number): Rating {
  if (mistakes === 0) return 'good'
  if (mistakes <= 2) return 'hard'
  return 'again'
}

interface WritePracticeProps {
  items: WriteItem[]
  type: StudyItemType
  leniency: number
  showOutline: boolean
  onExit: () => void
}

export function WritePractice({ items, type, leniency, showOutline, onExit }: WritePracticeProps) {
  const [session, setSession] = useState<WriteItem[] | null>(null)
  // Per-session outline choice, seeded from settings; a "test mode" turns it off.
  const [outline, setOutline] = useState(showOutline)

  if (session) {
    return (
      <WriteRunner
        items={session}
        type={type}
        leniency={leniency}
        showOutline={outline}
        onRestart={() => setSession(null)}
        onExit={onExit}
      />
    )
  }

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
        <p className="text-sm text-muted-foreground">
          Write each character stroke by stroke — every stroke is checked for order and shape.
          Fewer mistakes schedule it further out in your reviews.
        </p>
        <Button
          variant={outline ? 'ghost' : 'secondary'}
          size="sm"
          onClick={() => setOutline((o) => !o)}
          aria-pressed={!outline}
          title={outline ? 'Outline guide shown while writing' : 'Test mode: write from memory'}
        >
          {outline ? <Eye /> : <EyeOff />}
          {outline ? 'Outline guide: on' : 'Test mode: no outline'}
        </Button>
        <div className="flex flex-wrap justify-center gap-2">
          {SESSION_SIZES.filter((n) => n <= items.length).map((n) => (
            <Button key={n} onClick={() => setSession(shuffle(items).slice(0, n))}>
              {n} characters
            </Button>
          ))}
          <Button variant="outline" onClick={() => setSession(shuffle(items))}>
            All {items.length}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function WriteRunner({
  items,
  type,
  leniency,
  showOutline,
  onRestart,
  onExit,
}: {
  items: WriteItem[]
  type: StudyItemType
  leniency: number
  showOutline: boolean
  onRestart: () => void
  onExit: () => void
}) {
  const dailyGoal = useSettingsStore((s) => s.dailyGoal)
  const { current, index, total, done, summary, submit } = useSession(items, {
    getKey: (it) => it.id,
    onGrade: async (it, rating) => {
      const card = await reviewService.ensureCard(type, it.id)
      await reviewService.gradeCard(card, rating, dailyGoal)
    },
  })
  const [mistakes, setMistakes] = useState<number | null>(null)
  useEffect(() => setMistakes(null), [current?.id])

  if (done || !current) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-lg font-semibold">Session complete 🎉</p>
          <p className="text-4xl font-bold">
            {summary.correct}/{summary.total}
          </p>
          <p className="text-sm text-muted-foreground">written well</p>
          <div className="flex gap-2">
            <Button onClick={onRestart}>New session</Button>
            <Button variant="outline" onClick={onExit}>
              Done
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  const advance = (rating: Rating, correct: boolean) => void submit(rating, correct)

  return (
    <div className="mx-auto flex max-w-md flex-col gap-5">
      <div>
        <div className="mb-1 flex justify-between text-xs text-muted-foreground">
          <span>
            {index + 1} / {total}
          </span>
          <button type="button" className="underline" onClick={onExit}>
            Exit
          </button>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary transition-all" style={{ width: `${(index / total) * 100}%` }} />
        </div>
      </div>

      <div className="text-center">
        <p className="text-sm text-muted-foreground">Write this character:</p>
        <p className="font-jp text-3xl font-bold">
          {current.char} <span className="text-lg font-normal text-muted-foreground">{current.label}</span>
        </p>
      </div>

      <HandwritingPad
        key={current.id}
        char={current.char}
        data={current.data}
        leniency={leniency}
        showOutline={showOutline}
        onComplete={({ mistakes: m }) => setMistakes(m)}
      />

      {mistakes !== null ? (
        <div className="flex flex-col items-center gap-2">
          <p className="text-sm">
            {mistakes === 0 ? 'Perfect — no mistakes!' : `Completed with ${mistakes} mistake${mistakes === 1 ? '' : 's'}.`}
          </p>
          <Button onClick={() => advance(ratingFor(mistakes), mistakes <= 2)}>
            {index + 1 === total ? 'Finish' : 'Next'} <ArrowRight />
          </Button>
        </div>
      ) : (
        <div className="flex justify-center">
          <Button variant="ghost" size="sm" onClick={() => advance('again', false)}>
            <SkipForward /> Skip
          </Button>
        </div>
      )}
    </div>
  )
}
