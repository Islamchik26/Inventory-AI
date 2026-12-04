// Chart colors. Each model keeps one color everywhere (color follows the entity, never its rank).
// Slots come from the validated categorical palette (dataviz skill), in its fixed order. Dark mode uses the
// same hues stepped for a dark surface (validated against #0f172a), not an automatic inversion.
import type { Theme } from './theme'

const SLOTS: Record<Theme, readonly string[]> = {
  light: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'],
  dark: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'],
}

const MODEL_SLOT: Record<string, number> = {
  XGBoost: 0, // blue
  LSTM: 1, // orange
  TFT: 2, // aqua
  DeepAR: 3, // yellow
  'TFT (bias-corrected)': 4, // magenta
  'DeepAR (bias-corrected)': 5, // green
  'Moving average (28d)': 6, // violet
  'Seasonal naive': 7, // red
}

export interface ChartPalette {
  /** Color of a model's line, band, marker and legend key. */
  model: (model: string) => string
  /** Real sales (history and, when revealed, what actually happened): neutral ink so models own the color. */
  sales: string
  grid: string
  axis: string
  tick: string
  /** Shaded forecast period. */
  forecastWash: string
  /** "Today" line and hover cursor. */
  today: string
  /** Chart surface: rings around markers use it so they read as a gap. */
  surface: string
  /** Direct labels inside charts. */
  label: string
  /** Legend key of a model that is switched off. */
  inactive: string
}

const CHROME: Record<Theme, Omit<ChartPalette, 'model'>> = {
  light: { sales: '#334155', grid: '#e7e7e7', axis: '#c2c2c2', tick: '#666666', forecastWash: '#f1f5f9', today: '#94a3b8', surface: '#ffffff', label: '#334155', inactive: '#cbd5e1' },
  dark: { sales: '#e2e8f0', grid: '#243049', axis: '#334155', tick: '#94a3b8', forecastWash: '#16213a', today: '#64748b', surface: '#0f172a', label: '#cbd5e1', inactive: '#475569' },
}

const FALLBACK = '#8b8b8b'

export function chartPalette(theme: Theme): ChartPalette {
  const slots = SLOTS[theme]
  return {
    ...CHROME[theme],
    model: (m) => {
      const slot = MODEL_SLOT[m]
      return slot === undefined ? FALLBACK : slots[slot]
    },
  }
}

/** Status colors are reserved for statuses and always shown with an icon and a label (same in both themes). */
export const STATUS_COLOR = {
  'Shortage risk': '#dc3c3d',
  Reorder: '#fbb315',
  OK: '#0aac23',
} as const
