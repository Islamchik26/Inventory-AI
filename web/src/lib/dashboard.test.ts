import { describe, expect, it } from 'vitest'
import { loadAppDataFromDisk } from '../test/appDataFromDisk'
import { buildInventoryView, sumOf, wape } from './dashboard'

describe('buildInventoryView', () => {
  const data = loadAppDataFromDisk()

  it('reproduces store_summary.csv totals with the default settings', () => {
    const v = buildInventoryView(data, { model: data.meta.bestModel, serviceLevel: 95, leadTime: 7 })
    expect(v.params).toEqual({ leadTime: 7, review: 7, z: 1.65 })
    expect(v.total).toMatchObject({ items: 1200, shortageRisk: 355, reorder: 592, ok: 253, stockUnits: 93262 })
    expect(v.storeSummary.get('CA_4')).toMatchObject({ items: 300, shortageRisk: 105, reorder: 147, ok: 48 })
    expect(v.transfers).toHaveLength(100)
    expect(v.byKey.size).toBe(1200)
  })

  it('reacts to the controls: higher service level and longer lead time order more', () => {
    const base = buildInventoryView(data, { model: 'LSTM', serviceLevel: 95, leadTime: 7 })
    const safer = buildInventoryView(data, { model: 'LSTM', serviceLevel: 99, leadTime: 7 })
    const longer = buildInventoryView(data, { model: 'LSTM', serviceLevel: 95, leadTime: 14 })
    expect(safer.total.orderUnits).toBeGreaterThan(base.total.orderUnits)
    expect(longer.total.orderUnits).toBeGreaterThan(base.total.orderUnits)
    expect(longer.total.shortageRisk).toBeGreaterThan(base.total.shortageRisk)
  })
})

describe('metrics', () => {
  it('computes WAPE and sums', () => {
    expect(wape([10, 10], [8, 13])).toBeCloseTo(0.25)
    expect(wape([0, 0], [1, 1])).toBeNaN()
    expect(sumOf([1, 2, 3, 4], 2)).toBe(3)
  })
})
