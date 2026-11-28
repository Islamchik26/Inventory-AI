import { useMemo, useState } from 'react'
import { ForecastChart } from '../components/charts/ForecastChart'
import { StatusBars } from '../components/charts/StatusBars'
import { StoreCard } from '../components/overview/StoreCard'
import { Card, CardHeader, KpiCard } from '../components/ui/Card'
import { Toggle } from '../components/ui/Toggle'
import { useData } from '../data/DataContext'
import { sumOf, wape } from '../lib/dashboard'
import { fmtInt, fmtPct } from '../lib/format'
import { useInventory } from '../state/InventoryContext'

export function OverviewPage() {
  const data = useData()
  const { meta, stateTotal, modelComparison } = data
  const inv = useInventory()
  const [showActual, setShowActual] = useState(false)

  const forecast = stateTotal.forecasts[inv.model]
  const forecasts = useMemo(() => [{ model: inv.model, values: forecast }], [inv.model, forecast])
  const comparison = modelComparison.find((r) => r.model === inv.model)
  const needOrder = inv.total.shortageRisk + inv.total.reorder

  const transferUnits = (storeId: string, dir: 'in' | 'out') =>
    inv.transfers.filter((t) => (dir === 'in' ? t.toStore : t.fromStore) === storeId).reduce((s, t) => s + t.units, 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          {meta.state} state overview · {meta.category}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {meta.stores.length} stores × top {meta.nItems} items = {fmtInt(data.seriesList.length)} item-store series. Orders and risks below use{' '}
          <span className="font-medium text-slate-700">{inv.model}</span> and update with the controls above.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Forecast demand, next 7 days"
          value={fmtInt(inv.total.forecast7dUnits)}
          unit="units"
          detail={`All stores, ${inv.model}`}
        />
        <KpiCard
          label="Items at shortage risk"
          value={fmtInt(inv.total.shortageRisk)}
          unit={`of ${fmtInt(inv.total.items)}`}
          detail={`Could run out within the ${inv.params.leadTime}-day lead time`}
        />
        <KpiCard
          label="Units to order"
          value={fmtInt(inv.total.orderUnits)}
          unit="units"
          detail={`${fmtInt(needOrder)} item-store series need an order`}
        />
        <KpiCard
          label="Forecast model"
          value={inv.model}
          detail={
            comparison
              ? `Test error (WAPE): ${fmtPct(comparison.wapeTest)} daily, ${fmtPct(comparison.wape7dTest)} on 7-day totals`
              : undefined
          }
          extra={
            inv.model === meta.bestModel ? (
              <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-800 ring-1 ring-inset ring-teal-600/20">
                Selected by validation
              </span>
            ) : undefined
          }
        />
      </div>

      <Card>
        <CardHeader
          title={`${meta.state} total: daily units sold and forecast`}
          subtitle={`Last 8 weeks of sales and the 28-day ${inv.model} forecast, summed over all ${fmtInt(data.seriesList.length)} series`}
          actions={<Toggle checked={showActual} onChange={setShowActual} label="Show what actually happened" />}
        />
        <div className="px-5 pb-4 pt-3">
          <ForecastChart
            historyDates={data.historyDates}
            history={stateTotal.history}
            testDates={data.testDates}
            actual={stateTotal.actual}
            showActual={showActual}
            forecasts={forecasts}
          />
          <p className="mt-2 min-h-4 text-xs text-slate-500">
            {showActual
              ? `Over the 28 days, ${inv.model} forecast ${fmtInt(sumOf(forecast))} units against ${fmtInt(sumOf(stateTotal.actual))} actually sold; daily error on the state total (WAPE) ${fmtPct(wape(stateTotal.actual, forecast))}.`
              : 'Turn on "Show what actually happened" to compare the forecast with real sales.'}
          </p>
        </div>
      </Card>

      <section aria-labelledby="stores-heading" className="space-y-4">
        <h2 id="stores-heading" className="text-base font-semibold text-slate-900">
          Stores
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {meta.stores.map((s) => (
            <StoreCard
              key={s}
              storeId={s}
              summary={inv.storeSummary.get(s)!}
              transfersIn={transferUnits(s, 'in')}
              transfersOut={transferUnits(s, 'out')}
            />
          ))}
        </div>
        <Card>
          <CardHeader title="Items by status, per store" subtitle="Each bar is one store's items. Select a store to open its recommendations." />
          <div className="px-5 pb-5 pt-3">
            <StatusBars rows={meta.stores.map((s) => ({ storeId: s, summary: inv.storeSummary.get(s)! }))} />
          </div>
        </Card>
      </section>
    </div>
  )
}
