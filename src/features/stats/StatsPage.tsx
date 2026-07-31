import { useEffect, useState } from 'react'
import type { DailyStat, StudyItemType } from '@/schemas'
import { progressRepo, statsRepo } from '@/lib/db'
import { Card, CardContent } from '@/components/ui/card'
import { computeStreak, computeTotals } from './stats-utils'

const TYPES: { type: StudyItemType; label: string }[] = [
  { type: 'kana', label: 'Kana' },
  { type: 'kanji', label: 'Kanji' },
  { type: 'vocab', label: 'Vocab' },
  { type: 'grammar', label: 'Grammar' },
]

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-1 p-4">
        <span className="text-2xl font-bold">{value}</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </CardContent>
    </Card>
  )
}

export function StatsPage() {
  const [days, setDays] = useState<DailyStat[]>([])
  const [known, setKnown] = useState<Record<string, number>>({})

  useEffect(() => {
    void (async () => {
      setDays(await statsRepo.getAllDays())
      const counts: Record<string, number> = {}
      for (const { type } of TYPES) counts[type] = (await progressRepo.getStatusCounts(type)).known
      setKnown(counts)
    })()
  }, [])

  const streak = computeStreak(days)
  const totals = computeTotals(days)
  const recent = days.slice(-14)
  const maxStudied = Math.max(1, ...recent.map((d) => d.studied))

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">
          Stats <span className="font-jp text-muted-foreground">統計</span>
        </h1>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="Day streak" value={`${streak}🔥`} />
        <Tile label="Total reviews" value={totals.reviews} />
        <Tile label="Cards studied" value={totals.studied} />
        <Tile label="Accuracy" value={`${Math.round(totals.accuracy * 100)}%`} />
      </div>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Known items
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {TYPES.map((t) => (
            <Tile key={t.type} label={t.label} value={known[t.type] ?? 0} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Last 14 days
        </h2>
        {recent.length === 0 ? (
          <p className="text-sm text-muted-foreground">No study activity recorded yet.</p>
        ) : (
          <div className="flex h-28 items-end gap-1">
            {recent.map((d) => (
              <div
                key={d.date}
                className="flex-1 rounded-t bg-primary/80"
                style={{ height: `${(d.studied / maxStudied) * 100}%` }}
                title={`${d.date}: ${d.studied} studied`}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
