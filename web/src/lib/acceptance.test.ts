// Acceptance check (CLAUDE.md §3): the JS inventory logic must reproduce the notebook's exports
// with model = meta.best_model, L = 7, R = 7, Z = meta.z.
import { beforeAll, describe, expect, it } from 'vitest'
import { loadAppDataFromDisk, readAppDataFile } from '../test/appDataFromDisk'
import { computeRecommendations, computeTransfers, statusFromCsv, summarize, type Recommendation } from './inventory'
import { parseCsv, seriesKey } from './parse'
import type { AppData } from './types'

const pct = (x: number) => `${(x * 100).toFixed(2)}%`

describe('acceptance: reproduce the notebook exports', () => {
  let data: AppData
  let recs: Map<string, Recommendation>

  beforeAll(() => {
    data = loadAppDataFromDisk()
    const { meta } = data
    expect([meta.leadTime, meta.review, meta.z]).toEqual([7, 7, 1.65])
    const list = computeRecommendations(data.seriesList, meta.bestModel, { leadTime: 7, review: 7, z: meta.z })
    recs = new Map(list.map((r) => [r.key, r]))
  })

  it('recommendations.csv: same status (>= 99%) and suggested_order within ±1 unit', () => {
    const expected = parseCsv(readAppDataFile('recommendations.csv'), 'recommendations.csv').rows
    expect(expected).toHaveLength(1200)

    let statusMatch = 0
    let orderWithin1 = 0
    let orderExact = 0
    let deptMatch = 0
    let maxOrderDiff = 0
    let maxTargetDiff = 0
    for (const row of expected) {
      const r = recs.get(seriesKey(String(row.store_id), String(row.item_id)))
      expect(r, `${row.store_id}|${row.item_id} missing`).toBeDefined()
      if (!r) continue
      const diff = Math.abs(r.suggestedOrder - Number(row.suggested_order))
      statusMatch += Number(r.status === statusFromCsv(String(row.status)))
      orderWithin1 += Number(diff <= 1)
      orderExact += Number(diff === 0)
      deptMatch += Number(r.deptId === row.dept_id)
      maxOrderDiff = Math.max(maxOrderDiff, diff)
      maxTargetDiff = Math.max(maxTargetDiff, Math.abs(r.targetLevel - Number(row.target_level)))
      expect(r.stockNow).toBe(Number(row.stock_now))
    }

    const n = expected.length
    console.log(
      `[acceptance] model=${data.meta.bestModel} L=7 R=7 Z=${data.meta.z}, ${n} rows\n` +
        `  status match:          ${statusMatch}/${n} (${pct(statusMatch / n)})\n` +
        `  suggested_order ±1:    ${orderWithin1}/${n} (${pct(orderWithin1 / n)}), exact ${orderExact}/${n}, max diff ${maxOrderDiff}\n` +
        `  target_level max diff: ${maxTargetDiff.toFixed(3)} units\n` +
        `  dept_id from item_id:  ${deptMatch}/${n}`,
    )
    expect(statusMatch / n).toBeGreaterThanOrEqual(0.99)
    expect(orderWithin1).toBe(n)
    expect(deptMatch).toBe(n)
  })

  it('store_summary.csv: same status counts and stock per store', () => {
    const rows = parseCsv(readAppDataFile('store_summary.csv'), 'store_summary.csv').rows
    const all = [...recs.values()]
    for (const row of rows) {
      const id = String(row.store_id)
      const s = summarize(id.endsWith('total') ? all : all.filter((r) => r.storeId === id))
      expect({ store: id, items: s.items, risk: s.shortageRisk, reorder: s.reorder, ok: s.ok, stock: s.stockUnits }).toEqual({
        store: id,
        items: row.items,
        risk: row.shortage_risk,
        reorder: row.reorder,
        ok: row.ok,
        stock: row.stock_now_units,
      })
      // Order totals can drift by at most 1 unit per item from rounding of the exported forecasts.
      expect(Math.abs(s.orderUnits - Number(row.suggested_order_units))).toBeLessThanOrEqual(s.items)
      expect(Math.abs(s.forecast7dUnits - Number(row.forecast_next_7d_units))).toBeLessThan(s.items * 0.05 + 1)
    }
  })

  it('transfers.csv: same transfer suggestions', () => {
    const expected = parseCsv(readAppDataFile('transfers.csv'), 'transfers.csv').rows.map(
      (r) => `${r.item_id}|${r.from_store}|${r.to_store}|${r.units}`,
    )
    const transfers = computeTransfers([...recs.values()])
    const actual = transfers.map((t) => `${t.itemId}|${t.fromStore}|${t.toStore}|${t.units}`)
    const expectedSet = new Set(expected)
    const matched = actual.filter((t) => expectedSet.has(t)).length
    console.log(
      `[acceptance] transfers: ${matched}/${expected.length} exported rows reproduced exactly; ` +
        `${actual.length} computed (${transfers.reduce((s, t) => s + t.units, 0)} units)`,
    )
    // Rounding in the export may shift a unit here and there, so allow up to 2% of rows to differ.
    expect(matched / Math.max(expected.length, 1)).toBeGreaterThanOrEqual(0.98)
    expect(Math.abs(actual.length - expected.length)).toBeLessThanOrEqual(Math.ceil(expected.length * 0.02))
  })
})
