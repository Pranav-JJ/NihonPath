import { useState } from 'react'
import { Check, X } from 'lucide-react'
import type { ComprehensionQuestion } from '@/schemas'
import { cn } from '@/lib/utils'

/**
 * Self-checking multiple-choice comprehension quiz, shared by reading &
 * listening. Each question reveals correctness + explanation on answer.
 */
export function ComprehensionQuiz({ questions }: { questions: ComprehensionQuestion[] }) {
  const [answers, setAnswers] = useState<Record<string, number>>({})

  if (questions.length === 0) return null

  const answeredCount = Object.keys(answers).length
  const correctCount = questions.reduce(
    (n, q) => n + (answers[q.id] === q.answerIndex ? 1 : 0),
    0,
  )

  return (
    <section aria-label="Comprehension questions" className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Comprehension
        </h3>
        {answeredCount === questions.length && (
          <span className="text-sm font-medium">
            Score: {correctCount}/{questions.length}
          </span>
        )}
      </div>

      {questions.map((q) => {
        const chosen = answers[q.id]
        const answered = chosen !== undefined
        return (
          <div key={q.id} className="rounded-md border p-4">
            <p className="mb-3 font-medium">{q.prompt}</p>
            <div className="flex flex-col gap-2">
              {q.choices.map((choice, ci) => {
                const isCorrect = ci === q.answerIndex
                const isChosen = ci === chosen
                return (
                  <button
                    key={ci}
                    type="button"
                    disabled={answered}
                    onClick={() => setAnswers((a) => ({ ...a, [q.id]: ci }))}
                    className={cn(
                      'flex items-center justify-between rounded-md border px-3 py-2 text-left text-sm transition-colors',
                      !answered && 'hover:bg-accent',
                      answered && isCorrect && 'border-emerald-500 bg-emerald-500/10',
                      answered && isChosen && !isCorrect && 'border-destructive bg-destructive/10',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    )}
                  >
                    <span>{choice}</span>
                    {answered && isCorrect && <Check className="h-4 w-4 text-emerald-600" />}
                    {answered && isChosen && !isCorrect && (
                      <X className="h-4 w-4 text-destructive" />
                    )}
                  </button>
                )
              })}
            </div>
            {answered && q.explanation && (
              <p className="mt-3 text-sm text-muted-foreground">{q.explanation}</p>
            )}
          </div>
        )
      })}
    </section>
  )
}
