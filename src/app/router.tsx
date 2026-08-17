import { lazy, type ReactNode } from 'react'
import { createHashRouter, Link, type RouteObject } from 'react-router-dom'
import { AppLayout } from '@/app/layout/AppLayout'
import { allNavItems } from '@/app/nav'
import { PlaceholderPage } from '@/components/PlaceholderPage'
import { Button } from '@/components/ui/button'
import { JLPT_LEVELS } from '@/schemas'

// Feature pages are lazy-loaded so each becomes its own chunk — the initial
// bundle stays small and sections load on demand (AppLayout wraps <Outlet> in
// Suspense). Hash mode keeps deep links working on GitHub Pages.
const DashboardPage = lazy(() => import('@/features/dashboard').then((m) => ({ default: m.DashboardPage })))
const KanaPage = lazy(() => import('@/features/kana').then((m) => ({ default: m.KanaPage })))
const KanjiPage = lazy(() => import('@/features/kanji').then((m) => ({ default: m.KanjiPage })))
const VocabPage = lazy(() => import('@/features/vocab').then((m) => ({ default: m.VocabPage })))
const GrammarPage = lazy(() => import('@/features/grammar').then((m) => ({ default: m.GrammarPage })))
const ReadingPage = lazy(() => import('@/features/reading').then((m) => ({ default: m.ReadingPage })))
const ListeningPage = lazy(() => import('@/features/listening').then((m) => ({ default: m.ListeningPage })))
const EverydayPage = lazy(() => import('@/features/everyday').then((m) => ({ default: m.EverydayPage })))
const ReviewPage = lazy(() => import('@/features/review').then((m) => ({ default: m.ReviewPage })))
const StatsPage = lazy(() => import('@/features/stats').then((m) => ({ default: m.StatsPage })))
const SettingsPage = lazy(() => import('@/features/settings').then((m) => ({ default: m.SettingsPage })))
const AboutPage = lazy(() => import('@/features/about').then((m) => ({ default: m.AboutPage })))
const JlptHubPage = lazy(() => import('@/features/jlpt').then((m) => ({ default: m.JlptHubPage })))
const JlptLevelPage = lazy(() => import('@/features/jlpt').then((m) => ({ default: m.JlptLevelPage })))
const TranslatePage = lazy(() =>
  import('@/features/translate').then((m) => ({ default: m.TranslatePage })),
)
// Hidden spike (not in nav): #/speak-spike
const SpeakSpikePage = lazy(() =>
  import('@/features/speak/SpeakSpikePage').then((m) => ({ default: m.SpeakSpikePage })),
)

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
  '/about': <AboutPage />,
  '/translate': <TranslatePage />,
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
    children: [
      ...featureRoutes,
      { path: 'speak-spike', element: <SpeakSpikePage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])
