import { AppLink } from '../components/ui/AppLink'
import { EmptyState } from '../components/ui/States'
import { usePageTitle } from '../state/usePageTitle'

export function NotFoundPage() {
  usePageTitle('Page not found')
  return (
    <EmptyState title="Page not found">
      <AppLink to="/" className="font-medium text-teal-700 hover:underline">
        Back to the overview
      </AppLink>
    </EmptyState>
  )
}
