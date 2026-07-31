import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Flame, Layers, Target } from 'lucide-react'
import type { StudyItemType } from '@/schemas'
import { progressRepo, statsRepo } from '@/lib/db'
import { reviewService } from '@/lib/srs'
import { useSettingsStore } from '@/stores/settings-store'
import { computeStreak } from '@/features/stats'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

const SECTIONS: { type: StudyItemType; label: string; to: string; jp: string }[] = [
  { type: 'kana', label: 'Kana', to: '/hiragana', jp: 'かな' },
  { type: 'kanji', label: 'Kanji', to: '/kanji', jp: '漢字' },
  { type: 'vocab', label: 'Vocabulary', to: '/vocab', jp: '単語' },
  { type: 'grammar', label: 'Grammar', to: '/grammar', jp: '文法' },
]

interface DashboardData {
  due: number
  streak: number
  studiedToday: number
  known: Record<string, number>
}

export function DashboardPage() {
  const dailyGoal = useSettingsStore((s) => s.dailyGoal)
  const [data, setData] = useState<DashboardData | null>(null)

  useEffect(() => {
    void (async () => {
      const [due, days, today] = await Promise.all([
        reviewService.countDue(),
        statsRepo.getAllDays(),
        statsRepo.getDay(),
      ])
      const known: Record<string, number> = {}
      for (const s of SECTIONS) known[s.type] = (await progressRepo.getStatusCounts(s.type)).known
      setData({ due, streak: computeStreak(days), studiedToday: today?.studied ?? 0, known })
    })()
  }, [])

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">
          ようこそ <span className="text-muted-foreground">— Welcome back</span>
        </h1>
        <p className="text-sm text-muted-foreground">Your Japanese, one review at a time.</p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <Layers className="h-8 w-8 text-primary" />
            <div className="flex-1">
              <p className="text-2xl font-bold">{data?.due ?? '–'}</p>
              <p className="text-xs text-muted-foreground">reviews due</p>
            </div>
            <Button asChild size="sm" disabled={!data?.due}>
              <Link to="/review">
                Review <ArrowRight />
              </Link>
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <Flame className="h-8 w-8 text-amber-500" />
            <div>
              <p className="text-2xl font-bold">{data?.streak ?? '–'}</p>
              <p className="text-xs text-muted-foreground">day streak</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <Target className="h-8 w-8 text-emerald-500" />
            <div>
              <p className="text-2xl font-bold">
                {data?.studiedToday ?? '–'}
                <span className="text-base font-normal text-muted-foreground"> / {dailyGoal}</span>
              </p>
              <p className="text-xs text-muted-foreground">studied today</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Keep learning
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {SECTIONS.map((s) => (
            <Link
              key={s.type}
              to={s.to}
              className="flex items-center justify-between rounded-lg border bg-card p-4 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div>
                <p className="font-semibold">
                  {s.label} <span className="font-jp text-muted-foreground">{s.jp}</span>
                </p>
                <p className="text-xs text-muted-foreground">{data?.known[s.type] ?? 0} known</p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
