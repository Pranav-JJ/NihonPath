import { useEffect, useState } from 'react'
import { Hash, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface StrokeOrderDiagramProps {
  /** Ordered SVG path `d` strings on a 109×109 canvas (from KanjiVG). */
  paths: string[]
  size?: number
  className?: string
}

const STROKE_MS = 650

/** Parse the starting point of a path's initial M command (for the number label). */
function startPoint(d: string): { x: number; y: number } {
  const m = d.match(/^[Mm]\s*(-?[\d.]+)[ ,]\s*(-?[\d.]+)/)
  return m ? { x: Number(m[1]), y: Number(m[2]) } : { x: 0, y: 0 }
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/**
 * Animated stroke-order diagram. Each stroke draws in sequence; a replay button
 * restarts it and a toggle overlays stroke numbers. Respects reduced-motion by
 * showing the finished character statically.
 */
export function StrokeOrderDiagram({ paths, size = 160, className }: StrokeOrderDiagramProps) {
  const [runId, setRunId] = useState(0)
  const [showNumbers, setShowNumbers] = useState(false)
  const [animate, setAnimate] = useState(!prefersReducedMotion())

  useEffect(() => {
    setAnimate(!prefersReducedMotion())
  }, [])

  if (paths.length === 0) return null

  return (
    <div className={cn('flex flex-col items-center gap-2', className)}>
      <svg
        key={runId}
        viewBox="0 0 109 109"
        width={size}
        height={size}
        className="rounded-md border bg-card"
        role="img"
        aria-label={`Stroke order, ${paths.length} strokes`}
      >
        {/* Faint guide grid */}
        <g stroke="currentColor" strokeWidth="0.5" className="text-muted-foreground/25">
          <line x1="54.5" y1="0" x2="54.5" y2="109" strokeDasharray="4 4" />
          <line x1="0" y1="54.5" x2="109" y2="54.5" strokeDasharray="4 4" />
        </g>
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-foreground"
        >
          {paths.map((d, i) => (
            <path
              key={i}
              d={d}
              pathLength={1}
              style={
                animate
                  ? {
                      strokeDasharray: 1,
                      strokeDashoffset: 1,
                      animation: `jlh-stroke-draw ${STROKE_MS}ms linear forwards`,
                      animationDelay: `${i * STROKE_MS}ms`,
                    }
                  : undefined
              }
            />
          ))}
        </g>
        {showNumbers && (
          <g className="fill-primary" fontSize="7" fontWeight="700">
            {paths.map((d, i) => {
              const { x, y } = startPoint(d)
              return (
                <text key={i} x={x} y={y} dx="-1" dy="-1">
                  {i + 1}
                </text>
              )
            })}
          </g>
        )}
      </svg>
      <div className="flex gap-1">
        {animate && (
          <Button size="sm" variant="ghost" onClick={() => setRunId((n) => n + 1)}>
            <RotateCcw /> Replay
          </Button>
        )}
        <Button
          size="sm"
          variant={showNumbers ? 'secondary' : 'ghost'}
          onClick={() => setShowNumbers((v) => !v)}
          aria-pressed={showNumbers}
        >
          <Hash /> Order
        </Button>
      </div>
    </div>
  )
}
