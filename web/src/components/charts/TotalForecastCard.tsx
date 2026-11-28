import { useMemo, useState } from 'react'
import { useData } from '../../data/DataContext'
import { sumOf, wape } from '../../lib/dashboard'
import { fmtInt, fmtPct } from '../../lib/format'
import type { TotalSeries } from '../../lib/types'
import { Card, CardHeader } from '../ui/Card'
import { Toggle } from '../ui/Toggle'
import { ForecastChart } from './ForecastChart'

/** Card with a total (state or store) chart: history + the selected model's forecast + optional actuals. */
export function TotalForecastCard({ title, subtitle, total, model }: { title: string; subtitle: string; total: TotalSeries; model: string }) {
  const { historyDates, testDates } = useData()
  const [showActual, setShowActual] = useState(false)
  const forecast = total.forecasts[model]
  const forecasts = useMemo(() => [{ model, values: forecast }], [model, forecast])

  return (
    <Card>
      <CardHeader title={title} subtitle={subtitle} actions={<Toggle checked={showActual} onChange={setShowActual} label="Show what actually happened" />} />
      <div className="px-5 pb-4 pt-3">
        <ForecastChart
          historyDates={historyDates}
          history={total.history}
          testDates={testDates}
          actual={total.actual}
          showActual={showActual}
          forecasts={forecasts}
        />
        <p className="mt-2 min-h-4 text-xs text-slate-500">
          {showActual
            ? `Over the 28 days, ${model} forecast ${fmtInt(sumOf(forecast))} units against ${fmtInt(sumOf(total.actual))} actually sold; daily error on this total (WAPE) ${fmtPct(wape(total.actual, forecast))}.`
            : 'Turn on "Show what actually happened" to compare the forecast with real sales.'}
        </p>
      </div>
    </Card>
  )
}
