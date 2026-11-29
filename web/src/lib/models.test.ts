import { describe, expect, it } from 'vitest'
import { loadAppDataFromDisk } from '../test/appDataFromDisk'
import { niceScale } from './format'
import { bestIndexes, buildFindings, isReference } from './models'

describe('bestIndexes', () => {
  it('finds min, max and closest-to-1, including ties, ignoring NaN', () => {
    expect([...bestIndexes([3, 1, 2, 1], 'min')]).toEqual([1, 3])
    expect([...bestIndexes([3, NaN, 5], 'max')]).toEqual([2])
    expect([...bestIndexes([0.86, 0.973, 1.05], 'closestTo1')]).toEqual([1])
    expect(bestIndexes([NaN], 'min').size).toBe(0)
  })

  it('recognizes the reference row', () => {
    expect(isReference('Perfect forecast (reference)')).toBe(true)
    expect(isReference('LSTM')).toBe(false)
  })
})

describe('buildFindings on the real export', () => {
  const data = loadAppDataFromDisk()
  const findings = buildFindings(data.meta, data.modelComparison, data.simulation)
  const text = findings.map((f) => `${f.title}: ${f.body}`).join('\n')

  it('reproduces the key findings in CLAUDE.md §5', () => {
    expect(findings).toHaveLength(5)
    expect(findings[0].title).toBe('Best daily accuracy: TFT')
    expect(text).toContain('9.3% lower than the 28-day moving-average baseline')
    expect(findings[1].title).toBe('Best for inventory decisions: LSTM')
    expect(text).toContain('fewest lost sales (12,244 units) and the highest fill rate (93.6%)')
    expect(text).toContain('about 13% below actual sales')
    expect(text).toContain("cut TFT's lost sales by 17%")
    expect(findings[3].title).toBe('Validation picked XGBoost')
    expect(text).toContain('On the test period LSTM did better')
    expect(text).toContain('no accuracy gain on Store 1')
    expect(text).toContain('28.2% vs 27.8%')
  })
})

describe('niceScale', () => {
  it('covers the range with round ticks', () => {
    expect(niceScale(40.55, 49.33)).toEqual([40, 42, 44, 46, 48, 50])
    expect(niceScale(12244, 16752)).toEqual([12000, 13000, 14000, 15000, 16000, 17000])
    expect(niceScale(5, 5)).toEqual([4, 5, 6])
  })
})
