import { Construction } from 'lucide-react'

interface PlaceholderPageProps {
  title: string
  jp?: string
  /** Short note about what will live here; defaults to a generic message. */
  description?: string
}

/**
 * Temporary page used by routes whose feature milestone hasn't landed yet.
 * Each feature milestone (M8+) swaps its route's element for the real page.
 */
export function PlaceholderPage({ title, jp, description }: PlaceholderPageProps) {
  return (
    <section className="mx-auto flex max-w-2xl flex-col items-center gap-4 py-16 text-center">
      <div className="rounded-full bg-muted p-4 text-muted-foreground">
        <Construction className="h-8 w-8" aria-hidden />
      </div>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          {title}
          {jp ? <span className="ml-2 font-jp text-muted-foreground">{jp}</span> : null}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {description ?? 'This section is under construction and arrives in an upcoming milestone.'}
        </p>
      </div>
    </section>
  )
}
