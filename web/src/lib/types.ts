// Shared data types for the app. Field names mirror the CSVs in app_data/ (see CLAUDE.md §2).

export interface Meta {
  state: string
  stores: string[]
  category: string
  nItems: number
  bestModel: string
  leadTime: number
  review: number
  z: number
  testStart: string
  testEnd: string
}

/** One item in one store, with everything the app needs about it. */
export interface Series {
  /** `store_id|item_id` */
  key: string
  storeId: string
  itemId: string
  deptId: string
  /** Simulated starting stock (M5 has no stock data). */
  stockNow: number
  /** 112 days of sales before the test period, aligned with `AppData.historyDates`. */
  history: number[]
  /** What actually sold in the 28 test days, aligned with `AppData.testDates`. */
  actual: number[]
  /** 28-day forecast per model, aligned with `AppData.testDates`. */
  forecasts: Record<string, number[]>
  /** Std of daily forecast error on the validation period, per model. */
  sigma: Record<string, number>
}

/** Store or state totals: history is summed from the series, forecasts come from the export. */
export interface TotalSeries {
  history: number[]
  actual: number[]
  forecasts: Record<string, number[]>
}

export interface ModelComparisonRow {
  model: string
  maeValid: number
  rmseValid: number
  wapeValid: number
  maeTest: number
  rmseTest: number
  wapeTest: number
  wape7dTest: number
  wape14dTest: number
  biasTest: number
  trainTimeSec: number
  /** Percent number (9.3 means 9.3%), unlike the other fields, which are fractions. */
  wapeGainPct: number
}

export interface AccuracyByLevelRow {
  model: string
  itemStoreDaily: number
  itemStore7d: number
  storeTotalDaily: number
  stateTotalDaily: number
}

export interface SimulationRow {
  model: string
  stockoutItemDays: number
  lostSales: number
  fillRate: number
  avgStock: number
}

export interface IntervalBand {
  lo80: number[]
  hi80: number[]
  lo95: number[]
  hi95: number[]
}

/** series key -> model -> band. Only models with intervals appear. */
export type IntervalsIndex = Map<string, Record<string, IntervalBand>>

export interface AppData {
  meta: Meta
  /** Model names in export order. */
  models: string[]
  historyDates: string[]
  testDates: string[]
  /** Indexed by `store_id|item_id`. */
  series: Map<string, Series>
  /** Same series as `series`, as an array (store, then item order). */
  seriesList: Series[]
  storeTotals: Map<string, TotalSeries>
  stateTotal: TotalSeries
  modelComparison: ModelComparisonRow[]
  accuracyByLevel: AccuracyByLevelRow[]
  simulation: SimulationRow[]
}

export type Status = 'Shortage risk' | 'Reorder' | 'OK'

export interface Transfer {
  itemId: string
  fromStore: string
  toStore: string
  units: number
}
