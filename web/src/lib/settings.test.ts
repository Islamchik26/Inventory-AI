import { describe, expect, it } from 'vitest'
import { axisFormatter, niceTicks, fmtCompact, fmtDateLong, fmtDateShort, fmtDays, fmtInt, fmtPct } from './format'
import { applySettings, maxLeadTime, parseSettings, toInventoryParams, type SettingsContext } from './settings'
import type { Meta } from './types'

const meta: Meta = {
  state: 'CA',
  stores: ['CA_1', 'CA_2'],
  category: 'FOODS',
  nItems: 300,
  bestModel: 'XGBoost',
  leadTime: 7,
  review: 7,
  z: 1.65,
  testStart: '2016-04-25',
  testEnd: '2016-05-22',
}
const ctx: SettingsContext = { meta, models: ['XGBoost', 'LSTM', 'TFT (bias-corrected)'], horizon: 28 }

describe('settings in the URL', () => {
  it('defaults to the notebook settings', () => {
    expect(parseSettings(new URLSearchParams(), ctx)).toEqual({ model: 'XGBoost', serviceLevel: 95, leadTime: 7 })
  })

  it('reads valid values and ignores invalid ones', () => {
    expect(parseSettings(new URLSearchParams('model=LSTM&sl=99&lt=3'), ctx)).toEqual({ model: 'LSTM', serviceLevel: 99, leadTime: 3 })
    expect(parseSettings(new URLSearchParams('model=Nope&sl=80&lt=15'), ctx)).toEqual({ model: 'XGBoost', serviceLevel: 95, leadTime: 7 })
    expect(parseSettings(new URLSearchParams('lt=2.5&sl=abc'), ctx)).toEqual({ model: 'XGBoost', serviceLevel: 95, leadTime: 7 })
  })

  it('round-trips through the URL, leaving defaults out and keeping other params', () => {
    const s = { model: 'TFT (bias-corrected)', serviceLevel: 97.5 as const, leadTime: 10 }
    const params = applySettings(new URLSearchParams('q=foo'), s, ctx)
    expect(params.get('q')).toBe('foo')
    expect(parseSettings(params, ctx)).toEqual(s)
    expect(applySettings(new URLSearchParams('model=LSTM'), { model: 'XGBoost', serviceLevel: 95, leadTime: 7 }, ctx).toString()).toBe('')
  })

  it('caps lead time so L + R fits the forecast horizon', () => {
    expect(maxLeadTime(ctx)).toBe(14)
    expect(maxLeadTime({ ...ctx, horizon: 18 })).toBe(11)
  })

  it('maps settings to inventory parameters', () => {
    expect(toInventoryParams({ model: 'XGBoost', serviceLevel: 95, leadTime: 7 }, meta)).toEqual({ leadTime: 7, review: 7, z: 1.65 })
    expect(toInventoryParams({ model: 'XGBoost', serviceLevel: 90, leadTime: 3 }, meta).z).toBeCloseTo(1.2816, 4)
  })
})

describe('formatting', () => {
  it('formats numbers with thousands separators', () => {
    expect(fmtInt(29555.4)).toBe('29,555')
    expect(fmtCompact(9999)).toBe('9,999')
    expect(fmtCompact(45585)).toBe('45.6K')
    expect(fmtCompact(250000)).toBe('250K')
    expect(fmtPct(0.48154)).toBe('48.2%')
    expect(fmtDays(3e6)).toBe('999+')
    expect(fmtInt(NaN)).toBe('–')
    expect([0, 2500, 7500, 10000].map(axisFormatter(10000))).toEqual(['0', '2.5K', '7.5K', '10K'])
    expect([0, 2500].map(axisFormatter(9000))).toEqual(['0', '2,500'])
    expect(niceTicks(2550)).toEqual([0, 1000, 2000, 3000])
    expect(niceTicks(1290)).toEqual([0, 500, 1000, 1500])
    expect(niceTicks(9800)).toEqual([0, 2500, 5000, 7500, 10000])
    expect(niceTicks(6.2)).toEqual([0, 2, 4, 6, 8])
    expect(niceTicks(0)).toEqual([0, 1])
  })

  it('formats ISO days without time-zone shifts', () => {
    expect(fmtDateShort('2016-04-24')).toBe('24 Apr')
    expect(fmtDateLong('2016-04-24')).toBe('Sun, 24 Apr 2016')
  })
})
