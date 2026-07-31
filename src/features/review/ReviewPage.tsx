import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { reviewService } from '@/lib/srs'
import { useSettingsStore } from '@/stores/settings-store'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useSession } from './use-session'
import { GradeButtons } from './GradeButtons'
import { loadReviewEntries, type ReviewEntry } from './review-content'

export function ReviewPage() {
  const reviewsPerSession = useSettingsStore((s) => s.reviewsPerSession)
  const [entries, setEntries] = useState<ReviewEntry[] | null>(null)

  useEffect(() => {
    let active = true
    void (async () => {
      const cards = await reviewService.getDueCards(Date.now(), reviewsPerSession)
      const resolved = await loadReviewEntries(cards)
      if (active) setEntries(resolved)
    })()
    return () => {
      active = false
    }
  }, [reviewsPerSession])

  if (entries === null) {
    return <p className="text-sm text-muted-foreground">Loading your review queue…</p>
  }

  if (entries.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
        <CheckCircle2 className="h-12 w-12 text-emerald-500" />
        <h1 className="text-2xl font-bold">All caught up!</h1>
        <p className="text-sm text-muted-foreground">
          No reviews are due right now. Study a section to add cards to your queue, then come back.
        </p>
        <Button asChild>
          <Link to="/">Back to dashboard</Link>
        </Button>
      </div>
    )
  }

  return <ReviewRunner entries={entries} />
}

function ReviewRunner({ entries }: { entries: ReviewEntry[] }) {
  const dailyGoal = useSettingsStore((s) => s.dailyGoal)
  const { current, index, total, done, summary, submit } = useSession(entries, {
    getKey: (e) => e.card.key,
    onGrade: async (e, rating) => {
      await reviewService.gradeCard(e.card, rating, dailyGoal)
    },
  })
  const [revealed, setRevealed] = useState(false)
  useEffect(() => setRevealed(false), [current])

  const typeLabel = useMemo(() => current?.card.type ?? '', [current])

  if (done || !current) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-12 text-center">
        <h1 className="text-2xl font-bold">Review complete 🎉</h1>
        <p className="text-4xl font-bold">
          {summary.correct}/{summary.total}
        </p>
        <p className="text-sm text-muted-foreground">{Math.round(summary.accuracy * 100)}% recalled</p>
        <Button asChild>
          <Link to="/">Back to dashboard</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6">
      <div>
        <div className="mb-1 flex justify-between text-xs text-muted-foreground">
          <span>
            Review · {index + 1} / {total}
          </span>
          <span className="uppercase">{typeLabel}</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary transition-all" style={{ width: `${(index / total) * 100}%` }} />
        </div>
      </div>

      <Card>
        <CardContent className="flex min-h-56 flex-col items-center justify-center gap-4 py-8 text-center">
          {current.front}
          {revealed && (
            <>
              <hr className="w-full border-border" />
              {current.back}
            </>
          )}
        </CardContent>
      </Card>

      {!revealed ? (
        <Button size="lg" onClick={() => setRevealed(true)}>
          Show answer
        </Button>
      ) : (
        <GradeButtons onGrade={(rating) => submit(rating)} />
      )}
    </div>
  )
}
