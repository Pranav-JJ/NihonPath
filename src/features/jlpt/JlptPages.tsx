import { Link } from 'react-router-dom'
import { ArrowRight, GraduationCap } from 'lucide-react'
import { JLPT_LEVELS, type JlptLevel } from '@/schemas'
import { loadManifest, useContent, type ContentManifest } from '@/lib/content'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

const LEVEL_BLURB: Record<JlptLevel, string> = {
  N5: 'Absolute beginner — basic kana, kanji, and everyday phrases.',
  N4: 'Basic — simple conversations and ~300 kanji.',
  N3: 'Intermediate — bridge to everyday fluency.',
  N2: 'Upper-intermediate — newspapers and nuanced grammar.',
  N1: 'Advanced — abstract, academic, and native material.',
}

function levelCounts(manifest: ContentManifest | undefined, level: JlptLevel) {
  return {
    kanji: manifest?.kanji?.[level]?.count ?? 0,
    vocab: manifest?.vocab?.[level]?.count ?? 0,
    grammar: manifest?.grammar?.[level]?.count ?? 0,
  }
}

const Disclaimer = () => (
  <p className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-muted-foreground">
    JLPT level groupings are <strong>unofficial estimates</strong>. The JLPT organizers have not
    published official vocabulary or kanji lists since 2010.
  </p>
)

export function JlptHubPage() {
  const { data: manifest } = useContent(() => loadManifest(), [])

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-center gap-3">
        <GraduationCap className="h-7 w-7 text-primary" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight">JLPT Prep</h1>
          <p className="text-sm text-muted-foreground">Study tracks for N5 through N1</p>
        </div>
      </header>

      <Disclaimer />

      <div className="grid gap-3 sm:grid-cols-2">
        {JLPT_LEVELS.map((level) => {
          const c = levelCounts(manifest, level)
          const total = c.kanji + c.vocab + c.grammar
          return (
            <Link
              key={level}
              to={`/jlpt/${level.toLowerCase()}`}
              className="rounded-lg border bg-card p-4 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold">{level}</span>
                <span className="text-xs text-muted-foreground">
                  {total > 0 ? `${total} items` : 'coming soon'}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{LEVEL_BLURB[level]}</p>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

export function JlptLevelPage({ level }: { level: JlptLevel }) {
  const { data: manifest } = useContent(() => loadManifest(), [])
  const c = levelCounts(manifest, level)

  const tracks: { label: string; count: number; to: string }[] = [
    { label: 'Kanji', count: c.kanji, to: '/kanji' },
    { label: 'Vocabulary', count: c.vocab, to: '/vocab' },
    { label: 'Grammar', count: c.grammar, to: '/grammar' },
  ]

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">JLPT {level}</h1>
          <p className="text-sm text-muted-foreground">{LEVEL_BLURB[level]}</p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/jlpt">All levels</Link>
        </Button>
      </header>

      <Disclaimer />

      <div className="grid gap-3 sm:grid-cols-3">
        {tracks.map((t) => (
          <Card key={t.label}>
            <CardContent className="flex flex-col gap-2 p-4">
              <span className="text-2xl font-bold">{t.count}</span>
              <span className="text-xs text-muted-foreground">{t.label} items</span>
              <Button asChild size="sm" variant="secondary" disabled={t.count === 0}>
                <Link to={t.to}>
                  Study <ArrowRight />
                </Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Button asChild className="self-start">
        <Link to="/review">Start review session</Link>
      </Button>
    </div>
  )
}
