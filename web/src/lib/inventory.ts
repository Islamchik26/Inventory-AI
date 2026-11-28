// Inventory logic. Must match the Python notebook exactly (CLAUDE.md §3). Pure functions only.
import type { Series, Status, Transfer } from './types'

export interface InventoryParams {
  /** L: days until a new order arrives. */
  leadTime: number
  /** R: days between order reviews. */
  review: number
  /** Z: safety factor from the service level. */
  z: number
}

export interface InventoryInput {
  /** Daily forecast, f[0] = first day after "today". */
  forecast: number[]
  /** Std of daily forecast error (validation). */
  sigma: number
  stockNow: number
}

export interface InventoryResult {
  /** D_L: forecast demand until a new order can arrive. */
  demandLeadTime: number
  /** D_LR: forecast demand until the order after that arrives. */
  demandLeadReview: number
  /** Fixed-window forecast totals, independent of L and R (for KPIs and the inventory panel). */
  forecast7d: number
  forecast14d: number
  safetyStock: number
  /** Stock below this level is a shortage risk: D_L + Z·σ·√L. */
  riskThreshold: number
  targetLevel: number
  suggestedOrder: number
  daysOfCover: number
  status: Status
}

export interface Recommendation extends InventoryResult {
  key: string
  storeId: string
  itemId: string
  deptId: string
  stockNow: number
}

const sum = (xs: number[], n: number) => {
  let s = 0
  for (let i = 0; i < n && i < xs.length; i++) s += xs[i]
  return s
}

export function validateParams({ leadTime, review, z }: InventoryParams, horizon: number) {
  if (!Number.isInteger(leadTime) || leadTime < 1) throw new Error(`Lead time must be a whole number ≥ 1 (got ${leadTime})`)
  if (!Number.isInteger(review) || review < 1) throw new Error(`Review period must be a whole number ≥ 1 (got ${review})`)
  if (leadTime + review > horizon) throw new Error(`Lead time + review (${leadTime + review}) exceeds the ${horizon}-day forecast`)
  if (!Number.isFinite(z) || z < 0) throw new Error(`Z must be a non-negative number (got ${z})`)
}

export function computeInventory(input: InventoryInput, params: InventoryParams): InventoryResult {
  const { forecast: f, sigma, stockNow } = input
  const { leadTime: L, review: R, z: Z } = params
  validateParams(params, f.length)

  const demandLeadTime = sum(f, L)
  const demandLeadReview = sum(f, L + R)
  const safetyStock = Z * sigma * Math.sqrt(L + R)
  const targetLevel = demandLeadReview + safetyStock
  const suggestedOrder = Math.ceil(Math.max(targetLevel - stockNow, 0))
  const riskThreshold = demandLeadTime + Z * sigma * Math.sqrt(L)
  const risk = stockNow < riskThreshold
  const mean = f.length ? sum(f, f.length) / f.length : 0

  return {
    demandLeadTime,
    demandLeadReview,
    forecast7d: sum(f, 7),
    forecast14d: sum(f, 14),
    safetyStock,
    riskThreshold,
    targetLevel,
    suggestedOrder,
    daysOfCover: stockNow / Math.max(mean, 1e-6),
    status: risk ? 'Shortage risk' : suggestedOrder > 0 ? 'Reorder' : 'OK',
  }
}

export function recommendationFor(series: Series, model: string, params: InventoryParams): Recommendation {
  const forecast = series.forecasts[model]
  if (!forecast) throw new Error(`No forecast for model "${model}"`)
  return {
    key: series.key,
    storeId: series.storeId,
    itemId: series.itemId,
    deptId: series.deptId,
    stockNow: series.stockNow,
    ...computeInventory({ forecast, sigma: series.sigma[model] ?? 0, stockNow: series.stockNow }, params),
  }
}

export function computeRecommendations(series: Series[], model: string, params: InventoryParams): Recommendation[] {
  return series.map((s) => recommendationFor(s, model, params))
}

/** The notebook computes transfers from target levels rounded to 1 decimal (the exported `target_level`). */
const round1 = (x: number) => Math.round(x * 10) / 10

/**
 * Greedy transfers between stores for the same item (same as the notebook):
 * stores at shortage risk need `target − stock`; stores above target have `stock − target`.
 * Largest need first; each takes from the stores with the most surplus first,
 * moving floor(min(need, have)) when that is at least 1 unit.
 */
export function computeTransfers(recs: Recommendation[]): Transfer[] {
  const byItem = new Map<string, Recommendation[]>()
  for (const r of recs) {
    const list = byItem.get(r.itemId)
    if (list) list.push(r)
    else byItem.set(r.itemId, [r])
  }

  const transfers: Transfer[] = []
  const items = [...byItem.keys()].sort()
  for (const itemId of items) {
    // Store order breaks ties, like Python's stable sort over a store-sorted group.
    const group = byItem.get(itemId)!.slice().sort((a, b) => a.storeId.localeCompare(b.storeId))
    const need = group
      .filter((r) => r.status === 'Shortage risk')
      .map((r) => ({ store: r.storeId, amount: round1(r.targetLevel) - r.stockNow }))
    const have = new Map(
      group.filter((r) => r.stockNow > round1(r.targetLevel)).map((r) => [r.storeId, r.stockNow - round1(r.targetLevel)]),
    )
    if (!need.length || !have.size) continue

    need.sort((a, b) => b.amount - a.amount)
    for (const { store: toStore, amount } of need) {
      let n = amount
      const donors = [...have.keys()].sort((a, b) => have.get(b)! - have.get(a)!)
      for (const fromStore of donors) {
        const qty = Math.trunc(Math.min(n, have.get(fromStore)!))
        if (qty >= 1) {
          transfers.push({ itemId, fromStore, toStore, units: qty })
          have.set(fromStore, have.get(fromStore)! - qty)
          n -= qty
        }
        if (n < 1) break
      }
    }
  }
  return transfers
}

export interface InventorySummary {
  items: number
  shortageRisk: number
  reorder: number
  ok: number
  stockUnits: number
  forecast7dUnits: number
  orderUnits: number
}

export function summarize(recs: Recommendation[]): InventorySummary {
  const s: InventorySummary = { items: 0, shortageRisk: 0, reorder: 0, ok: 0, stockUnits: 0, forecast7dUnits: 0, orderUnits: 0 }
  for (const r of recs) {
    s.items++
    if (r.status === 'Shortage risk') s.shortageRisk++
    else if (r.status === 'Reorder') s.reorder++
    else s.ok++
    s.stockUnits += r.stockNow
    s.forecast7dUnits += r.forecast7d
    s.orderUnits += r.suggestedOrder
  }
  return s
}

/** Maps the exported status strings (with emoji) to the app's status values. */
export function statusFromCsv(raw: string): Status {
  if (raw.includes('Shortage')) return 'Shortage risk'
  if (raw.includes('Reorder')) return 'Reorder'
  if (raw.includes('OK')) return 'OK'
  throw new Error(`Unknown status "${raw}"`)
}
