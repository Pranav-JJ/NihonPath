import { Check } from 'lucide-react'
import type { Kana, StrokeMap, StudyStatus } from '@/schemas'
import { loadStrokes, useContent } from '@/lib/content'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { SpeakButton } from '@/components/japanese/SpeakButton'
import { StrokeOrderDiagram } from '@/components/japanese/StrokeOrderDiagram'

interface KanaDetailDialogProps {
  kana: Kana | null
  status: StudyStatus
  onOpenChange: (open: boolean) => void
  onMarkKnown: (kana: Kana) => void
}

const VARIANT_LABEL: Record<Kana['variant'], string> = {
  base: 'Gojūon',
  dakuten: 'Dakuten (voiced)',
  handakuten: 'Handakuten (half-voiced)',
  yoon: 'Yōon (contracted)',
}

/** Detail modal for a single kana: large glyph, romaji, TTS, and mark-as-known. */
export function KanaDetailDialog({ kana, status, onOpenChange, onMarkKnown }: KanaDetailDialogProps) {
  // Stroke data is loaded per syllabary and cached; combos (yōon) simply have none.
  const { data: strokes } = useContent(
    () => (kana ? loadStrokes(kana.type) : Promise.resolve<StrokeMap>({})),
    [kana?.type],
  )
  const paths = kana ? (strokes?.[kana.kana] ?? []) : []

  return (
    <Dialog open={kana !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        {kana && (
          <>
            <DialogHeader>
              <DialogTitle className="sr-only">
                {kana.kana} ({kana.romaji})
              </DialogTitle>
              <DialogDescription className="sr-only">
                Kana detail and pronunciation
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col items-center gap-3 py-2">
              <span className="font-jp text-8xl leading-none">{kana.kana}</span>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-semibold">{kana.romaji}</span>
                <SpeakButton text={kana.kana} size="icon" variant="outline" />
              </div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">
                {VARIANT_LABEL[kana.variant]}
              </p>
              {paths.length > 0 && <StrokeOrderDiagram paths={paths} />}
            </div>

            <Button
              variant={status === 'known' ? 'secondary' : 'default'}
              onClick={() => onMarkKnown(kana)}
              className="w-full"
            >
              <Check /> {status === 'known' ? 'Marked as known' : 'Mark as known'}
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
