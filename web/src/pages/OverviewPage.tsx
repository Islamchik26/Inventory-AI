import { useEffect, useState } from 'react'
import { StatusBars } from '../components/charts/StatusBars'
import { TotalForecastCard } from '../components/charts/TotalForecastCard'
import { StoreCard } from '../components/overview/StoreCard'
import { AnimatedNumber } from '../components/ui/AnimatedNumber'
import { Card, CardHeader, KpiCard } from '../components/ui/Card'
import { useData } from '../data/DataContext'
import { fmtInt, fmtPct } from '../lib/format'
import { useInventory } from '../state/InventoryContext'
import { usePageTitle } from '../state/usePageTitle'
import { categoryLabel, stateLabel } from '../lib/labels'
import { stagger } from '../lib/motion'

// Entrance animation (skipped when the user prefers reduced motion); `style={{ animationDelay }}` staggers it.
// It plays on the first visit only: coming back via the tabs uses the page transition instead.
const ENTER_CLASS = 'motion-safe:animate-fade-up'
let hasEntered = false

export function OverviewPage() {
  const data = useData()
  const { meta, stateTotal, modelComparison } = data
  const inv = useInventory()
  usePageTitle(`${stateLabel(meta.state)} overview`)
  const [ENTER] = useState(() => (hasEntered ? '' : ENTER_CLASS))
  useEffect(() => {
    hasEntered = true
  }, [])
  const comparison = modelComparison.find((r) => r.model === inv.model)
  const needOrder = inv.total.shortageRisk + inv.total.reorder

  const transferUnits = (storeId: string, dir: 'in' | 'out') =>
    inv.transfers.filter((t) => (dir === 'in' ? t.toStore : t.fromStore) === storeId).reduce((s, t) => s + t.units, 0)

  return (
    <div className="space-y-6">
      <div className={ENTER}>
        <h1 className="text-xl font-semibold text-slate-900">
          {stateLabel(meta.state)} overview · {categoryLabel(meta.category)}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {meta.stores.length} stores × top {meta.nItems} items = {fmtInt(data.seriesList.length)} item-store series. Orders and risks below use{' '}
          <span className="font-medium text-slate-700">{inv.model}</span> and update with the controls above.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Forecast demand, next 7 days"
          value={<AnimatedNumber value={inv.total.forecast7dUnits} memoryKey="overview.forecast7d" />}
          unit="units"
          detail={`All stores, ${inv.model}`}
          className={ENTER}
          style={{ animationDelay: stagger(1) }}
        />
        <KpiCard
          label="Items at shortage risk"
          value={<AnimatedNumber value={inv.total.shortageRisk} memoryKey="overview.shortageRisk" />}
          unit={`of ${fmtInt(inv.total.items)}`}
          detail={`Could run out within the ${inv.params.leadTime}-day lead time`}
          className={ENTER}
          style={{ animationDelay: stagger(2) }}
        />
        <KpiCard
          label="Units to order"
          value={<AnimatedNumber value={inv.total.orderUnits} memoryKey="overview.orderUnits" />}
          unit="units"
          detail={`${fmtInt(needOrder)} item-store series need an order`}
          className={ENTER}
          style={{ animationDelay: stagger(3) }}
        />
        <KpiCard
          label="Forecast model"
          value={inv.model}
          className={ENTER}
          style={{ animationDelay: stagger(4) }}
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

      <div className={ENTER} style={{ animationDelay: stagger(5) }}>
        <TotalForecastCard
        title={`${stateLabel(meta.state)} total: daily units sold and forecast`}
        subtitle={`Last 8 weeks of sales and the 28-day ${inv.model} forecast, summed over all ${fmtInt(data.seriesList.length)} series`}
        total={stateTotal}
        model={inv.model}
        />
      </div>

      <section aria-labelledby="stores-heading" className={`space-y-4 ${ENTER}`} style={{ animationDelay: stagger(6) }}>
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
