// Pure parsing: CSV/JSON text in, typed structures out. No fetch, no DOM, so tests can use it with fs.
import Papa from 'papaparse'
import type {
  AccuracyByLevelRow,
  AppData,
  IntervalBand,
  IntervalsIndex,
  Meta,
  ModelComparisonRow,
  Series,
  SimulationRow,
  TotalSeries,
} from './types'

type Row = Record<string, unknown>

/** Columns that must stay strings even when they look numeric. */
const STRING_COLUMNS = new Set(['store_id', 'item_id', 'dept_id', 'date', 'model', 'status', 'from_store', 'to_store', ''])

export const seriesKey = (storeId: string, itemId: string) => `${storeId}|${itemId}`

/** `FOODS_1_004` -> `FOODS_1` (the department is the item id without its last part). */
export const deptOf = (itemId: string) => itemId.slice(0, itemId.lastIndexOf('_'))

export interface ParsedCsv {
  fields: string[]
  rows: Row[]
}

export function parseCsv(text: string, fileName = 'CSV'): ParsedCsv {
  const result = Papa.parse<Row>(text.replace(/^﻿/, ''), {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: (field) => !STRING_COLUMNS.has(String(field)),
  })
  const fatal = result.errors.find((e) => e.type !== 'FieldMismatch' || e.code !== 'TooFewFields')
  if (fatal) throw new Error(`${fileName}: ${fatal.message} (row ${fatal.row ?? '?'})`)
  return { fields: result.meta.fields ?? [], rows: result.data }
}

function requireColumns(csv: ParsedCsv, columns: string[], fileName: string) {
  const missing = columns.filter((c) => !csv.fields.includes(c))
  if (missing.length) throw new Error(`${fileName}: missing column(s) ${missing.join(', ')}`)
}

function num(v: unknown): number {
  if (typeof v === 'number') return v
  if (v === null || v === undefined || v === '') return NaN
  return Number(v)
}

const str = (v: unknown) => (v === null || v === undefined ? '' : String(v))

export function parseMeta(json: string): Meta {
  const m = JSON.parse(json) as Record<string, unknown>
  for (const k of ['state', 'stores', 'category', 'best_model', 'lead_time', 'review', 'z', 'test_start', 'test_end']) {
    if (!(k in m)) throw new Error(`meta.json: missing "${k}"`)
  }
  return {
    state: str(m.state),
    stores: str(m.stores).split(',').map((s) => s.trim()).filter(Boolean),
    category: str(m.category),
    nItems: num(m.n_items),
    bestModel: str(m.best_model),
    leadTime: num(m.lead_time),
    review: num(m.review),
    z: num(m.z),
    testStart: str(m.test_start),
    testEnd: str(m.test_end),
  }
}

const sortedUnique = (values: string[]) => [...new Set(values)].sort()
const indexOf = (values: string[]) => new Map(values.map((v, i) => [v, i]))
const filled = (n: number) => new Array<number>(n).fill(NaN)

export interface RawFiles {
  meta: string
  forecastSeries: string
  historySeries: string
  inventoryInputs: string
  forecastStore: string
  forecastState: string
  modelComparison: string
  accuracyByLevel: string
  inventorySimulation: string
}

export function buildAppData(raw: RawFiles): AppData {
  const meta = parseMeta(raw.meta)

  // --- series-level forecasts (defines the models and the test dates)
  const fc = parseCsv(raw.forecastSeries, 'forecast_series.csv')
  requireColumns(fc, ['store_id', 'item_id', 'date', 'actual'], 'forecast_series.csv')
  const models = fc.fields.filter((f) => !['store_id', 'item_id', 'date', 'actual'].includes(f))
  if (!models.length) throw new Error('forecast_series.csv: no model columns')
  if (!models.includes(meta.bestModel)) throw new Error(`meta.json: best_model "${meta.bestModel}" has no forecast column`)
  const testDates = sortedUnique(fc.rows.map((r) => str(r.date)))
  const testIdx = indexOf(testDates)

  // --- inventory inputs create the series
  const inv = parseCsv(raw.inventoryInputs, 'inventory_inputs.csv')
  requireColumns(inv, ['store_id', 'item_id', 'stock_now', ...models.map((m) => `sigma_${m}`)], 'inventory_inputs.csv')
  const series = new Map<string, Series>()
  for (const r of inv.rows) {
    const storeId = str(r.store_id)
    const itemId = str(r.item_id)
    const key = seriesKey(storeId, itemId)
    series.set(key, {
      key,
      storeId,
      itemId,
      deptId: deptOf(itemId),
      stockNow: num(r.stock_now),
      history: [],
      actual: filled(testDates.length),
      forecasts: Object.fromEntries(models.map((m) => [m, filled(testDates.length)])),
      sigma: Object.fromEntries(models.map((m) => [m, num(r[`sigma_${m}`])])),
    })
  }

  for (const r of fc.rows) {
    const s = series.get(seriesKey(str(r.store_id), str(r.item_id)))
    if (!s) continue
    const t = testIdx.get(str(r.date))!
    s.actual[t] = num(r.actual)
    for (const m of models) s.forecasts[m][t] = num(r[m])
  }

  // --- history
  const hist = parseCsv(raw.historySeries, 'history_series.csv')
  requireColumns(hist, ['store_id', 'item_id', 'date', 'sales'], 'history_series.csv')
  const historyDates = sortedUnique(hist.rows.map((r) => str(r.date)))
  const histIdx = indexOf(historyDates)
  for (const s of series.values()) s.history = filled(historyDates.length)
  for (const r of hist.rows) {
    const s = series.get(seriesKey(str(r.store_id), str(r.item_id)))
    if (s) s.history[histIdx.get(str(r.date))!] = num(r.sales)
  }

  const seriesList = [...series.values()].sort((a, b) =>
    a.storeId === b.storeId ? a.itemId.localeCompare(b.itemId) : a.storeId.localeCompare(b.storeId),
  )
  const incomplete = seriesList.filter(
    (s) => s.actual.some(Number.isNaN) || s.history.some(Number.isNaN) || models.some((m) => s.forecasts[m].some(Number.isNaN)),
  )
  if (incomplete.length) throw new Error(`${incomplete.length} series have missing forecast or history values (e.g. ${incomplete[0].key})`)

  // --- store and state totals
  const sumHistory = (list: Series[]) => historyDates.map((_, i) => list.reduce((acc, s) => acc + s.history[i], 0))

  const parseTotals = (csv: ParsedCsv, fileName: string, history: number[], filter?: (r: Row) => boolean): TotalSeries => {
    requireColumns(csv, ['date', 'actual', ...models], fileName)
    const total: TotalSeries = {
      history,
      actual: filled(testDates.length),
      forecasts: Object.fromEntries(models.map((m) => [m, filled(testDates.length)])),
    }
    for (const r of csv.rows) {
      if (filter && !filter(r)) continue
      const t = testIdx.get(str(r.date))
      if (t === undefined) continue
      total.actual[t] = num(r.actual)
      for (const m of models) total.forecasts[m][t] = num(r[m])
    }
    return total
  }

  const storeCsv = parseCsv(raw.forecastStore, 'forecast_store.csv')
  requireColumns(storeCsv, ['store_id'], 'forecast_store.csv')
  const storeTotals = new Map<string, TotalSeries>()
  for (const storeId of meta.stores) {
    const list = seriesList.filter((s) => s.storeId === storeId)
    storeTotals.set(
      storeId,
      parseTotals(storeCsv, 'forecast_store.csv', sumHistory(list), (r) => str(r.store_id) === storeId),
    )
  }
  const stateTotal = parseTotals(parseCsv(raw.forecastState, 'forecast_state.csv'), 'forecast_state.csv', sumHistory(seriesList))

  return {
    meta,
    models,
    historyDates,
    testDates,
    series,
    seriesList,
    storeTotals,
    stateTotal,
    modelComparison: parseModelComparison(raw.modelComparison),
    accuracyByLevel: parseAccuracyByLevel(raw.accuracyByLevel),
    simulation: parseSimulation(raw.inventorySimulation),
  }
}

export function parseModelComparison(text: string): ModelComparisonRow[] {
  const csv = parseCsv(text, 'model_comparison.csv')
  const cols = ['model', 'MAE valid', 'RMSE valid', 'WAPE valid', 'MAE test', 'RMSE test', 'WAPE test', 'WAPE 7-day test', 'WAPE 14-day test', 'bias test', 'train time (s)', 'WAPE gain vs baseline']
  requireColumns(csv, cols, 'model_comparison.csv')
  return csv.rows.map((r) => ({
    model: str(r.model),
    maeValid: num(r['MAE valid']),
    rmseValid: num(r['RMSE valid']),
    wapeValid: num(r['WAPE valid']),
    maeTest: num(r['MAE test']),
    rmseTest: num(r['RMSE test']),
    wapeTest: num(r['WAPE test']),
    wape7dTest: num(r['WAPE 7-day test']),
    wape14dTest: num(r['WAPE 14-day test']),
    biasTest: num(r['bias test']),
    trainTimeSec: num(r['train time (s)']),
    wapeGainPct: num(r['WAPE gain vs baseline']),
  }))
}

/** The model name sits in the first column, whose header may be empty. */
const firstColumn = (csv: ParsedCsv) => csv.fields[0] ?? ''

export function parseAccuracyByLevel(text: string): AccuracyByLevelRow[] {
  const csv = parseCsv(text, 'accuracy_by_level.csv')
  const cols = ['item-store, daily', 'item-store, 7-day', 'store total, daily', 'state total, daily']
  requireColumns(csv, cols, 'accuracy_by_level.csv')
  const m = firstColumn(csv)
  return csv.rows.map((r) => ({
    model: str(r[m]),
    itemStoreDaily: num(r[cols[0]]),
    itemStore7d: num(r[cols[1]]),
    storeTotalDaily: num(r[cols[2]]),
    stateTotalDaily: num(r[cols[3]]),
  }))
}

export function parseSimulation(text: string): SimulationRow[] {
  const csv = parseCsv(text, 'inventory_simulation.csv')
  const cols = ['stockout item-days', 'lost sales (units)', 'fill rate', 'avg stock (units/series)']
  requireColumns(csv, cols, 'inventory_simulation.csv')
  const m = firstColumn(csv)
  return csv.rows.map((r) => ({
    model: str(r[m]),
    stockoutItemDays: num(r[cols[0]]),
    lostSales: num(r[cols[1]]),
    fillRate: num(r[cols[2]]),
    avgStock: num(r[cols[3]]),
  }))
}

/** Parses the optional intervals file. Columns look like `TFT|lo80`, `TFT (bias-corrected)|hi95`. */
export function parseIntervals(text: string, testDates: string[]): IntervalsIndex {
  const csv = parseCsv(text, 'intervals_series.csv')
  requireColumns(csv, ['store_id', 'item_id', 'date'], 'intervals_series.csv')
  const bounds = ['lo80', 'hi80', 'lo95', 'hi95'] as const
  const models = sortedUnique(
    csv.fields.filter((f) => f.includes('|')).map((f) => f.slice(0, f.lastIndexOf('|'))),
  ).filter((m) => bounds.every((b) => csv.fields.includes(`${m}|${b}`)))
  const testIdx = indexOf(testDates)
  const index: IntervalsIndex = new Map()
  for (const r of csv.rows) {
    const t = testIdx.get(str(r.date))
    if (t === undefined) continue
    const key = seriesKey(str(r.store_id), str(r.item_id))
    let entry = index.get(key)
    if (!entry) {
      entry = Object.fromEntries(
        models.map((m) => [m, { lo80: filled(testDates.length), hi80: filled(testDates.length), lo95: filled(testDates.length), hi95: filled(testDates.length) }]),
      ) as Record<string, IntervalBand>
      index.set(key, entry)
    }
    for (const m of models) for (const b of bounds) entry[m][b][t] = num(r[`${m}|${b}`])
  }
  return index
}
