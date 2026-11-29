import { useMemo } from 'react'
import { ResultTable, type ResultColumn } from '../components/models/ResultTable'
import { StockVsLostScatter } from '../components/models/StockVsLostScatter'
import { Card, CardHeader } from '../components/ui/Card'
import { useData } from '../data/DataContext'
import { fmt1, fmtInt, fmtPct } from '../lib/format'
import { buildFindings, isReference } from '../lib/models'
import type { AccuracyByLevelRow, ModelComparisonRow, SimulationRow } from '../lib/types'
import { usePageTitle } from '../state/usePageTitle'
import { useSettings } from '../state/useSettings'
import { categoryLabel, stateLabel } from '../lib/labels'

const pct = (v: number) => fmtPct(v)
const num2 = (v: number) => v.toFixed(2)

const COMPARISON_COLUMNS: ResultColumn<ModelComparisonRow>[] = [
  { label: 'WAPE valid', value: (r) => r.wapeValid, format: pct, best: 'min', tip: 'Daily error on the 28-day validation period (28 Mar – 24 Apr 2016). WAPE = sum of absolute errors ÷ sum of actual sales.' },
  { label: 'WAPE test', value: (r) => r.wapeTest, format: pct, best: 'min', tip: 'Daily error on the 28-day test period (25 Apr – 22 May 2016).' },
  { label: '7-day totals', value: (r) => r.wape7dTest, format: pct, best: 'min', tip: 'Test WAPE on weekly sums per series: closer to what ordering needs.' },
  { label: '14-day totals', value: (r) => r.wape14dTest, format: pct, best: 'min', tip: 'Test WAPE on two-week sums per series.' },
  { label: 'MAE test', value: (r) => r.maeTest, format: num2, best: 'min', tip: 'Mean absolute error, units per item-store-day.' },
  { label: 'RMSE test', value: (r) => r.rmseTest, format: num2, best: 'min', tip: 'Root mean squared error, units per item-store-day. Punishes large misses.' },
  { label: 'Bias test', value: (r) => r.biasTest, format: pct, best: 'closestTo1', tip: 'Total forecast ÷ total actual sales. 100% is unbiased; below 100% means the model under-forecasts.' },
  { label: 'Gain vs baseline', value: (r) => r.wapeGainPct / 100, format: (v) => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(1)}%`, best: 'max', tip: 'How much lower the test WAPE is than the 28-day moving average.' },
  { label: 'Train time', value: (r) => r.trainTimeSec, format: (v) => (v > 0 ? `${fmtInt(v)} s` : '–'), tip: 'Training time in Google Colab. Baselines need no training.' },
]

const LEVEL_COLUMNS: ResultColumn<AccuracyByLevelRow>[] = [
  { label: 'Item-store, daily', value: (r) => r.itemStoreDaily, format: pct, best: 'min', tip: 'Each item in each store, day by day: the hardest level.' },
  { label: 'Item-store, 7-day', value: (r) => r.itemStore7d, format: pct, best: 'min', tip: 'Each item in each store, weekly totals.' },
  { label: 'Store total, daily', value: (r) => r.storeTotalDaily, format: pct, best: 'min', tip: 'Sum over the 300 items of each store, day by day.' },
  { label: 'State total, daily', value: (r) => r.stateTotalDaily, format: pct, best: 'min', tip: 'Sum over all 1,200 series, day by day.' },
]

const SIM_COLUMNS: ResultColumn<SimulationRow>[] = [
  { label: 'Stockout item-days', value: (r) => r.stockoutItemDays, format: fmtInt, best: 'min', tip: 'Item-store-days on which demand was not fully met.' },
  { label: 'Lost sales (units)', value: (r) => r.lostSales, format: fmtInt, best: 'min', tip: 'Demand that could not be served because the shelf was empty.' },
  { label: 'Fill rate', value: (r) => r.fillRate, format: pct, best: 'max', tip: 'Share of demand served from stock.' },
  // No "best" here: holding little stock is only good together with few lost sales (see the scatter below).
  { label: 'Avg stock', value: (r) => r.avgStock, format: fmt1, tip: 'Average units held per item-store series: the cost side of the trade-off.' },
]

export function ModelsPage() {
  const { meta, modelComparison, accuracyByLevel, simulation } = useData()
  const { settings, update } = useSettings()
  usePageTitle('Models')
  const findings = useMemo(() => buildFindings(meta, modelComparison, simulation), [meta, modelComparison, simulation])
  const reference = simulation.find((r) => isReference(r.model))
  const scatterRows = simulation.filter((r) => !isReference(r.model))

  const badges = (model: string) => (
    <>
      {model === meta.bestModel && (
        <span className="rounded-full bg-teal-50 px-1.5 py-px text-[10px] font-medium text-teal-800 ring-1 ring-teal-600/20 ring-inset not-italic">validation pick</span>
      )}
      {model === settings.model ? (
        <span className="rounded-full bg-slate-900 px-1.5 py-px text-[10px] font-medium text-white not-italic">in use</span>
      ) : (
        !isReference(model) && (
          <button type="button" onClick={() => update({ model })} className="text-[11px] font-normal text-teal-700 not-italic hover:underline">
            use
          </button>
        )
      )}
    </>
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Model comparison</h1>
        <p className="mt-1 text-sm text-slate-500">
          8 forecasting approaches trained on {stateLabel(meta.state)} {categoryLabel(meta.category).toLowerCase()} sales (top {meta.nItems} items × {meta.stores.length} stores). Lower error is better; the best value in each
          column is highlighted. WAPE = sum of absolute errors ÷ sum of actual sales.
        </p>
      </div>

      <Card className="overflow-hidden">
        <CardHeader title="What we found" subtitle="From the final whole-state run" />
        <ol className="grid grid-cols-1 gap-4 px-5 pt-3 pb-5 md:grid-cols-2 xl:grid-cols-3">
          {findings.map((f, i) => (
            <li key={f.title} className="flex gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">{i + 1}</span>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">{f.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{f.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader title="Forecast accuracy" subtitle="Validation and test errors over all 1,200 item-store series. Select “use” to switch the whole app to a model." />
        <div className="pt-3">
          <ResultTable
            rows={modelComparison}
            model={(r) => r.model}
            columns={COMPARISON_COLUMNS}
            badges={(r) => badges(r.model)}
            highlightModel={settings.model}
            caption="Forecast accuracy by model"
          />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6">
        <Card className="overflow-hidden">
          <CardHeader title="Accuracy by level" subtitle="Test WAPE. Errors shrink as series are summed: daily item-level demand is noisy, store and state totals are smooth." />
          <div className="pt-3">
            <ResultTable rows={accuracyByLevel} model={(r) => r.model} columns={LEVEL_COLUMNS} highlightModel={settings.model} caption="Test WAPE by aggregation level" />
          </div>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader
            title="Inventory simulation"
            subtitle={`28 test days replayed with each model's orders (${meta.leadTime}-day lead time, weekly review, Z = ${meta.z}) against what actually sold, from the same simulated starting stock.`}
          />
          <div className="pt-3">
            <ResultTable
              rows={simulation}
              model={(r) => r.model}
              columns={SIM_COLUMNS}
              excludeFromBest={(r) => isReference(r.model)}
              highlightModel={settings.model}
              caption="Inventory simulation results by model"
            />
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Stock held vs lost sales"
          subtitle="Each point is one model in the inventory simulation. Lower-left is better: fewer lost sales while holding less stock."
        />
        <div className="px-5 pt-3 pb-4">
          <StockVsLostScatter rows={scatterRows} />
          {reference && (
            <p className="mt-2 text-xs text-slate-500">
              Not plotted: a perfect forecast (reference) would lose {fmtInt(reference.lostSales)} units while holding {fmt1(reference.avgStock)} units per series on average.
              Even perfect forecasts lose some sales, mainly because orders take {meta.leadTime} days to arrive and the simulated starting stock doesn’t always last until the first
              delivery.
            </p>
          )}
        </div>
      </Card>
    </div>
  )
}
