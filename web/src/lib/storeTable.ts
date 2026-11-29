// Filtering, sorting and export for the store recommendations table (pure functions).
import Papa from 'papaparse'
import type { Recommendation } from './inventory'
import { deptLabel, storeLabel } from './labels'
import type { Status } from './types'

export type SortKey = 'item' | 'dept' | 'status' | 'stock' | 'cover' | 'leadDemand' | 'safety' | 'target' | 'order'
export type SortDir = 'asc' | 'desc'

export interface TableFilters {
  status: Status | 'all'
  dept: string // 'all' or a department id
  query: string
}

export const STATUS_ORDER: Status[] = ['Shortage risk', 'Reorder', 'OK']
const statusRank = (s: Status) => STATUS_ORDER.indexOf(s)

export const SORT_KEYS: SortKey[] = ['item', 'dept', 'status', 'stock', 'cover', 'leadDemand', 'safety', 'target', 'order']

/** Default sort, same as the notebook: most urgent status first, then fewest days of cover. */
export const DEFAULT_SORT: { key: SortKey; dir: SortDir } = { key: 'status', dir: 'asc' }

/** Text columns start ascending; number columns start with the largest value. */
export const firstDir = (key: SortKey): SortDir => (key === 'item' || key === 'dept' || key === 'status' || key === 'cover' ? 'asc' : 'desc')

export function filterRecs(recs: Recommendation[], f: Partial<TableFilters>): Recommendation[] {
  const q = (f.query ?? '').trim().toLowerCase()
  return recs.filter(
    (r) =>
      (!f.status || f.status === 'all' || r.status === f.status) &&
      (!f.dept || f.dept === 'all' || r.deptId === f.dept) &&
      (!q || r.itemId.toLowerCase().includes(q)),
  )
}

const value = (r: Recommendation, key: SortKey): number | string => {
  switch (key) {
    case 'item':
      return r.itemId
    case 'dept':
      return r.deptId
    case 'status':
      return statusRank(r.status)
    case 'stock':
      return r.stockNow
    case 'cover':
      return r.daysOfCover
    case 'leadDemand':
      return r.demandLeadTime
    case 'safety':
      return r.safetyStock
    case 'target':
      return r.targetLevel
    case 'order':
      return r.suggestedOrder
  }
}

const compare = (a: number | string, b: number | string) => (typeof a === 'string' ? a.localeCompare(b as string) : a - (b as number))

/** Sorts a copy. Ties fall back to status, then days of cover, then item id, so the order is stable and useful. */
export function sortRecs(recs: Recommendation[], key: SortKey, dir: SortDir): Recommendation[] {
  const sign = dir === 'asc' ? 1 : -1
  return recs.slice().sort(
    (a, b) =>
      sign * compare(value(a, key), value(b, key)) ||
      statusRank(a.status) - statusRank(b.status) ||
      a.daysOfCover - b.daysOfCover ||
      a.itemId.localeCompare(b.itemId),
  )
}

export function countByStatus(recs: Recommendation[]): Record<Status, number> {
  const c: Record<Status, number> = { 'Shortage risk': 0, Reorder: 0, OK: 0 }
  for (const r of recs) c[r.status]++
  return c
}

export interface PurchaseOrderContext {
  storeId: string
  model: string
  serviceLevel: number
  leadTime: number
  review: number
  orderDate: string
}

const r1 = (x: number) => Math.round(x * 10) / 10

/** CSV of the store's items with an order > 0: most urgent first, then the largest order. */
export function purchaseOrderCsv(recs: Recommendation[], ctx: PurchaseOrderContext): string {
  const rows = recs
    .filter((r) => r.storeId === ctx.storeId && r.suggestedOrder > 0)
    .sort((a, b) => statusRank(a.status) - statusRank(b.status) || b.suggestedOrder - a.suggestedOrder || a.itemId.localeCompare(b.itemId))
    .map((r) => ({
      order_date: ctx.orderDate,
      store_id: r.storeId,
      store_name: storeLabel(r.storeId),
      item_id: r.itemId,
      dept_id: r.deptId,
      department: deptLabel(r.deptId),
      status: r.status,
      order_units: r.suggestedOrder,
      stock_now_simulated: r.stockNow,
      [`forecast_next_${ctx.leadTime}d`]: r1(r.demandLeadTime),
      [`forecast_next_${ctx.leadTime + ctx.review}d`]: r1(r.demandLeadReview),
      safety_stock: r1(r.safetyStock),
      target_level: r1(r.targetLevel),
      model: ctx.model,
      service_level_pct: ctx.serviceLevel,
      lead_time_days: ctx.leadTime,
    }))
  return Papa.unparse(rows, { newline: '\n' })
}

export const purchaseOrderFileName = (ctx: PurchaseOrderContext) =>
  `purchase-order_${storeLabel(ctx.storeId).replace(/\s+/g, '-')}_${ctx.orderDate}_${ctx.model.replace(/[^A-Za-z0-9]+/g, '-').replace(/-+$/, '')}_SL${ctx.serviceLevel}_L${ctx.leadTime}.csv`
