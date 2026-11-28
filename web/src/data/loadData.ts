// Fetches the exported files from public/data/ and parses them once.
import { buildAppData, parseIntervals, type RawFiles } from '../lib/parse'
import type { AppData, IntervalsIndex } from '../lib/types'

const DATA_URL = `${import.meta.env.BASE_URL}data/`

const FILES: Record<keyof RawFiles, string> = {
  meta: 'meta.json',
  forecastSeries: 'forecast_series.csv',
  historySeries: 'history_series.csv',
  inventoryInputs: 'inventory_inputs.csv',
  forecastStore: 'forecast_store.csv',
  forecastState: 'forecast_state.csv',
  modelComparison: 'model_comparison.csv',
  accuracyByLevel: 'accuracy_by_level.csv',
  inventorySimulation: 'inventory_simulation.csv',
}

/** Returns the file text, or null when it doesn't exist. SPA fallbacks answer missing files with index.html, so treat HTML as missing. */
async function fetchText(name: string): Promise<string | null> {
  const res = await fetch(DATA_URL + name)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Could not load ${name} (HTTP ${res.status})`)
  if ((res.headers.get('content-type') ?? '').includes('text/html')) return null
  return res.text()
}

export async function loadAppData(): Promise<AppData> {
  const entries = await Promise.all(
    Object.entries(FILES).map(async ([key, name]) => {
      const text = await fetchText(name)
      if (text === null) throw new Error(`Missing data file ${name}. Run "npm run sync-data" to copy app_data/ into public/data/.`)
      return [key, text] as const
    }),
  )
  return buildAppData(Object.fromEntries(entries) as unknown as RawFiles)
}

/** The intervals file is optional: resolves to null when it isn't there. */
export async function loadIntervals(testDates: string[]): Promise<IntervalsIndex | null> {
  const text = await fetchText('intervals_series.csv')
  return text === null ? null : parseIntervals(text, testDates)
}
