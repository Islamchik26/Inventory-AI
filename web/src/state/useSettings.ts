import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { useData } from '../data/DataContext'
import { applySettings, defaultSettings, parseSettings, type Settings, type SettingsContext } from '../lib/settings'

const SETTINGS_KEYS = ['model', 'sl', 'lt']

/** The global controls, read from and written to the URL. */
export function useSettings() {
  const data = useData()
  const [params, setParams] = useSearchParams()
  const ctx: SettingsContext = useMemo(() => ({ models: data.models, meta: data.meta, horizon: data.testDates.length }), [data])
  const { model, serviceLevel, leadTime } = parseSettings(params, ctx)
  const settings: Settings = useMemo(() => ({ model, serviceLevel, leadTime }), [model, serviceLevel, leadTime])
  const defaults = useMemo(() => defaultSettings(ctx), [ctx])

  const update = useCallback(
    (patch: Partial<Settings>) => setParams((prev) => applySettings(prev, { ...parseSettings(prev, ctx), ...patch }, ctx), { replace: true }),
    [setParams, ctx],
  )
  const reset = useCallback(() => update(defaults), [update, defaults])
  const isDefault = model === defaults.model && serviceLevel === defaults.serviceLevel && leadTime === defaults.leadTime

  return { settings, defaults, ctx, update, reset, isDefault }
}

/** The settings part of the current query string ("?model=LSTM&lt=3" or ""), for links that keep the controls. */
export function useSettingsSearch(): string {
  const [params] = useSearchParams()
  const kept = new URLSearchParams()
  for (const key of SETTINGS_KEYS) {
    const v = params.get(key)
    if (v !== null) kept.set(key, v)
  }
  const s = kept.toString()
  return s ? `?${s}` : ''
}
