import { describe, expect, it } from 'vitest'
import { loadAppDataFromDisk } from '../test/appDataFromDisk'
import { buildInventoryView } from './dashboard'
import { parseCsv } from './parse'
import { countByStatus, filterRecs, purchaseOrderCsv, purchaseOrderFileName, sortRecs, type PurchaseOrderContext } from './storeTable'

const data = loadAppDataFromDisk()
const view = buildInventoryView(data, { model: data.meta.bestModel, serviceLevel: 95, leadTime: 7 })
const ca1 = view.byStore.get('CA_1')!

describe('filterRecs', () => {
  it('filters by status, department and item search', () => {
    expect(filterRecs(ca1, {})).toHaveLength(300)
    expect(filterRecs(ca1, { status: 'Shortage risk' })).toHaveLength(92)
    expect(filterRecs(ca1, { dept: 'FOODS_1' }).every((r) => r.deptId === 'FOODS_1')).toBe(true)
    expect(filterRecs(ca1, { query: ' foods_1_004 ' }).map((r) => r.itemId)).toEqual(['FOODS_1_004'])
    expect(filterRecs(ca1, { query: 'nothing-matches' })).toEqual([])
  })

  it('counts statuses', () => {
    expect(countByStatus(ca1)).toEqual({ 'Shortage risk': 92, Reorder: 148, OK: 60 })
  })
})

describe('sortRecs', () => {
  it('defaults to most urgent first, then fewest days of cover (like the notebook)', () => {
    const sorted = sortRecs(ca1, 'status', 'asc')
    expect(sorted[0].status).toBe('Shortage risk')
    expect(sorted.at(-1)!.status).toBe('OK')
    const risk = sorted.filter((r) => r.status === 'Shortage risk')
    expect(risk.every((r, i) => i === 0 || risk[i - 1].daysOfCover <= r.daysOfCover)).toBe(true)
  })

  it('sorts numbers and text in both directions without mutating the input', () => {
    const first = ca1[0]
    const byOrder = sortRecs(ca1, 'order', 'desc')
    expect(byOrder[0].suggestedOrder).toBe(Math.max(...ca1.map((r) => r.suggestedOrder)))
    expect(sortRecs(ca1, 'order', 'asc')[0].suggestedOrder).toBe(0)
    const byItem = sortRecs(ca1, 'item', 'desc')
    expect(byItem[0].itemId > byItem[1].itemId).toBe(true)
    expect(ca1[0]).toBe(first)
  })
})

describe('purchase order CSV', () => {
  const ctx: PurchaseOrderContext = { storeId: 'CA_1', model: 'TFT (bias-corrected)', serviceLevel: 95, leadTime: 7, review: 7, orderDate: '2016-04-24' }

  it('lists only items with an order, most urgent first', () => {
    const csv = parseCsv(purchaseOrderCsv(view.recs, ctx))
    const withOrder = ca1.filter((r) => r.suggestedOrder > 0)
    expect(csv.rows).toHaveLength(withOrder.length)
    expect(csv.fields).toEqual([
      'order_date', 'store_id', 'store_name', 'item_id', 'dept_id', 'department', 'status', 'order_units', 'stock_now_simulated',
      'forecast_next_7d', 'forecast_next_14d', 'safety_stock', 'target_level', 'model', 'service_level_pct', 'lead_time_days',
    ])
    expect(csv.rows.every((r) => r.store_id === 'CA_1' && r.store_name === 'Store 1' && Number(r.order_units) > 0)).toBe(true)
    expect(csv.rows[0].status).toBe('Shortage risk')
    expect(csv.rows.reduce((s, r) => s + Number(r.order_units), 0)).toBe(view.storeSummary.get('CA_1')!.orderUnits)
  })

  it('names the file after the store, date and settings', () => {
    expect(purchaseOrderFileName(ctx)).toBe('purchase-order_Store-1_2016-04-24_TFT-bias-corrected_SL95_L7.csv')
  })
})
