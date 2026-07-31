import type { ReactNode } from 'react'
import { createHashRouter, Link, type RouteObject } from 'react-router-dom'
import { AppLayout } from '@/app/layout/AppLayout'
import { allNavItems } from '@/app/nav'
import { PlaceholderPage } from '@/components/PlaceholderPage'
import { Button } from '@/components/ui/button'
import { KanaPage } from '@/features/kana'
import { KanjiPage } from '@/features/kanji'
import { VocabPage } from '@/features/vocab'
import { GrammarPage } from '@/features/grammar'
import { ReadingPage } from '@/features/reading'
import { ListeningPage } from '@/features/listening'
import { EverydayPage } from '@/features/everyday'
import { DashboardPage } from '@/features/dashboard'
import { StatsPage } from '@/features/stats'
import { ReviewPage } from '@/features/review'
import { JlptHubPage, JlptLevelPage } from '@/features/jlpt'
import { SettingsPage } from '@/features/settings'
import { JLPT_LEVELS } from '@/schemas'

// Implemented feature pages, keyed by route path. Each feature milestone adds its
// entries here; every other nav route falls back to a placeholder. Hash mode keeps
// deep links working on GitHub Pages without a server-side rewrite.
const IMPLEMENTED: Record<string, ReactNode> = {
  '/': <DashboardPage />,
  '/hiragana': <KanaPage type="hiragana" />,
  '/katakana': <KanaPage type="katakana" />,
  '/kanji': <KanjiPage />,
  '/vocab': <VocabPage />,
  '/grammar': <GrammarPage />,
  '/reading': <ReadingPage />,
  '/listening': <ListeningPage />,
  '/everyday': <EverydayPage />,
  '/jlpt': <JlptHubPage />,
  '/review': <ReviewPage />,
  '/stats': <StatsPage />,
  '/settings': <SettingsPage />,
  // Per-level JLPT pages (paths match the nav entries /jlpt/n5 … /jlpt/n1).
  ...Object.fromEntries(
    JLPT_LEVELS.map((level) => [`/jlpt/${level.toLowerCase()}`, <JlptLevelPage level={level} />]),
  ),
}

const featureRoutes: RouteObject[] = allNavItems.map((item) => {
  const element = IMPLEMENTED[item.to] ?? <PlaceholderPage title={item.label} jp={item.jp} />
  return item.end ? { index: true, element } : { path: item.to.replace(/^\//, ''), element }
})

function NotFound() {
  return (
    <section className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
      <p className="font-jp text-6xl font-bold text-muted-foreground">迷子</p>
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-sm text-muted-foreground">
        That page doesn&apos;t exist yet. Let&apos;s get you back on track.
      </p>
      <Button asChild>
        <Link to="/">Go to dashboard</Link>
      </Button>
    </section>
  )
}

export const router = createHashRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [...featureRoutes, { path: '*', element: <NotFound /> }],
  },
])
