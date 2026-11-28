import { useEffect, useState } from 'react'
import type { IntervalsIndex } from '../lib/types'
import { loadIntervals } from './loadData'

export type IntervalsState =
  | { status: 'loading' }
  | { status: 'ready'; index: IntervalsIndex | null } // null: the optional file isn't there
  | { status: 'error'; error: string }

// Loaded once, on the first item page visit (the file is ~3.6 MB, so it stays out of the start-up load).
let cache: Promise<IntervalsIndex | null> | null = null
let resolved: IntervalsIndex | null | undefined

export function useIntervals(testDates: string[]): IntervalsState {
  const [state, setState] = useState<IntervalsState>(() => (resolved !== undefined ? { status: 'ready', index: resolved } : { status: 'loading' }))

  useEffect(() => {
    if (resolved !== undefined) return
    let cancelled = false
    cache ??= loadIntervals(testDates)
    cache.then(
      (index) => {
        resolved = index
        if (!cancelled) setState({ status: 'ready', index })
      },
      (e: unknown) => {
        cache = null // allow a retry on the next visit
        if (!cancelled) setState({ status: 'error', error: e instanceof Error ? e.message : String(e) })
      },
    )
    return () => {
      cancelled = true
    }
  }, [testDates])

  return state
}
