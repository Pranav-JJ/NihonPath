import { createHashRouter, Link, type RouteObject } from 'react-router-dom'
import { AppLayout } from '@/app/layout/AppLayout'
import { allNavItems } from '@/app/nav'
import { PlaceholderPage } from '@/components/PlaceholderPage'
import { Button } from '@/components/ui/button'

// Every navigable route currently renders a placeholder; feature milestones (M8+)
// replace individual `element`s with the real pages. Hash mode keeps deep links
// working on GitHub Pages without a server-side rewrite.
const featureRoutes: RouteObject[] = allNavItems.map((item) =>
  item.end
    ? { index: true, element: <PlaceholderPage title={item.label} jp={item.jp} /> }
    : {
        path: item.to.replace(/^\//, ''),
        element: <PlaceholderPage title={item.label} jp={item.jp} />,
      },
)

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
