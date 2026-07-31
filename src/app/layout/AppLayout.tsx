import { Suspense, useEffect, useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { ModeToggle } from '@/components/mode-toggle'
import { SidebarNav } from './SidebarNav'

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2 font-bold">
      <span
        aria-hidden
        className="grid h-8 w-8 place-items-center rounded-md bg-primary font-jp text-primary-foreground"
      >
        あ
      </span>
      <span className="leading-tight">Japanese Learning Hub</span>
    </Link>
  )
}

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  // Close the mobile drawer and reset scroll whenever the route changes.
  useEffect(() => {
    setMobileOpen(false)
    document.getElementById('main-content')?.scrollTo({ top: 0 })
  }, [location.pathname])

  return (
    <div className="flex min-h-full flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center gap-2 border-b bg-background/95 px-4 py-2 backdrop-blur md:hidden">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open navigation menu">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 overflow-y-auto">
            <SheetHeader className="mb-4 text-left">
              <SheetTitle>
                <Brand />
              </SheetTitle>
            </SheetHeader>
            <SidebarNav onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>
        <div className="flex-1 text-sm font-semibold">Japanese Learning Hub</div>
        <ModeToggle />
      </header>

      <div className="flex flex-1">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-r bg-background md:flex">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <Brand />
            <ModeToggle />
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <SidebarNav />
          </div>
        </aside>

        {/* Main content */}
        <main
          id="main-content"
          className="h-[calc(100vh-3rem)] flex-1 overflow-y-auto md:h-screen"
        >
          <div className="container py-6">
            <Suspense
              fallback={
                <div className="py-16 text-center text-sm text-muted-foreground">Loading…</div>
              }
            >
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  )
}
