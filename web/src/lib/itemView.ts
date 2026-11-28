// Item page helpers (pure functions).
import { fmt1, fmtInt } from './format'
import type { InventoryParams, Recommendation } from './inventory'

/** Plain-language reason for a status, using the numbers behind it. */
export function statusReason(r: Recommendation, p: InventoryParams): string {
  const window = p.leadTime + p.review
  if (r.status === 'Shortage risk') {
    return `Stock (${fmtInt(r.stockNow)}) is below the forecast demand over the ${p.leadTime}-day lead time plus a safety margin (${fmt1(r.riskThreshold)}), so it could run out before a new order arrives.`
  }
  if (r.status === 'Reorder') {
    return `Stock covers the ${p.leadTime}-day lead time but not the target of ${fmt1(r.targetLevel)} for the next ${window} days (lead time + review period), so order ${fmtInt(r.suggestedOrder)} units now.`
  }
  return `Stock (${fmtInt(r.stockNow)}) already covers the target of ${fmt1(r.targetLevel)} for the next ${window} days, so no order is needed.`
}

/**
 * Hindsight: with no new delivery, the first day (1-based) on which actual demand exceeds the stock.
 * Returns null if the stock lasts the whole period.
 */
export function stockoutDay(stock: number, actual: number[]): number | null {
  let left = stock
  for (let t = 0; t < actual.length; t++) {
    left -= actual[t]
    if (left < 0) return t + 1
  }
  return null
}

/** Models to compare, from repeated `cmp` URL params; unknown names and the primary model are dropped. */
export function parseCompare(params: URLSearchParams, models: string[], primary: string): string[] {
  const wanted = new Set(params.getAll('cmp'))
  return models.filter((m) => m !== primary && wanted.has(m))
}

export function writeCompare(params: URLSearchParams, compare: string[]): URLSearchParams {
  const next = new URLSearchParams(params)
  next.delete('cmp')
  for (const m of compare) next.append('cmp', m)
  return next
}
