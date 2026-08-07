import { useEffect, useRef } from 'react'
import HanziWriter from 'hanzi-writer'
import { Eye, RotateCcw } from 'lucide-react'
import type { HandwritingChar } from '@/schemas'
import { Button } from '@/components/ui/button'

interface HandwritingPadProps {
  /** The character being practiced (used as hanzi-writer's key). */
  char: string
  data: HandwritingChar
  size?: number
  /** hanzi-writer leniency; higher = more forgiving. */
  leniency?: number
  /** Show a faint outline to trace. */
  showOutline?: boolean
  /** Fired when the character is completed, with the mistake count. */
  onComplete?: (result: { mistakes: number }) => void
}

/**
 * Draw-and-check writing pad. Wraps hanzi-writer's quiz mode: the user draws the
 * character stroke-by-stroke and each stroke is validated (order, direction,
 * shape) with a hint after repeated misses. Data is KanjiVG-derived.
 */
export function HandwritingPad({
  char,
  data,
  size = 300,
  leniency = 1.5,
  showOutline = true,
  onComplete,
}: HandwritingPadProps) {
  const targetRef = useRef<HTMLDivElement>(null)
  const writerRef = useRef<HanziWriter | null>(null)

  useEffect(() => {
    const el = targetRef.current
    if (!el) return
    el.innerHTML = ''

    const writer = HanziWriter.create(el, char, {
      width: size,
      height: size,
      padding: 12,
      showCharacter: false,
      showOutline,
      showHintAfterMisses: 3,
      highlightOnComplete: true,
      drawingWidth: 28,
      outlineColor: '#cbd5e1',
      drawingColor: '#4f46e5',
      highlightColor: '#22c55e',
      // Serve our preloaded data instead of hanzi-writer's default CDN.
      charDataLoader: () => data as unknown as ReturnType<typeof JSON.parse>,
    })
    writerRef.current = writer

    let mistakes = 0
    writer.quiz({
      leniency,
      showHintAfterMisses: 3,
      onMistake: () => {
        mistakes += 1
      },
      onComplete: (summary: { totalMistakes: number }) => {
        onComplete?.({ mistakes: summary.totalMistakes ?? mistakes })
      },
    })

    return () => {
      el.innerHTML = ''
      writerRef.current = null
    }
    // Recreate when the target character, size, or guide options change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [char, data, size, showOutline, leniency])

  const reset = () => {
    const w = writerRef.current
    if (!w) return
    w.hideCharacter()
    w.quiz({ leniency, showHintAfterMisses: 3, onComplete: (s: { totalMistakes: number }) => onComplete?.({ mistakes: s.totalMistakes }) })
  }

  const showMe = () => {
    const w = writerRef.current
    if (!w) return
    w.cancelQuiz?.()
    w.showOutline()
    w.animateCharacter({
      onComplete: () => {
        w.hideCharacter()
        reset()
      },
    })
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={targetRef} className="rounded-md border bg-card" style={{ width: size, height: size }} />
      <div className="flex gap-1">
        <Button size="sm" variant="ghost" onClick={reset}>
          <RotateCcw /> Reset
        </Button>
        <Button size="sm" variant="ghost" onClick={showMe}>
          <Eye /> Show me
        </Button>
      </div>
    </div>
  )
}
