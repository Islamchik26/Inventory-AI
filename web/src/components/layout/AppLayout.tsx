import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { useData } from '../../data/DataContext'
import { InventoryProvider } from '../../state/InventoryContext'
import { Header } from './Header'
import { categoryLabel, stateLabel } from '../../lib/labels'

export function AppLayout() {
  const { meta } = useData()
  const { pathname } = useLocation()

  // New page: start at the top (changing a control keeps the scroll position).
  // Braces matter: an effect may only return a cleanup function, and newer browsers return a Promise from scrollTo.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <InventoryProvider>
      <div className="min-h-screen">
        <Header />
        <main className="mx-auto max-w-7xl px-6 py-6">
          <Suspense
            fallback={
              <div className="flex justify-center py-24" role="status" aria-label="Loading page">
                <span className="h-6 w-6 animate-spin rounded-full border-2 border-slate-200 border-t-teal-600" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
        <footer className="mx-auto max-w-7xl px-6 pb-8 pt-2 text-xs text-slate-400">
          Team Gentlewomen · M5 Walmart data, {stateLabel(meta.state)} · {categoryLabel(meta.category)} · top {meta.nItems} items × {meta.stores.length} stores · stock levels are
          simulated
        </footer>
      </div>
    </InventoryProvider>
  )
}
