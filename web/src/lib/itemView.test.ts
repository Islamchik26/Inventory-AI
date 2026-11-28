import { describe, expect, it } from 'vitest'
import { computeInventory, type Recommendation } from './inventory'
import { parseCompare, statusReason, stockoutDay, writeCompare } from './itemView'

const P = { leadTime: 7, review: 7, z: 1.65 }
const flat = (v: number) => new Array<number>(28).fill(v)
const rec = (stockNow: number, sigma = 1): Recommendation => ({
  key: 'CA_1|X',
  storeId: 'CA_1',
  itemId: 'X',
  deptId: 'FOODS_1',
  stockNow,
  ...computeInventory({ forecast: flat(10), sigma, stockNow }, P),
})

describe('statusReason', () => {
  it('explains each status with its numbers', () => {
    expect(statusReason(rec(20), P)).toMatch(/^Stock \(20\) is below .* 7-day lead time .*\(74\.4\)/)
    expect(statusReason(rec(100), P)).toMatch(/covers the 7-day lead time but not the target of 146\.2 for the next 14 days.*order 47 units/)
    expect(statusReason(rec(500), P)).toMatch(/already covers the target/)
  })
})

describe('stockoutDay', () => {
  it('finds the first day demand exceeds stock', () => {
    expect(stockoutDay(10, [3, 3, 3, 3])).toBe(4)
    expect(stockoutDay(12, [3, 3, 3, 3])).toBeNull()
    expect(stockoutDay(0, [0, 1])).toBe(2)
  })
})

describe('compare models in the URL', () => {
  const models = ['XGBoost', 'LSTM', 'TFT', 'TFT (bias-corrected)']
  it('round-trips names with spaces and parentheses and drops the primary and unknown ones', () => {
    const p = writeCompare(new URLSearchParams('model=TFT'), ['TFT (bias-corrected)', 'LSTM'])
    expect(p.get('model')).toBe('TFT')
    expect(parseCompare(p, models, 'TFT')).toEqual(['LSTM', 'TFT (bias-corrected)'])
    expect(parseCompare(new URLSearchParams('cmp=Nope&cmp=XGBoost'), models, 'XGBoost')).toEqual([])
  })
})
