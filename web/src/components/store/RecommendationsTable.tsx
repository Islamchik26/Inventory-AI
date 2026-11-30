import { useDeferredValue, useMemo } from 'react'
import { useNavigate } from 'react-router'
import { fmt1, fmtDays, fmtInt } from '../../lib/format'
import type { Recommendation } from '../../lib/inventory'
import { STATUS_ORDER, countByStatus, filterRecs, sortRecs, type SortKey } from '../../lib/storeTable'
import { useSettingsSearch } from '../../state/useSettings'
import { AppLink } from '../ui/AppLink'
import { InfoTip } from '../ui/InfoTip'
import { InfoIcon } from '../ui/icons'
import { SimulatedBadge } from '../ui/SimulatedBadge'
import { EmptyState } from '../ui/States'
import { StatusBadge } from '../ui/StatusBadge'
import { useTableParams } from './useTableParams'
import { deptLabel } from '../../lib/labels'

/** Rows rendered in the first pass: more than fit the table's scroll area. */
const FIRST_PAINT_ROWS = 40

interface Column {
  key: SortKey
  label: string
  numeric?: boolean
  tip?: string
}

export function RecommendationsTable({ storeId, recs, leadTime, review }: { storeId: string; recs: Recommendation[]; leadTime: number; review: number }) {
  const departments = useMemo(() => [...new Set(recs.map((r) => r.deptId))].sort(), [recs])
  const { filters, sortKey, sortDir, setStatus, setDept, setQuery, setSort, clearFilters } = useTableParams(departments)
  const navigate = useNavigate()
  const search = useSettingsSearch()

  // Status counts follow the department and search filters, so the chips say what clicking them will show.
  const narrowed = useMemo(() => filterRecs(recs, { dept: filters.dept, query: filters.query }), [recs, filters.dept, filters.query])
  const counts = useMemo(() => countByStatus(narrowed), [narrowed])
  const rows = useMemo(() => sortRecs(filterRecs(narrowed, { status: filters.status }), sortKey, sortDir), [narrowed, filters.status, sortKey, sortDir])
  // First paint renders only the rows that fit the scroll area; the rest follow right after. This keeps page
  // switches (and their transition) quick, since 300 full rows take most of the store page's render time.
  const firstRows = useMemo(() => rows.slice(0, FIRST_PAINT_ROWS), [rows])
  const shownRows = useDeferredValue(rows, firstRows)
  const hasFilters = filters.status !== 'all' || filters.dept !== 'all' || filters.query !== ''

  const columns: Column[] = [
    { key: 'item', label: 'Item' },
    { key: 'dept', label: 'Department' },
    { key: 'status', label: 'Status' },
    { key: 'stock', label: 'Stock now', numeric: true },
    { key: 'cover', label: 'Days of cover', numeric: true, tip: 'Stock now divided by the average daily forecast over the next 28 days.' },
    { key: 'leadDemand', label: `Forecast ${leadTime}d`, numeric: true, tip: `Forecast demand during the ${leadTime}-day lead time, before a new order can arrive.` },
    { key: 'safety', label: 'Safety stock', numeric: true, tip: `Z × σ × √(L + R): a buffer for forecast error over ${leadTime + review} days.` },
    { key: 'target', label: 'Target', numeric: true, tip: `Forecast demand for the next ${leadTime + review} days (lead time + review period) plus safety stock.` },
    { key: 'order', label: 'Order', numeric: true, tip: 'Target minus stock now, rounded up. Zero when stock already covers the target.' },
  ]

  const itemPath = (r: Recommendation) => `/store/${storeId}/item/${encodeURIComponent(r.itemId)}`

  return (
    <div>
      {/* Filters: one row above the table */}
      <div className="flex flex-wrap items-center gap-3 px-5 pb-3">
        <div className="inline-flex flex-wrap gap-1" role="group" aria-label="Filter by status">
          {(['all', ...STATUS_ORDER] as const).map((s) => {
            const active = filters.status === s
            const n = s === 'all' ? narrowed.length : counts[s]
            return (
              <button
                key={s}
                type="button"
                aria-pressed={active}
                onClick={() => setStatus(s)}
                className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  active ? 'bg-slate-900 text-white ring-slate-900' : 'bg-white text-slate-700 ring-slate-300 hover:bg-slate-50'
                }`}
              >
                {s === 'all' ? 'All' : s} <span className={`tabular-nums ${active ? 'text-slate-300' : 'text-slate-400'}`}>{fmtInt(n)}</span>
              </button>
            )
          })}
        </div>
        <select
          aria-label="Filter by department"
          value={filters.dept}
          onChange={(e) => setDept(e.target.value)}
          className="h-8 rounded-md border border-slate-300 bg-white pl-2.5 pr-8 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
        >
          <option value="all">All departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {deptLabel(d)}
            </option>
          ))}
        </select>
        <input
          type="search"
          aria-label="Search items"
          placeholder="Search item id, e.g. FOODS_3_090"
          value={filters.query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-8 w-64 rounded-md border border-slate-300 bg-white px-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/30"
        />
        <span className="ml-auto text-xs text-slate-500" aria-live="polite">
          Showing {fmtInt(rows.length)} of {fmtInt(recs.length)} items
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="ml-2 font-medium text-teal-700 hover:underline">
              Clear filters
            </button>
          )}
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="px-5 pb-5">
          <EmptyState title="No items match these filters">
            <button type="button" onClick={clearFilters} className="font-medium text-teal-700 hover:underline">
              Clear filters
            </button>
          </EmptyState>
        </div>
      ) : (
        <div className="max-h-[36rem] overflow-auto border-t border-slate-200">
          <table className="w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {columns.map((c) => {
                  const active = sortKey === c.key
                  return (
                    <th
                      key={c.key}
                      scope="col"
                      aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                      className={`sticky top-0 z-10 border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium whitespace-nowrap text-slate-600 first:pl-5 last:pr-5 ${
                        c.numeric ? 'text-right' : 'text-left'
                      }`}
                    >
                      <span className={`inline-flex items-center gap-1 ${c.numeric ? 'flex-row-reverse' : ''}`}>
                        <button
                          type="button"
                          onClick={() => setSort(c.key)}
                          className={`inline-flex items-center gap-1 rounded outline-none hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-teal-600 ${
                            active ? 'text-slate-900' : ''
                          }`}
                        >
                          {c.label}
                          <span aria-hidden="true" className={`text-[10px] ${active ? 'text-slate-700' : 'text-slate-300'}`}>
                            {active ? (sortDir === 'asc' ? '▲' : '▼') : '▲▼'}
                          </span>
                        </button>
                        {c.key === 'stock' && <SimulatedBadge compact />}
                        {c.tip && c.key !== 'stock' && (
                          <InfoTip tip={c.tip} align={c.key === 'order' || c.key === 'target' ? 'right' : 'center'}>
                            <InfoIcon className="h-3.5 w-3.5 text-slate-400" />
                          </InfoTip>
                        )}
                      </span>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {shownRows.map((r) => (
                <tr
                  key={r.key}
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest('a,button')) return
                    navigate({ pathname: itemPath(r), search }, { viewTransition: true })
                  }}
                  className="cursor-pointer hover:bg-slate-50 [&>td]:border-b [&>td]:border-slate-100"
                >
                  <td className="px-3 py-2 pl-5 font-medium whitespace-nowrap">
                    <AppLink to={itemPath(r)} className="text-teal-800 hover:underline">
                      {r.itemId}
                    </AppLink>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap text-slate-600">{deptLabel(r.deptId)}</td>
                  <td className="px-3 py-2">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmtInt(r.stockNow)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmtDays(r.daysOfCover)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmt1(r.demandLeadTime)}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-600">{fmt1(r.safetyStock)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmt1(r.targetLevel)}</td>
                  <td className="px-3 py-2 pr-5 text-right font-semibold tabular-nums">
                    {r.suggestedOrder > 0 ? fmtInt(r.suggestedOrder) : <span className="font-normal text-slate-400">0</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
