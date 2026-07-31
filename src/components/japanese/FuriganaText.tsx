import type { FuriganaSegment } from '@/schemas'
import { cn } from '@/lib/utils'

interface FuriganaTextProps {
  segments: FuriganaSegment[]
  /** When false, readings are hidden (ruby renders as plain base text). */
  showFurigana?: boolean
  className?: string
}

/** Renders Japanese text with optional furigana above kanji using <ruby>. */
export function FuriganaText({ segments, showFurigana = true, className }: FuriganaTextProps) {
  return (
    <span className={cn('font-jp', className)}>
      {segments.map((seg, i) =>
        seg.reading && showFurigana ? (
          <ruby key={i}>
            {seg.text}
            <rt>{seg.reading}</rt>
          </ruby>
        ) : (
          <span key={i}>{seg.text}</span>
        ),
      )}
    </span>
  )
}
