import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { AppData } from '../lib/types'
import { loadAppData } from './loadData'

type DataState = { status: 'loading' } | { status: 'error'; error: string } | { status: 'ready'; data: AppData }

const DataContext = createContext<AppData | null>(null)

export function DataProvider({ children, fallback }: { children: ReactNode; fallback: (state: DataState) => ReactNode }) {
  const [state, setState] = useState<DataState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    loadAppData()
      .then((data) => !cancelled && setState({ status: 'ready', data }))
      .catch((e: unknown) => !cancelled && setState({ status: 'error', error: e instanceof Error ? e.message : String(e) }))
    return () => {
      cancelled = true
    }
  }, [])

  if (state.status !== 'ready') return <>{fallback(state)}</>
  return <DataContext.Provider value={state.data}>{children}</DataContext.Provider>
}

/** The parsed data. Only usable below <DataProvider>, which renders children once loading succeeded. */
export function useData(): AppData {
  const data = useContext(DataContext)
  if (!data) throw new Error('useData must be used inside <DataProvider>')
  return data
}

export type { DataState }
