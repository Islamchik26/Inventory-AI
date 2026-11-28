// Everything the pages show for the current settings, computed in one pass (pure, no React).
import { computeRecommendations, computeTransfers, summarize, type InventoryParams, type InventorySummary, type Recommendation } from './inventory'
import { toInventoryParams, type Settings } from './settings'
import type { AppData, Transfer } from './types'

export interface InventoryView {
  model: string
  params: InventoryParams
  recs: Recommendation[]
  byKey: Map<string, Recommendation>
  byStore: Map<string, Recommendation[]>
  storeSummary: Map<string, InventorySummary>
  total: InventorySummary
  transfers: Transfer[]
}

export function buildInventoryView(data: AppData, settings: Settings): InventoryView {
  const params = toInventoryParams(settings, data.meta)
  const recs = computeRecommendations(data.seriesList, settings.model, params)
  const byStore = new Map<string, Recommendation[]>(data.meta.stores.map((s) => [s, []]))
  for (const r of recs) {
    const list = byStore.get(r.storeId)
    if (list) list.push(r)
    else byStore.set(r.storeId, [r])
  }
  return {
    model: settings.model,
    params,
    recs,
    byKey: new Map(recs.map((r) => [r.key, r])),
    byStore,
    storeSummary: new Map([...byStore].map(([s, list]) => [s, summarize(list)])),
    total: summarize(recs),
    transfers: computeTransfers(recs),
  }
}

/** WAPE = sum|actual − forecast| / sum(actual), as a fraction. */
export function wape(actual: number[], forecast: number[]): number {
  let err = 0
  let tot = 0
  for (let i = 0; i < actual.length; i++) {
    err += Math.abs(actual[i] - forecast[i])
    tot += Math.abs(actual[i])
  }
  return tot > 0 ? err / tot : NaN
}

export const sumOf = (xs: number[], n = xs.length) => {
  let s = 0
  for (let i = 0; i < n && i < xs.length; i++) s += xs[i]
  return s
}
