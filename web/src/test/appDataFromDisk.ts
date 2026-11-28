// Test helper: reads the exported files straight from ../app_data (the single source of truth).
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { buildAppData, type RawFiles } from '../lib/parse'
import type { AppData } from '../lib/types'

const APP_DATA = fileURLToPath(new URL('../../../app_data/', import.meta.url))

export const readAppDataFile = (name: string) => readFileSync(APP_DATA + name, 'utf-8')

let cached: AppData | null = null

export function loadAppDataFromDisk(): AppData {
  if (cached) return cached
  const raw: RawFiles = {
    meta: readAppDataFile('meta.json'),
    forecastSeries: readAppDataFile('forecast_series.csv'),
    historySeries: readAppDataFile('history_series.csv'),
    inventoryInputs: readAppDataFile('inventory_inputs.csv'),
    forecastStore: readAppDataFile('forecast_store.csv'),
    forecastState: readAppDataFile('forecast_state.csv'),
    modelComparison: readAppDataFile('model_comparison.csv'),
    accuracyByLevel: readAppDataFile('accuracy_by_level.csv'),
    inventorySimulation: readAppDataFile('inventory_simulation.csv'),
  }
  cached = buildAppData(raw)
  return cached
}
