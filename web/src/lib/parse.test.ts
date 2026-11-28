import { describe, expect, it } from 'vitest'
import { loadAppDataFromDisk, readAppDataFile } from '../test/appDataFromDisk'
import { deptOf, parseAccuracyByLevel, parseCsv, parseIntervals, parseMeta, parseSimulation } from './parse'

describe('data layer on the real export', () => {
  const data = loadAppDataFromDisk()

  it('parses meta.json', () => {
    expect(data.meta).toMatchObject({
      state: 'CA',
      stores: ['CA_1', 'CA_2', 'CA_3', 'CA_4'],
      category: 'FOODS',
      testStart: '2016-04-25',
      testEnd: '2016-05-22',
    })
    expect(data.models).toContain(data.meta.bestModel)
  })

  it('has 1,200 complete series with 28 test days and 112 history days', () => {
    expect(data.series.size).toBe(1200)
    expect(data.seriesList).toHaveLength(1200)
    expect(data.testDates).toHaveLength(28)
    expect(data.testDates[0]).toBe(data.meta.testStart)
    expect(data.testDates.at(-1)).toBe(data.meta.testEnd)
    expect(data.historyDates).toHaveLength(112)
    expect(data.historyDates.at(-1)).toBe('2016-04-24') // "today" in the app
    expect(data.models).toHaveLength(8)
    const s = data.series.get('CA_1|FOODS_1_004')!
    expect(s.deptId).toBe('FOODS_1')
    expect(s.forecasts.XGBoost.slice(0, 2)).toEqual([5.37, 6.74])
    expect(s.actual.slice(0, 2)).toEqual([0, 4])
    expect(s.history[0]).toBe(11)
  })

  it('store and state totals agree with the series', () => {
    const sumActual = (t: number) => data.seriesList.reduce((acc, s) => acc + s.actual[t], 0)
    expect(data.stateTotal.actual[0]).toBeCloseTo(sumActual(0), 0)
    expect(data.storeTotals.size).toBe(4)
    const stores = [...data.storeTotals.values()]
    expect(stores.reduce((acc, t) => acc + t.history[111], 0)).toBe(data.stateTotal.history[111])
    for (const m of data.models) {
      expect(Math.abs(stores.reduce((acc, t) => acc + t.forecasts[m][5], 0) - data.stateTotal.forecasts[m][5])).toBeLessThan(1)
    }
  })

  it('parses the result tables, including empty first-column headers', () => {
    expect(data.modelComparison).toHaveLength(8)
    const tft = data.modelComparison.find((r) => r.model === 'TFT')!
    expect(tft.wapeTest).toBeCloseTo(0.482, 3)
    expect(tft.wapeGainPct).toBeCloseTo(9.34, 2)
    expect(data.accuracyByLevel).toHaveLength(8)
    expect(data.accuracyByLevel.every((r) => r.model && r.itemStoreDaily > 0)).toBe(true)
    expect(data.simulation).toHaveLength(9)
    expect(data.simulation.find((r) => r.model === 'LSTM')!.lostSales).toBe(12244)
  })

  it('parses intervals_series.csv when present', () => {
    const idx = parseIntervals(readAppDataFile('intervals_series.csv'), data.testDates)
    expect(idx.size).toBe(1200)
    const band = idx.get('CA_1|FOODS_1_004')!
    expect(Object.keys(band).sort()).toEqual(['DeepAR', 'DeepAR (bias-corrected)', 'TFT', 'TFT (bias-corrected)'])
    expect(band.TFT.hi95[0]).toBe(4.21)
    expect(band.TFT.lo80.every((v) => !Number.isNaN(v))).toBe(true)
  })
})

describe('parsing edge cases', () => {
  it('derives department from item id', () => {
    expect(deptOf('FOODS_3_090')).toBe('FOODS_3')
  })

  it('reads the model from an unnamed first column', () => {
    const rows = parseSimulation(',stockout item-days,lost sales (units),fill rate,avg stock (units/series)\nLSTM,1,2,0.9,3\n')
    expect(rows).toEqual([{ model: 'LSTM', stockoutItemDays: 1, lostSales: 2, fillRate: 0.9, avgStock: 3 }])
    const acc = parseAccuracyByLevel('model,"item-store, daily","item-store, 7-day","store total, daily","state total, daily"\nTFT,0.5,0.3,0.1,0.05\n')
    expect(acc[0].model).toBe('TFT')
  })

  it('keeps ids and dates as strings', () => {
    const { rows } = parseCsv('store_id,item_id,date,sales\nCA_1,FOODS_1_004,2016-01-04,11\n')
    expect(rows[0]).toEqual({ store_id: 'CA_1', item_id: 'FOODS_1_004', date: '2016-01-04', sales: 11 })
  })

  it('reports missing columns and meta fields clearly', () => {
    expect(() => parseSimulation('model,foo\nA,1\n')).toThrow(/missing column/)
    expect(() => parseMeta('{"state":"CA"}')).toThrow(/missing/)
  })

  it('accepts an empty transfers file (header only)', () => {
    expect(parseCsv('item_id,from_store,to_store,units\n').rows).toEqual([])
  })
})
