import { describe, expect, it } from 'vitest'
import { computeInventory, computeTransfers, statusFromCsv, summarize, validateParams, type Recommendation } from './inventory'
import { DEFAULT_SERVICE_LEVEL, inverseNormalCdf, zForServiceLevel } from './serviceLevel'

const flat = (v: number, n = 28) => new Array<number>(n).fill(v)
const P = { leadTime: 7, review: 7, z: 1.65 }

describe('computeInventory', () => {
  it('follows the notebook formulas', () => {
    // f = 10/day, sigma = 2, stock = 50
    const r = computeInventory({ forecast: flat(10), sigma: 2, stockNow: 50 }, P)
    const ss = 1.65 * 2 * Math.sqrt(14)
    expect(r.demandLeadTime).toBe(70)
    expect(r.demandLeadReview).toBe(140)
    expect(r.safetyStock).toBeCloseTo(ss, 10)
    expect(r.targetLevel).toBeCloseTo(140 + ss, 10)
    expect(r.suggestedOrder).toBe(Math.ceil(140 + ss - 50))
    expect(r.riskThreshold).toBeCloseTo(70 + 1.65 * 2 * Math.sqrt(7), 10)
    expect(r.status).toBe('Shortage risk')
    expect(r.daysOfCover).toBe(5)
    expect(r.forecast7d).toBe(70)
    expect(r.forecast14d).toBe(140)
  })

  it('uses only the first L and L+R days', () => {
    const f = [...flat(1, 3), ...flat(100, 25)]
    const r = computeInventory({ forecast: f, sigma: 0, stockNow: 0 }, { leadTime: 2, review: 1, z: 1.65 })
    expect(r.demandLeadTime).toBe(2)
    expect(r.demandLeadReview).toBe(3)
  })

  it('returns Reorder when stock covers the lead time but not the review period', () => {
    const r = computeInventory({ forecast: flat(10), sigma: 0, stockNow: 100 }, P)
    expect(r.status).toBe('Reorder')
    expect(r.suggestedOrder).toBe(40)
  })

  it('returns OK with no order when stock covers the target', () => {
    const r = computeInventory({ forecast: flat(10), sigma: 1, stockNow: 500 }, P)
    expect(r.status).toBe('OK')
    expect(r.suggestedOrder).toBe(0)
  })

  it('handles zero forecasts without dividing by zero', () => {
    const r = computeInventory({ forecast: flat(0), sigma: 0, stockNow: 3 }, P)
    expect(r.daysOfCover).toBe(3e6)
    expect(r.status).toBe('OK')
  })

  it('rejects L + R beyond the forecast horizon and bad inputs', () => {
    expect(() => validateParams({ leadTime: 21, review: 8, z: 1 }, 28)).toThrow(/exceeds/)
    expect(() => validateParams({ leadTime: 21, review: 7, z: 1 }, 28)).not.toThrow()
    expect(() => validateParams({ leadTime: 0, review: 7, z: 1 }, 28)).toThrow()
    expect(() => validateParams({ leadTime: 7, review: 7, z: -1 }, 28)).toThrow()
  })
})

const rec = (storeId: string, itemId: string, stockNow: number, targetLevel: number, status: Recommendation['status']): Recommendation => ({
  key: `${storeId}|${itemId}`,
  storeId,
  itemId,
  deptId: 'FOODS_1',
  stockNow,
  targetLevel,
  status,
  demandLeadTime: 0,
  demandLeadReview: 0,
  forecast7d: 0,
  forecast14d: 0,
  safetyStock: 0,
  riskThreshold: 0,
  suggestedOrder: Math.ceil(Math.max(targetLevel - stockNow, 0)),
  daysOfCover: 0,
})

describe('computeTransfers', () => {
  it('serves the largest need first from the largest surplus first', () => {
    const t = computeTransfers([
      rec('CA_1', 'X', 0, 30, 'Shortage risk'), // needs 30
      rec('CA_2', 'X', 0, 10, 'Shortage risk'), // needs 10
      rec('CA_3', 'X', 45, 20, 'OK'), // has 25
      rec('CA_4', 'X', 18, 10, 'OK'), // has 8
    ])
    expect(t).toEqual([
      { itemId: 'X', fromStore: 'CA_3', toStore: 'CA_1', units: 25 },
      { itemId: 'X', fromStore: 'CA_4', toStore: 'CA_1', units: 5 },
      { itemId: 'X', fromStore: 'CA_4', toStore: 'CA_2', units: 3 },
    ])
  })

  it('floors quantities and skips moves under one unit', () => {
    expect(computeTransfers([rec('CA_1', 'X', 0, 5.5, 'Shortage risk'), rec('CA_2', 'X', 10.9, 10, 'OK')])).toEqual([])
    expect(computeTransfers([rec('CA_1', 'X', 0, 5.5, 'Shortage risk'), rec('CA_2', 'X', 13, 10, 'OK')])).toEqual([
      { itemId: 'X', fromStore: 'CA_2', toStore: 'CA_1', units: 3 },
    ])
  })

  it('never moves stock between different items', () => {
    expect(computeTransfers([rec('CA_1', 'X', 0, 30, 'Shortage risk'), rec('CA_2', 'Y', 100, 10, 'OK')])).toEqual([])
  })
})

describe('summarize', () => {
  it('counts statuses and sums units', () => {
    const s = summarize([rec('CA_1', 'X', 0, 30, 'Shortage risk'), rec('CA_1', 'Y', 20, 25, 'Reorder'), rec('CA_1', 'Z', 50, 10, 'OK')])
    expect(s).toMatchObject({ items: 3, shortageRisk: 1, reorder: 1, ok: 1, stockUnits: 70, orderUnits: 35 })
  })
})

describe('statusFromCsv', () => {
  it('maps the exported emoji strings', () => {
    expect(statusFromCsv('⚠️ Shortage risk')).toBe('Shortage risk')
    expect(statusFromCsv('🟡 Reorder')).toBe('Reorder')
    expect(statusFromCsv('✅ OK')).toBe('OK')
    expect(() => statusFromCsv('??')).toThrow()
  })
})

describe('service level -> Z', () => {
  it('matches the inverse normal CDF', () => {
    expect(inverseNormalCdf(0.9)).toBeCloseTo(1.2816, 4)
    expect(inverseNormalCdf(0.95)).toBeCloseTo(1.6449, 4)
    expect(inverseNormalCdf(0.975)).toBeCloseTo(1.96, 4)
    expect(inverseNormalCdf(0.99)).toBeCloseTo(2.3263, 4)
    expect(inverseNormalCdf(0.5)).toBeCloseTo(0, 10)
    expect(inverseNormalCdf(0.01)).toBeCloseTo(-2.3263, 4)
  })

  it('uses the notebook Z for the default 95% level', () => {
    expect(DEFAULT_SERVICE_LEVEL).toBe(95)
    expect(zForServiceLevel(95, 1.65)).toBe(1.65)
    expect(zForServiceLevel(99, 1.65)).toBeCloseTo(2.3263, 4)
  })
})
