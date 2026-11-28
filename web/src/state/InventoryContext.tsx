import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { useData } from '../data/DataContext'
import { buildInventoryView, type InventoryView } from '../lib/dashboard'
import { useSettings } from './useSettings'

const InventoryContext = createContext<InventoryView | null>(null)

/** Recomputes recommendations, KPIs and transfers whenever the global controls change. */
export function InventoryProvider({ children }: { children: ReactNode }) {
  const data = useData()
  const { settings } = useSettings()
  const view = useMemo(() => buildInventoryView(data, settings), [data, settings])
  return <InventoryContext.Provider value={view}>{children}</InventoryContext.Provider>
}

export function useInventory(): InventoryView {
  const view = useContext(InventoryContext)
  if (!view) throw new Error('useInventory must be used inside <InventoryProvider>')
  return view
}
