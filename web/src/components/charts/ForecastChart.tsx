import { useMemo } from 'react'
import { Area, CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useChartPalette } from '../../state/ThemeContext'
import { axisFormatter, fmt1, fmtDateLong, fmtDateShort, fmtInt, niceTicks } from '../../lib/format'
import { ChartLegend, type LegendItem } from './ChartLegend'

export interface ForecastLine {
  model: string
  values: number[]
}

/** Prediction interval drawn as a shaded range behind a model's line. */
export interface ForecastBand {
  model: string
  level: 80 | 95
  lo: number[]
  hi: number[]
}

export interface ForecastChartProps {
  historyDates: string[]
  history: number[]
  /** How many of the most recent history days to draw. */
  historyDays?: number
  testDates: string[]
  actual: number[]
  /** Draws what actually sold in the forecast period. */
  showActual: boolean
  forecasts: ForecastLine[]
  /** Optional range bands (draw the wider one first). */
  bands?: ForecastBand[]
  height?: number
  /** Totals are whole units; single items show one decimal in the tooltip. */
  decimals?: 0 | 1
}

type Row = { date: string; sales?: number } & Record<string, number | [number, number] | string | undefined>

// Model names contain spaces/parentheses, so rows use index keys.
const fKey = (i: number) => `f${i}`
const bKey = (i: number) => `b${i}`
const BAND_OPACITY = { 80: 0.24, 95: 0.12 } as const

/** History + forecast for one series or a total, with "today" marked, optional range bands and an optional "what actually happened" line. */
export function ForecastChart({
  historyDates,
  history,
  historyDays = 56,
  testDates,
  actual,
  showActual,
  forecasts,
  bands = [],
  height = 300,
  decimals = 0,
}: ForecastChartProps) {
  const pal = useChartPalette()
  const start = Math.max(0, historyDates.length - historyDays)
  const today = historyDates.at(-1)

  const rows: Row[] = useMemo(() => {
    const out: Row[] = []
    for (let i = start; i < historyDates.length; i++) out.push({ date: historyDates[i], sales: history[i] })
    testDates.forEach((date, t) => {
      const row: Row = { date, sales: showActual ? actual[t] : undefined }
      forecasts.forEach((f, i) => (row[fKey(i)] = f.values[t]))
      bands.forEach((b, i) => (row[bKey(i)] = [b.lo[t], b.hi[t]]))
      out.push(row)
    })
    return out
  }, [start, historyDates, history, testDates, actual, showActual, forecasts, bands])

  const byDate = useMemo(() => new Map(rows.map((r) => [r.date, r])), [rows])

  // Weekly ticks aligned so "today" gets one.
  const ticks = useMemo(() => {
    const todayIdx = rows.findIndex((r) => r.date === today)
    return rows.filter((_, i) => (i - todayIdx) % 7 === 0).map((r) => r.date)
  }, [rows, today])

  const fmtValue = decimals === 1 ? fmt1 : fmtInt
  const { yTicks, yTick } = useMemo(() => {
    let max = 0
    for (const r of rows)
      for (const [k, v] of Object.entries(r)) {
        if (k === 'date') continue
        const top = Array.isArray(v) ? v[1] : v
        if (typeof top === 'number' && top > max) max = top
      }
    const yTicks = niceTicks(max)
    return { yTicks, yTick: axisFormatter(yTicks.at(-1)!) }
  }, [rows])

  const legend: LegendItem[] = [
    { label: showActual ? 'Actual sales' : 'Sales (history)', color: pal.sales },
    ...forecasts.map((f) => ({ label: `${f.model} forecast`, color: pal.model(f.model) })),
    ...bands.map((b) => ({
      label: `${b.model} ${b.level}% range`,
      color: `${pal.model(b.model)}${b.level === 80 ? '66' : '33'}`,
      outline: pal.model(b.model),
      shape: 'box' as const,
    })),
  ]

  return (
    <div>
      <ChartLegend items={legend} />
      <div style={{ height }} className="mt-2">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 16, right: 28, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={pal.grid} />
            {testDates.length > 0 && (
              <ReferenceArea
                x1={testDates[0]}
                x2={testDates.at(-1)}
                fill={pal.forecastWash}
                fillOpacity={1}
                ifOverflow="extendDomain"
                label={{ value: 'Forecast period', position: 'insideTopRight', fill: pal.tick, fontSize: 11 }}
              />
            )}
            <XAxis
              dataKey="date"
              ticks={ticks}
              tickFormatter={fmtDateShort}
              tick={{ fill: pal.tick, fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: pal.axis }}
              interval={0}
              minTickGap={8}
            />
            <YAxis ticks={yTicks} domain={[0, yTicks.at(-1)!]} tickFormatter={yTick} tick={{ fill: pal.tick, fontSize: 11 }} tickLine={false} axisLine={false} width={48} />
            {today && <ReferenceLine x={today} stroke={pal.today} strokeWidth={1} label={{ value: 'Today', position: 'insideTopLeft', fill: pal.tick, fontSize: 11 }} />}
            <Tooltip
              cursor={{ stroke: pal.today, strokeWidth: 1 }}
              content={({ active, label }) => {
                const row = active && label !== undefined ? byDate.get(String(label)) : undefined
                if (!row) return null
                const isForecast = row.date > (today ?? '')
                const items = [
                  ...(row.sales !== undefined ? [{ name: isForecast ? 'Actual sales' : 'Sales', color: pal.sales, value: row.sales }] : []),
                  ...forecasts
                    .map((f, i) => ({ name: f.model, color: pal.model(f.model), value: row[fKey(i)] as number | undefined }))
                    .filter((x) => x.value !== undefined),
                ]
                const ranges = bands
                  .map((b, i) => ({ name: `${b.model} ${b.level}% range`, range: row[bKey(i)] as [number, number] | undefined }))
                  .filter((x) => x.range)
                return (
                  <div className="min-w-44 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
                    <p className="mb-1.5 font-medium text-slate-500">
                      {fmtDateLong(row.date)}
                      {isForecast ? '' : ' · history'}
                    </p>
                    {items.map((it) => (
                      <div key={it.name} className="flex items-center gap-2 py-0.5">
                        <span className="h-0.5 w-3 rounded" style={{ background: it.color }} />
                        <span className="font-semibold tabular-nums text-slate-900">{fmtValue(it.value as number)}</span>
                        <span className="text-slate-500">{it.name}</span>
                      </div>
                    ))}
                    {ranges.map((r) => (
                      <div key={r.name} className="flex items-center gap-2 py-0.5">
                        <span className="w-3" />
                        <span className="font-semibold tabular-nums text-slate-900">
                          {fmtValue(r.range![0])}–{fmtValue(r.range![1])}
                        </span>
                        <span className="text-slate-500">{r.name}</span>
                      </div>
                    ))}
                  </div>
                )
              }}
            />
            {bands.map((b, i) => (
              <Area
                key={`${b.model}-${b.level}`}
                type="linear"
                dataKey={bKey(i)}
                stroke="none"
                fill={pal.model(b.model)}
                fillOpacity={BAND_OPACITY[b.level]}
                activeDot={false}
                isAnimationActive={false}
              />
            ))}
            <Line
              type="linear"
              dataKey="sales"
              stroke={pal.sales}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, stroke: pal.surface, strokeWidth: 2 }}
              isAnimationActive={false}
              connectNulls={false}
            />
            {forecasts.map((f, i) => (
              <Line
                key={f.model}
                type="linear"
                dataKey={fKey(i)}
                name={f.model}
                stroke={pal.model(f.model)}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, stroke: pal.surface, strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
