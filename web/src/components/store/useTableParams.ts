import { useCallback } from 'react'
import { useSearchParams } from 'react-router'
import { DEFAULT_SORT, SORT_KEYS, STATUS_ORDER, firstDir, type SortDir, type SortKey, type TableFilters } from '../../lib/storeTable'
import type { Status } from '../../lib/types'

/** Table filters and sort, kept in the URL so the back button from an item page restores them. */
export function useTableParams(departments: string[]) {
  const [params, setParams] = useSearchParams()

  const rawStatus = params.get('status')
  const rawDept = params.get('dept')
  const rawSort = params.get('sort') as SortKey | null
  const filters: TableFilters = {
    status: rawStatus && (STATUS_ORDER as string[]).includes(rawStatus) ? (rawStatus as Status) : 'all',
    dept: rawDept && departments.includes(rawDept) ? rawDept : 'all',
    query: params.get('q') ?? '',
  }
  const sortKey: SortKey = rawSort && SORT_KEYS.includes(rawSort) ? rawSort : DEFAULT_SORT.key
  const sortDir: SortDir = params.get('dir') === 'desc' ? 'desc' : params.get('dir') === 'asc' ? 'asc' : rawSort ? firstDir(sortKey) : DEFAULT_SORT.dir

  const patch = useCallback(
    (values: Record<string, string | null>) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(values)) (v === null || v === '' ? next.delete(k) : next.set(k, v))
          return next
        },
        { replace: true },
      ),
    [setParams],
  )

  return {
    filters,
    sortKey,
    sortDir,
    setStatus: (s: Status | 'all') => patch({ status: s === 'all' ? null : s }),
    setDept: (d: string) => patch({ dept: d === 'all' ? null : d }),
    setQuery: (q: string) => patch({ q }),
    setSort: (key: SortKey) => {
      const dir = key === sortKey ? (sortDir === 'asc' ? 'desc' : 'asc') : firstDir(key)
      const isDefault = key === DEFAULT_SORT.key && dir === DEFAULT_SORT.dir
      patch({ sort: isDefault ? null : key, dir: isDefault ? null : dir })
    },
    clearFilters: () => patch({ status: null, dept: null, q: null }),
  }
}
