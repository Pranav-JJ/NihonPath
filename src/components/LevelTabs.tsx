import { JLPT_LEVELS, type JlptLevel } from '@/schemas'
import { Button } from '@/components/ui/button'

interface LevelTabsProps {
  value: JlptLevel
  onChange: (level: JlptLevel) => void
}

/** N5→N1 segmented selector, shared by kanji / vocab / grammar / JLPT pages. */
export function LevelTabs({ value, onChange }: LevelTabsProps) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-md border p-0.5" role="tablist" aria-label="JLPT level">
      {JLPT_LEVELS.map((level) => (
        <Button
          key={level}
          role="tab"
          aria-selected={value === level}
          size="sm"
          variant={value === level ? 'secondary' : 'ghost'}
          onClick={() => onChange(level)}
        >
          {level}
        </Button>
      ))}
    </div>
  )
}
