import { describe, expect, it } from 'vitest'
import { categoryLabel, deptLabel, stateLabel, storeLabel, storeList } from './labels'

describe('user-facing labels', () => {
  it('names stores by number', () => {
    expect(storeLabel('CA_1')).toBe('Store 1')
    expect(storeLabel('TX_3')).toBe('Store 3')
    expect(storeLabel('weird')).toBe('weird')
    expect(storeList(['CA_1', 'CA_2', 'CA_3', 'CA_4'])).toBe('Store 1, Store 2, Store 3 and Store 4')
    expect(storeList(['CA_2'])).toBe('Store 2')
  })

  it('spells out state, category and department', () => {
    expect(stateLabel('CA')).toBe('California')
    expect(stateLabel('XX')).toBe('XX')
    expect(categoryLabel('FOODS')).toBe('Foods')
    expect(deptLabel('FOODS_3')).toBe('Foods 3')
    expect(deptLabel('HOUSEHOLD_1')).toBe('Household 1')
  })
})
