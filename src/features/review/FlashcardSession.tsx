import { useEffect, useState, type ReactNode } from 'react'
import type { Rating, StudyItemType } from '@/schemas'
import { reviewService } from '@/lib/srs'
import { useSettingsStore } from '@/stores/settings-store'
import { shuffle } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useSession } from './use-session'

const SESSION_SIZES = [10, 20, 40] as const

const RATING_BUTTONS: { rating: Rating; label: string; className: string }[] = [
  { rating: 'again', label: 'Again', className: 'border-destructive text-destructive' },
  { rating: 'hard', label: 'Hard', className: 'border-amber-500 text-amber-600 dark:text-amber-400' },
  { rating: 'good', label: 'Good', className: 'border-emerald-500 text-emerald-600 dark:text-emerald-400' },
  { rating: 'easy', label: 'Easy', className: 'border-sky-500 text-sky-600 dark:text-sky-400' },
]

interface FlashcardSessionProps<T> {
  items: readonly T[]
  type: StudyItemType
  getId: (item: T) => string
  front: (item: T) => ReactNode
  back: (item: T) => ReactNode
  onExit: () => void
}

/**
 * Generic flashcard review runner: reveal the back, then self-grade with an
 * FSRS rating. Reused by kanji & vocab (and available to the unified review
 * queue). Front/back rendering is supplied by the caller.
 */
export function FlashcardSession<T>(props: FlashcardSessionProps<T>) {
  const [items, setItems] = useState<readonly T[] | null>(null)

  if (!items) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
          <p className="text-sm text-muted-foreground">
            Flashcard review — reveal the answer, then rate how well you knew it. Ratings schedule
            your next review.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {SESSION_SIZES.filter((n) => n <= props.items.length).map((n) => (
              <Button key={n} onClick={() => setItems(shuffle(props.items).slice(0, n))}>
                {n} cards
              </Button>
            ))}
            <Button variant="outline" onClick={() => setItems(shuffle(props.items))}>
              All {props.items.length}
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return <FlashcardRunner {...props} items={items} onRestart={() => setItems(null)} />
}

function FlashcardRunner<T>({
  items,
  type,
  getId,
  front,
  back,
  onExit,
  onRestart,
}: FlashcardSessionProps<T> & { onRestart: () => void }) {
  const dailyGoal = useSettingsStore((s) => s.dailyGoal)
  const { current, index, total, done, summary, submit } = useSession(items, {
    getKey: getId,
    onGrade: async (item, rating) => {
      const card = await reviewService.ensureCard(type, getId(item))
      await reviewService.gradeCard(card, rating, dailyGoal)
    },
  })
  const [revealed, setRevealed] = useState(false)
  useEffect(() => setRevealed(false), [current])

  if (done || !current) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-lg font-semibold">Session complete 🎉</p>
          <p className="text-4xl font-bold">
            {summary.correct}/{summary.total}
          </p>
          <p className="text-sm text-muted-foreground">
            {Math.round(summary.accuracy * 100)}% recalled
          </p>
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

      <Card>
        <CardContent className="flex min-h-56 flex-col items-center justify-center gap-4 py-8 text-center">
          {front(current)}
          {revealed && (
            <>
              <hr className="w-full border-border" />
              {back(current)}
            </>
          )}
        </CardContent>
      </Card>

      {!revealed ? (
        <Button size="lg" onClick={() => setRevealed(true)}>
          Show answer
        </Button>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {RATING_BUTTONS.map((b) => (
            <Button
              key={b.rating}
              variant="outline"
              className={b.className}
              onClick={() => submit(b.rating)}
            >
              {b.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}
