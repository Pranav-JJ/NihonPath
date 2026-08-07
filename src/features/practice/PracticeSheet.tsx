import { Printer, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

export interface PracticeCharacter {
  char: string
  reading?: string
  meaning?: string
}

interface PracticeSheetProps {
  title: string
  characters: PracticeCharacter[]
  onClose: () => void
}

const CELLS_PER_ROW = 10
const TRACE_CELLS = 2

/** One genkōyōshi square with faint centre guides and an optional trace glyph. */
function Square({ ghost }: { ghost?: string }) {
  return (
    <div className="relative h-[14mm] w-[14mm] shrink-0 border border-gray-400">
      <div className="absolute left-1/2 top-0 h-full border-l border-dashed border-gray-200" />
      <div className="absolute top-1/2 left-0 w-full border-t border-dashed border-gray-200" />
      {ghost && (
        <span className="absolute inset-0 grid place-items-center font-jp text-[10mm] leading-none text-gray-300">
          {ghost}
        </span>
      )}
    </div>
  )
}

/**
 * Full-screen, print-optimised handwriting practice sheet. Print CSS (index.css)
 * isolates `.print-sheet` so only the grid reaches the paper / PDF.
 */
export function PracticeSheet({ title, characters, onClose }: PracticeSheetProps) {
  return (
    <div className="print-sheet fixed inset-0 z-[100] overflow-auto bg-white text-black">
      <div className="print-hide sticky top-0 flex items-center justify-between border-b bg-white px-4 py-3">
        <h2 className="font-semibold">{title} — practice sheet</h2>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => window.print()}>
            <Printer /> Print / Save PDF
          </Button>
          <Button size="sm" variant="outline" onClick={onClose}>
            <X /> Close
          </Button>
        </div>
      </div>

      <div className="mx-auto max-w-[190mm] p-6">
        <h1 className="mb-1 text-xl font-bold">{title}</h1>
        <p className="print-hide mb-4 text-sm text-gray-500">
          Trace the light characters, then keep writing in the empty squares. Use your browser's
          print dialog to save as PDF or print on paper.
        </p>
        <div className="flex flex-col gap-2">
          {characters.map((c) => (
            <div key={c.char} className="flex items-center gap-2 break-inside-avoid">
              <div className="w-[26mm] shrink-0 pr-2 text-right">
                <div className="font-jp text-3xl leading-none">{c.char}</div>
                {c.reading && <div className="mt-0.5 font-jp text-xs text-gray-600">{c.reading}</div>}
                {c.meaning && <div className="line-clamp-1 text-[10px] text-gray-500">{c.meaning}</div>}
              </div>
              <div className="flex gap-1">
                {Array.from({ length: CELLS_PER_ROW }).map((_, i) => (
                  <Square key={i} ghost={i < TRACE_CELLS ? c.char : undefined} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
