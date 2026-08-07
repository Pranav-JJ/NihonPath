import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, RotateCcw } from 'lucide-react'
import type { StudyItemType } from '@/schemas'
import { reviewService } from '@/lib/srs'
import { useSession } from '@/features/review/use-session'
import { useSettingsStore } from '@/stores/settings-store'
import { shuffle } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { StrokeOrderDiagram } from '@/components/japanese/StrokeOrderDiagram'
import { cn } from '@/lib/utils'

export interface StrokeQuizItem {
  id: string
  char: string
  /** The correct answer shown as a choice (romaji for kana, meaning for kanji). */
  label: string
  paths: string[]
}

const SESSION_SIZES = [10, 20, 40] as const

interface StrokeQuizProps {
  items: StrokeQuizItem[]
  type: StudyItemType
  onExit: () => void
}

/** Build `count` unique label choices including the correct one, shuffled. */
function buildChoices(pool: string[], correct: string, count = 4): string[] {
  const distractors = shuffle(pool.filter((l) => l !== correct)).slice(0, count - 1)
  return shuffle([correct, ...distractors])
}

export function StrokeQuiz({ items, type, onExit }: StrokeQuizProps) {
  const [session, setSession] = useState<StrokeQuizItem[] | null>(null)

  if (session) {
    return (
      <StrokeQuizRunner
        items={session}
        allItems={items}
        type={type}
        onRestart={() => setSession(null)}
        onExit={onExit}
      />
    )
  }

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
        <p className="text-sm text-muted-foreground">
          Watch the strokes draw a character, then choose what it is. Answers feed your review queue.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {SESSION_SIZES.filter((n) => n <= items.length).map((n) => (
            <Button key={n} onClick={() => setSession(shuffle(items).slice(0, n))}>
              {n} questions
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

function StrokeQuizRunner({
  items,
  allItems,
  type,
  onRestart,
  onExit,
}: {
  items: StrokeQuizItem[]
  allItems: StrokeQuizItem[]
  type: StudyItemType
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

  const labelPool = useMemo(() => Array.from(new Set(allItems.map((i) => i.label))), [allItems])
  const [answered, setAnswered] = useState<string | null>(null)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const choices = useMemo(() => (current ? buildChoices(labelPool, current.label) : []), [current?.id])
  useEffect(() => setAnswered(null), [current?.id])

  if (done || !current) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-lg font-semibold">Session complete 🎉</p>
          <p className="text-4xl font-bold">
            {summary.correct}/{summary.total}
          </p>
          <p className="text-sm text-muted-foreground">{Math.round(summary.accuracy * 100)}% correct</p>
          <div className="flex gap-2">
            <Button onClick={onRestart}>
              <RotateCcw /> New session
            </Button>
            <Button variant="outline" onClick={onExit}>
              Done
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6">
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

      {/* The animation reveals the character; its identity (label) stays hidden until answered. */}
      <div className="flex flex-col items-center gap-1">
        <StrokeOrderDiagram key={current.id} paths={current.paths} size={180} />
        {answered !== null && (
          <p className="font-jp text-2xl font-bold">
            {current.char} <span className="text-base font-normal text-muted-foreground">{current.label}</span>
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {choices.map((choice) => {
          const isCorrect = choice === current.label
          const isChosen = choice === answered
          return (
            <Button
              key={choice}
              variant="outline"
              size="lg"
              disabled={answered !== null}
              onClick={() => setAnswered(choice)}
              className={cn(
                'h-auto min-h-14 whitespace-normal py-2 text-base',
                answered !== null && isCorrect && 'border-emerald-500 bg-emerald-500/10',
                answered !== null && isChosen && !isCorrect && 'border-destructive bg-destructive/10',
              )}
            >
              {choice}
            </Button>
          )
        })}
      </div>

      <Button
        disabled={answered === null}
        onClick={() => submit(answered === current.label ? 'good' : 'again', answered === current.label)}
      >
        {index + 1 === total ? 'Finish' : 'Next'} <ArrowRight />
      </Button>
    </div>
  )
}
