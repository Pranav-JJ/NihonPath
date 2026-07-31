import type { Rating } from '@/schemas'
import { Button } from '@/components/ui/button'

const BUTTONS: { rating: Rating; label: string; className: string }[] = [
  { rating: 'again', label: 'Again', className: 'border-destructive text-destructive' },
  { rating: 'hard', label: 'Hard', className: 'border-amber-500 text-amber-600 dark:text-amber-400' },
  { rating: 'good', label: 'Good', className: 'border-emerald-500 text-emerald-600 dark:text-emerald-400' },
  { rating: 'easy', label: 'Easy', className: 'border-sky-500 text-sky-600 dark:text-sky-400' },
]

/** The four FSRS self-grade buttons, shared by flashcard drills and the review queue. */
export function GradeButtons({ onGrade }: { onGrade: (rating: Rating) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {BUTTONS.map((b) => (
        <Button key={b.rating} variant="outline" className={b.className} onClick={() => onGrade(b.rating)}>
          {b.label}
        </Button>
      ))}
    </div>
  )
}
