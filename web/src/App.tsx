import { createBrowserRouter, RouterProvider, useRouteError } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import { ErrorPanel, LoadingScreen } from './components/ui/States'
import { DataProvider } from './data/DataContext'
import { OverviewPage } from './pages/OverviewPage'
import { ItemPage } from './pages/ItemPage'
import { ModelsPage, NotFoundPage } from './pages/Placeholders'
import { StorePage } from './pages/StorePage'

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
  )
}
