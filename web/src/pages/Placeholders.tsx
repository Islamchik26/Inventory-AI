// Temporary pages for routes built in later phases (store: phase 3, item: phase 4, models: phase 5).
import { useParams } from 'react-router'
import { AppLink } from '../components/ui/AppLink'
import { EmptyState } from '../components/ui/States'

export function StorePage() {
  const { storeId } = useParams()
  return <EmptyState title={`Store ${storeId}`}>The store page is coming in the next build phase.</EmptyState>
}

export function ItemPage() {
  const { storeId, itemId } = useParams()
  return <EmptyState title={`${itemId} in ${storeId}`}>The item page is coming in a later build phase.</EmptyState>
}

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
