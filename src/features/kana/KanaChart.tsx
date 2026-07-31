import type { Kana, StudyStatus } from '@/schemas'
import { cn } from '@/lib/utils'
import { groupKanaForChart } from './kana-utils'

interface KanaChartProps {
  kana: Kana[]
  statusById: Map<string, StudyStatus>
  onSelect: (kana: Kana) => void
}

const STATUS_RING: Record<StudyStatus, string> = {
  new: 'border-border',
  learning: 'border-amber-400 dark:border-amber-500',
  known: 'border-emerald-500',
}

function KanaCell({
  kana,
  status,
  onSelect,
}: {
  kana: Kana
  status: StudyStatus
  onSelect: (k: Kana) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(kana)}
      className={cn(
        'flex aspect-square flex-col items-center justify-center rounded-md border-2 bg-card transition-colors',
        'hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        STATUS_RING[status],
      )}
      aria-label={`${kana.kana}, romaji ${kana.romaji}${status !== 'new' ? `, ${status}` : ''}`}
    >
      <span className="font-jp text-xl leading-none sm:text-2xl">{kana.kana}</span>
      <span className="mt-0.5 text-[10px] text-muted-foreground sm:text-xs">{kana.romaji}</span>
    </button>
  )
}

/** Traditional vowel-aligned kana table, grouped by variant, with mastery rings. */
export function KanaChart({ kana, statusById, onSelect }: KanaChartProps) {
  const groups = groupKanaForChart(kana)

  return (
    <div className="flex flex-col gap-8">
      {groups.map((group) => (
        <section key={group.variant} aria-label={group.label}>
          <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{group.label}</h2>
          <div className="flex flex-col gap-1 sm:gap-2">
            {group.rows.map((row, ri) => (
              <div
                key={ri}
                className="grid gap-1 sm:gap-2"
                style={{ gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))` }}
              >
                {row.map((cell, ci) =>
                  cell ? (
                    <KanaCell
                      key={cell.id}
                      kana={cell}
                      status={statusById.get(cell.id) ?? 'new'}
                      onSelect={onSelect}
                    />
                  ) : (
                    <div key={ci} aria-hidden />
                  ),
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
