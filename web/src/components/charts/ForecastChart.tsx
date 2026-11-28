import { useMemo } from 'react'
import { CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CHART, SALES_COLOR, modelColor } from '../../lib/colors'
import { axisFormatter, fmt1, fmtDateLong, fmtDateShort, fmtInt, niceTicks } from '../../lib/format'
import { ChartLegend, type LegendItem } from './ChartLegend'

export interface ForecastLine {
  model: string
  values: number[]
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
  height?: number
  /** Totals are whole units; single items show one decimal in the tooltip. */
  decimals?: 0 | 1
}

type Row = { date: string; sales?: number } & Record<string, number | string | undefined>

const fKey = (i: number) => `f${i}` // model names contain spaces/parentheses, so use index keys

/** History + forecast for one series or a total, with "today" marked and an optional "what actually happened" line. */
export function ForecastChart({ historyDates, history, historyDays = 56, testDates, actual, showActual, forecasts, height = 300, decimals = 0 }: ForecastChartProps) {
  const start = Math.max(0, historyDates.length - historyDays)
  const today = historyDates.at(-1)

  const rows: Row[] = useMemo(() => {
    const out: Row[] = []
    for (let i = start; i < historyDates.length; i++) out.push({ date: historyDates[i], sales: history[i] })
    testDates.forEach((date, t) => {
      const row: Row = { date, sales: showActual ? actual[t] : undefined }
      forecasts.forEach((f, i) => (row[fKey(i)] = f.values[t]))
      out.push(row)
    })
    return out
  }, [start, historyDates, history, testDates, actual, showActual, forecasts])

  const byDate = useMemo(() => new Map(rows.map((r) => [r.date, r])), [rows])

  // Weekly ticks aligned so "today" gets one.
  const ticks = useMemo(() => {
    const todayIdx = rows.findIndex((r) => r.date === today)
    return rows.filter((_, i) => (i - todayIdx) % 7 === 0).map((r) => r.date)
  }, [rows, today])

  const fmtValue = decimals === 1 ? fmt1 : fmtInt
  const { yTicks, yTick } = useMemo(() => {
    let max = 0
    for (const r of rows) for (const [k, v] of Object.entries(r)) if (k !== 'date' && typeof v === 'number' && v > max) max = v
    const yTicks = niceTicks(max)
    return { yTicks, yTick: axisFormatter(yTicks.at(-1)!) }
  }, [rows])
  const legend: LegendItem[] = [
    { label: showActual ? 'Actual sales' : 'Sales (history)', color: SALES_COLOR },
    ...forecasts.map((f) => ({ label: `${f.model} forecast`, color: modelColor(f.model) })),
  ]

  return (
    <div>
      <ChartLegend items={legend} />
      <div style={{ height }} className="mt-2">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 16, right: 28, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={CHART.grid} />
            {testDates.length > 0 && (
              <ReferenceArea
                x1={testDates[0]}
                x2={testDates.at(-1)}
                fill={CHART.forecastWash}
                fillOpacity={1}
                ifOverflow="extendDomain"
                label={{ value: 'Forecast period', position: 'insideTopRight', fill: CHART.tick, fontSize: 11 }}
              />
            )}
            <XAxis
              dataKey="date"
              ticks={ticks}
              tickFormatter={fmtDateShort}
              tick={{ fill: CHART.tick, fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: CHART.axis }}
              interval={0}
              minTickGap={8}
            />
            <YAxis ticks={yTicks} domain={[0, yTicks.at(-1)!]} tickFormatter={yTick} tick={{ fill: CHART.tick, fontSize: 11 }} tickLine={false} axisLine={false} width={48} />
            {today && <ReferenceLine x={today} stroke={CHART.today} strokeWidth={1} label={{ value: 'Today', position: 'insideTopLeft', fill: CHART.tick, fontSize: 11 }} />}
            <Tooltip
              cursor={{ stroke: CHART.today, strokeWidth: 1 }}
              content={({ active, label }) => {
                const row = active && label !== undefined ? byDate.get(String(label)) : undefined
                if (!row) return null
                const isForecast = row.date > (today ?? '')
                const items = [
                  ...(row.sales !== undefined ? [{ name: isForecast ? 'Actual sales' : 'Sales', color: SALES_COLOR, value: row.sales }] : []),
                  ...forecasts.map((f, i) => ({ name: f.model, color: modelColor(f.model), value: row[fKey(i)] as number | undefined })).filter((x) => x.value !== undefined),
                ]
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
                  </div>
                )
              }}
            />
            <Line
              type="linear"
              dataKey="sales"
              stroke={SALES_COLOR}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2 }}
              isAnimationActive={false}
              connectNulls={false}
            />
            {forecasts.map((f, i) => (
              <Line
                key={f.model}
                type="linear"
                dataKey={fKey(i)}
                name={f.model}
                stroke={modelColor(f.model)}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
