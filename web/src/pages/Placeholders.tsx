// Temporary pages for routes built in later phases (models: phase 5).
import { AppLink } from '../components/ui/AppLink'
import { EmptyState } from '../components/ui/States'

export function ModelsPage() {
  return <EmptyState title="Models">The model comparison page is coming in a later build phase.</EmptyState>
}

export function NotFoundPage() {
  return (
    <EmptyState title="Page not found">
      <AppLink to="/" className="font-medium text-teal-700 hover:underline">
        Back to the overview
      </AppLink>
    </EmptyState>
  )
}
