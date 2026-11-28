// Global controls (model, service level, lead time), stored in the URL so views can be shared.
import type { InventoryParams } from './inventory'
import { DEFAULT_SERVICE_LEVEL, SERVICE_LEVELS, zForServiceLevel, type ServiceLevel } from './serviceLevel'
import type { Meta } from './types'

export interface Settings {
  model: string
  serviceLevel: ServiceLevel
  leadTime: number
}

export const LEAD_TIME_MIN = 1
export const LEAD_TIME_MAX = 14

export interface SettingsContext {
  models: string[]
  meta: Meta
  /** Forecast horizon in days (L + R must fit inside it). */
  horizon: number
}

export function defaultSettings({ meta }: SettingsContext): Settings {
  return { model: meta.bestModel, serviceLevel: DEFAULT_SERVICE_LEVEL, leadTime: meta.leadTime }
}

/** Longest lead time allowed: the UI limit, and L + R must fit in the forecast horizon. */
export const maxLeadTime = ({ meta, horizon }: SettingsContext) => Math.max(LEAD_TIME_MIN, Math.min(LEAD_TIME_MAX, horizon - meta.review))

/** Reads settings from URL params; anything missing or invalid falls back to the default. */
export function parseSettings(params: URLSearchParams, ctx: SettingsContext): Settings {
  const d = defaultSettings(ctx)
  const model = params.get('model')
  const sl = Number(params.get('sl'))
  const lt = Number(params.get('lt'))
  return {
    model: model && ctx.models.includes(model) ? model : d.model,
    serviceLevel: (SERVICE_LEVELS as readonly number[]).includes(sl) ? (sl as ServiceLevel) : d.serviceLevel,
    leadTime: Number.isInteger(lt) && lt >= LEAD_TIME_MIN && lt <= maxLeadTime(ctx) ? lt : d.leadTime,
  }
}

/** Writes settings into URL params, leaving out defaults so plain URLs stay clean. Other params are kept. */
export function applySettings(params: URLSearchParams, s: Settings, ctx: SettingsContext): URLSearchParams {
  const d = defaultSettings(ctx)
  const next = new URLSearchParams(params)
  const set = (key: string, value: string | number, def: string | number) => (value === def ? next.delete(key) : next.set(key, String(value)))
  set('model', s.model, d.model)
  set('sl', s.serviceLevel, d.serviceLevel)
  set('lt', s.leadTime, d.leadTime)
  return next
}

export function toInventoryParams(s: Settings, meta: Meta): InventoryParams {
  return { leadTime: s.leadTime, review: meta.review, z: zForServiceLevel(s.serviceLevel, meta.z) }
}
