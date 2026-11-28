// Number and date formatting used across the UI.

const intFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const oneDecFmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/** 12345.6 -> "12,346" */
export const fmtInt = (x: number) => (Number.isFinite(x) ? intFmt.format(Math.round(x)) : '–')

/** 1234.56 -> "1,234.6" */
export const fmt1 = (x: number) => (Number.isFinite(x) ? oneDecFmt.format(x) : '–')

/** Axis-style compact numbers: in full under 10,000, then 10K, 12.5K, 1.2M. */
export function fmtCompact(x: number): string {
  if (!Number.isFinite(x)) return '–'
  const a = Math.abs(x)
  if (a < 10_000) return fmtInt(x)
  if (a < 1_000_000) return `${+(x / 1000).toFixed(a < 100_000 ? 1 : 0)}K`
  return `${+(x / 1_000_000).toFixed(1)}M`
}

/** One tick style per axis: in full when the axis stays under 10,000, otherwise compact for every tick (0, 2.5K, 10K). */
export function axisFormatter(axisMax: number): (x: number) => string {
  if (axisMax < 10_000) return fmtInt
  if (axisMax < 1_000_000) return (x) => (x === 0 ? '0' : `${+(x / 1000).toFixed(1)}K`)
  return (x) => (x === 0 ? '0' : `${+(x / 1_000_000).toFixed(1)}M`)
}

/** Round axis ticks from 0: step is 1, 2, 2.5 or 5 × 10^n, with at most `maxTicks` intervals. */
export function niceTicks(max: number, maxTicks = 4): number[] {
  if (!(max > 0)) return [0, 1]
  const raw = max / maxTicks
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw)!
  const ticks: number[] = []
  for (let t = 0; t < max + step - 1e-9; t += step) ticks.push(+t.toFixed(10))
  return ticks
}

/** Round ticks covering [min, max] (not forced to start at 0), step 1, 2, 2.5 or 5 × 10^n. */
export function niceScale(min: number, max: number, maxTicks = 6): number[] {
  if (!(max > min)) return [min - 1, min, min + 1]
  const raw = (max - min) / maxTicks
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw)!
  const ticks: number[] = []
  for (let t = Math.floor(min / step) * step; t < max + step - 1e-9; t += step) ticks.push(+t.toFixed(10))
  return ticks
}

/** Fraction -> percent: 0.48154 -> "48.2%" */
export const fmtPct = (fraction: number, digits = 1) => (Number.isFinite(fraction) ? `${(fraction * 100).toFixed(digits)}%` : '–')

/** Days of cover, capped so "no forecast demand" doesn't print a 7-digit number. */
export const fmtDays = (days: number) => (!Number.isFinite(days) ? '–' : days > 999 ? '999+' : fmt1(days))

// Dates are ISO day strings (YYYY-MM-DD). Format them in UTC so the user's time zone never shifts the day.
const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`)
const shortFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const longFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const mediumFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/** "2016-04-24" -> "24 Apr" */
export const fmtDateShort = (iso: string) => shortFmt.format(toDate(iso))
/** "2016-04-24" -> "Sun, 24 Apr 2016" */
export const fmtDateLong = (iso: string) => longFmt.format(toDate(iso))
/** "2016-04-24" -> "24 Apr 2016" */
export const fmtDate = (iso: string) => mediumFmt.format(toDate(iso))
