import { lazy } from 'react'
import { createBrowserRouter, RouterProvider, useRouteError } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import { ErrorPanel, LoadingScreen } from './components/ui/States'
import { DataProvider } from './data/DataContext'
import { ThemeProvider } from './state/ThemeContext'
import { OverviewPage } from './pages/OverviewPage'
import { NotFoundPage } from './pages/NotFoundPage'

// The overview is the landing page; the others load on first visit.
const StorePage = lazy(() => import('./pages/StorePage').then((m) => ({ default: m.StorePage })))
const ItemPage = lazy(() => import('./pages/ItemPage').then((m) => ({ default: m.ItemPage })))
const ModelsPage = lazy(() => import('./pages/ModelsPage').then((m) => ({ default: m.ModelsPage })))

function RouteError() {
  const error = useRouteError()
  return (
    <ErrorPanel title="Something went wrong on this page">
      <p>{error instanceof Error ? error.message : String(error)}</p>
      <a href="/" className="mt-3 inline-block font-medium underline">
        Back to the overview
      </a>
    </ErrorPanel>
  )
}

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <OverviewPage /> },
      { path: 'store/:storeId', element: <StorePage /> },
      { path: 'store/:storeId/item/:itemId', element: <ItemPage /> },
      { path: 'models', element: <ModelsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

export default function App() {
  return (
    <ThemeProvider>
      <DataProvider
        fallback={(state) =>
          state.status === 'error' ? (
            <ErrorPanel title="Could not load the data">
              <p>{state.error}</p>
            </ErrorPanel>
          ) : (
            <LoadingScreen />
          )
        }
      >
        <RouterProvider router={router} />
      </DataProvider>
    </ThemeProvider>
  )
}
