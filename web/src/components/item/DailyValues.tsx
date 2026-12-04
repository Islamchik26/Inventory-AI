import { useChartPalette } from '../../state/ThemeContext'
import { fmt1, fmtDateLong } from '../../lib/format'
import type { ForecastBand, ForecastLine } from '../charts/ForecastChart'

/** The chart's forecast-period values as a table (readable without hovering). */
export function DailyValues({ dates, actual, showActual, forecasts, bands }: { dates: string[]; actual: number[]; showActual: boolean; forecasts: ForecastLine[]; bands: ForecastBand[] }) {
  const pal = useChartPalette()
  return (
    <details className="group rounded-xl border border-slate-200 bg-white shadow-sm">
      <summary className="cursor-pointer list-none px-5 py-3 text-sm font-medium text-slate-700 outline-none select-none hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-teal-600">
        <span className="mr-1 inline-block transition-transform group-open:rotate-90">›</span> Daily forecast values (table)
      </summary>
      <div className="max-h-96 overflow-auto border-t border-slate-200">
        <table className="w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="[&>th]:sticky [&>th]:top-0 [&>th]:border-b [&>th]:border-slate-200 [&>th]:bg-slate-50 [&>th]:px-3 [&>th]:py-1.5 [&>th]:text-xs [&>th]:font-medium [&>th]:whitespace-nowrap [&>th]:text-slate-600">
              <th scope="col" className="pl-5 text-left">
                Date
              </th>
              {showActual && (
                <th scope="col" className="text-right">
                  Actual
                </th>
              )}
              {forecasts.map((f) => (
                <th key={f.model} scope="col" className="text-right">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-3 rounded" style={{ background: pal.model(f.model) }} />
                    {f.model}
                  </span>
                </th>
              ))}
              {bands.map((b) => (
                <th key={`${b.model}-${b.level}`} scope="col" className="text-right last:pr-5">
                  {b.model} {b.level}% range
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dates.map((d, t) => (
              <tr key={d} className="[&>td]:border-b [&>td]:border-slate-100 [&>td]:px-3 [&>td]:py-1 [&>td]:tabular-nums">
                <td className="pl-5 whitespace-nowrap text-slate-600">{fmtDateLong(d)}</td>
                {showActual && <td className="text-right font-medium">{fmt1(actual[t])}</td>}
                {forecasts.map((f) => (
                  <td key={f.model} className="text-right">
                    {fmt1(f.values[t])}
                  </td>
                ))}
                {bands.map((b) => (
                  <td key={`${b.model}-${b.level}`} className="text-right whitespace-nowrap text-slate-600 last:pr-5">
                    {fmt1(b.lo[t])}–{fmt1(b.hi[t])}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
