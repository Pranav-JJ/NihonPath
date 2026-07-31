import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, RotateCcw } from 'lucide-react'
import type { Kana } from '@/schemas'
import { reviewService } from '@/lib/srs'
import { useSession } from '@/features/review/use-session'
import { useSettingsStore } from '@/stores/settings-store'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { SpeakButton } from '@/components/japanese/SpeakButton'
import { cn, shuffle } from '@/lib/utils'
import { buildRomajiChoices } from './kana-utils'

const SESSION_SIZES = [10, 20, 40] as const

interface KanaDrillProps {
  kana: Kana[]
  onExit: () => void
}

/** Config gate → runner. Keeps the session hook mounted with a stable item list. */
export function KanaDrill({ kana, onExit }: KanaDrillProps) {
  const [items, setItems] = useState<Kana[] | null>(null)

  if (items) {
    return (
      <KanaDrillRunner
        items={items}
        allKana={kana}
        onRestart={() => setItems(null)}
        onExit={onExit}
      />
    )
  }

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
        <p className="text-sm text-muted-foreground">
          Recognition drill — see the kana, choose its romaji. Answers feed your review queue.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {SESSION_SIZES.filter((n) => n <= kana.length).map((n) => (
            <Button key={n} onClick={() => setItems(shuffle(kana).slice(0, n))}>
              {n} questions
            </Button>
          ))}
          <Button variant="outline" onClick={() => setItems(shuffle(kana))}>
            All {kana.length}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function KanaDrillRunner({
  items,
  allKana,
  onRestart,
  onExit,
}: {
  items: Kana[]
  allKana: Kana[]
  onRestart: () => void
  onExit: () => void
}) {
  const dailyGoal = useSettingsStore((s) => s.dailyGoal)
  const { current, index, total, done, summary, submit } = useSession(items, {
    getKey: (k) => k.id,
    onGrade: async (k, rating) => {
      const card = await reviewService.ensureCard('kana', k.id)
      await reviewService.gradeCard(card, rating, dailyGoal)
    },
  })

  const [answered, setAnswered] = useState<string | null>(null)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const choices = useMemo(() => (current ? buildRomajiChoices(allKana, current) : []), [current?.id])
  useEffect(() => setAnswered(null), [current?.id])

  if (done || !current) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-lg font-semibold">Session complete 🎉</p>
          <p className="text-4xl font-bold">
            {summary.correct}/{summary.total}
          </p>
          <p className="text-sm text-muted-foreground">
            {Math.round(summary.accuracy * 100)}% correct
          </p>
          <div className="flex gap-2">
            <Button onClick={onRestart}>
              <RotateCcw /> New session
            </Button>
            <Button variant="outline" onClick={onExit}>
              Back to chart
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  const correctRomaji = current.romaji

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
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${(index / total) * 100}%` }}
          />
        </div>
      </div>

      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-10">
          <span className="font-jp text-7xl leading-none">{current.kana}</span>
          <SpeakButton text={current.kana} size="icon" variant="outline" />
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        {choices.map((choice) => {
          const isCorrect = choice === correctRomaji
          const isChosen = choice === answered
          return (
            <Button
              key={choice}
              variant="outline"
              size="lg"
              disabled={answered !== null}
              onClick={() => setAnswered(choice)}
              className={cn(
                'h-14 text-lg',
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
        onClick={() => submit(answered === correctRomaji ? 'good' : 'again', answered === correctRomaji)}
      >
        {index + 1 === total ? 'Finish' : 'Next'} <ArrowRight />
      </Button>
    </div>
  )
}
