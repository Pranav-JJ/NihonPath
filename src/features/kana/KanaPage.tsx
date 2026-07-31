import { useCallback, useEffect, useState } from 'react'
import type { Kana, KanaType, StudyStatus } from '@/schemas'
import { loadKana, useContent } from '@/lib/content'
import { progressRepo } from '@/lib/db'
import { Button } from '@/components/ui/button'
import { KanaChart } from './KanaChart'
import { KanaDetailDialog } from './KanaDetailDialog'
import { KanaDrill } from './KanaDrill'

const META: Record<KanaType, { title: string; jp: string }> = {
  hiragana: { title: 'Hiragana', jp: 'ひらがな' },
  katakana: { title: 'Katakana', jp: 'カタカナ' },
}

export function KanaPage({ type }: { type: KanaType }) {
  const { data: kana, loading, error } = useContent(() => loadKana(type), [type])
  const [view, setView] = useState<'chart' | 'practice'>('chart')
  const [selected, setSelected] = useState<Kana | null>(null)
  const [statusById, setStatusById] = useState<Map<string, StudyStatus>>(new Map())

  const refreshProgress = useCallback(async () => {
    const records = await progressRepo.getProgressForType('kana')
    const map = new Map<string, StudyStatus>()
    for (const r of records) if (r.id.startsWith(`${type}-`)) map.set(r.id, r.status)
    setStatusById(map)
  }, [type])

  // Refresh on mount, on syllabary change, and whenever we return to the chart.
  useEffect(() => {
    void refreshProgress()
  }, [refreshProgress, view])

  const meta = META[type]
  const total = kana?.length ?? 0
  const learned = [...statusById.values()].filter((s) => s === 'known').length

  const markKnown = async (k: Kana) => {
    await progressRepo.setStatus('kana', k.id, 'known')
    setSelected(null)
    void refreshProgress()
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {meta.title} <span className="font-jp text-muted-foreground">{meta.jp}</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            {learned} / {total} learned
          </p>
        </div>
        <div className="inline-flex rounded-md border p-0.5">
          <Button
            size="sm"
            variant={view === 'chart' ? 'secondary' : 'ghost'}
            onClick={() => setView('chart')}
          >
            Chart
          </Button>
          <Button
            size="sm"
            variant={view === 'practice' ? 'secondary' : 'ghost'}
            onClick={() => setView('practice')}
          >
            Practice
          </Button>
        </div>
      </header>

      {loading && <p className="text-sm text-muted-foreground">Loading {meta.title}…</p>}
      {error && (
        <p className="text-sm text-destructive">Failed to load {meta.title}: {error.message}</p>
      )}

      {kana && view === 'chart' && (
        <>
          <KanaChart kana={kana} statusById={statusById} onSelect={setSelected} />
          <KanaDetailDialog
            kana={selected}
            status={selected ? (statusById.get(selected.id) ?? 'new') : 'new'}
            onOpenChange={(open) => !open && setSelected(null)}
            onMarkKnown={markKnown}
          />
        </>
      )}

      {kana && view === 'practice' && <KanaDrill kana={kana} onExit={() => setView('chart')} />}
    </div>
  )
}
