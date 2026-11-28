// Chart colors. Each model keeps one color everywhere (color follows the entity, never its rank).
// Slots come from the validated categorical palette (dataviz skill, light mode), in its fixed order;
// the default model and the strongest models get the higher-contrast slots.

const SLOTS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'] as const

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

const FALLBACK = '#8b8b8b'

export const modelColor = (model: string) => {
  const slot = MODEL_SLOT[model]
  return slot === undefined ? FALLBACK : SLOTS[slot]
}

/** Real sales (history and, when revealed, what actually happened). Neutral ink so models own the color. */
export const SALES_COLOR = '#334155'

/** Chart chrome. */
export const CHART = {
  grid: '#e7e7e7',
  axis: '#c2c2c2',
  tick: '#666666',
  forecastWash: '#f1f5f9',
  today: '#94a3b8',
}

/** Status colors are reserved for statuses and always shown with an icon and a label. */
export const STATUS_COLOR = {
  'Shortage risk': '#dc3c3d',
  Reorder: '#fbb315',
  OK: '#0aac23',
} as const
