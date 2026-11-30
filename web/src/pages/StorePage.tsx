import { useParams } from 'react-router'
import { TotalForecastCard } from '../components/charts/TotalForecastCard'
import { RecommendationsTable } from '../components/store/RecommendationsTable'
import { TransfersPanel } from '../components/store/TransfersPanel'
import { AnimatedNumber } from '../components/ui/AnimatedNumber'
import { AppLink } from '../components/ui/AppLink'
import { Card, CardHeader, KpiCard } from '../components/ui/Card'
import { SimulatedBadge } from '../components/ui/SimulatedBadge'
import { EmptyState } from '../components/ui/States'
import { useData } from '../data/DataContext'
import { downloadText } from '../data/download'
import { fmt1, fmtInt } from '../lib/format'
import { purchaseOrderCsv, purchaseOrderFileName } from '../lib/storeTable'
import { useInventory } from '../state/InventoryContext'
import { usePageTitle } from '../state/usePageTitle'
import { useSettings } from '../state/useSettings'
import { stateLabel, storeLabel, storeList } from '../lib/labels'

export function StorePage() {
  const { storeId = '' } = useParams()
  const data = useData()
  const inv = useInventory()
  const { settings } = useSettings()
  usePageTitle(storeLabel(storeId))
  const recs = inv.byStore.get(storeId)
  const summary = inv.storeSummary.get(storeId)
  const total = data.storeTotals.get(storeId)

  if (!recs || !summary || !total) {
    return (
      <EmptyState title={`Unknown store "${storeId}"`}>
        Stores in this dataset: {storeList(data.meta.stores)}.{' '}
        <AppLink to="/" className="font-medium text-teal-700 hover:underline">
          Back to the overview
        </AppLink>
      </EmptyState>
    )
  }

  const toOrder = recs.filter((r) => r.suggestedOrder > 0).length
  const today = data.historyDates.at(-1) ?? data.meta.testStart
  const poContext = {
    storeId,
    model: inv.model,
    serviceLevel: settings.serviceLevel,
    leadTime: inv.params.leadTime,
    review: inv.params.review,
    orderDate: today,
  }
  const exportPo = () => downloadText(purchaseOrderFileName(poContext), purchaseOrderCsv(recs, poContext))
  const avgDailyForecast = summary.forecast7dUnits / 7

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <nav className="text-xs text-slate-500" aria-label="Breadcrumb">
            <AppLink to="/" className="hover:underline">
              {stateLabel(data.meta.state)} overview
            </AppLink>{' '}
            / <span className="text-slate-700">{storeLabel(storeId)}</span>
          </nav>
          <h1 className="mt-1 text-xl font-semibold text-slate-900">
            {storeLabel(storeId)}{' '}
            <span className="ml-1 align-middle text-xs font-normal text-slate-400" title="Store code in the M5 dataset and the notebook exports">
              data code {storeId}
            </span>
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {fmtInt(summary.items)} items · reorder plan with {inv.model}, {settings.serviceLevel}% service level, {inv.params.leadTime}-day lead time
          </p>
        </div>
        <button
          type="button"
          onClick={exportPo}
          disabled={toOrder === 0}
          title={toOrder === 0 ? 'No items need an order with the current settings' : `Download a CSV of the ${toOrder} items with an order`}
          className="inline-flex h-9 items-center gap-2 rounded-md bg-teal-700 px-4 text-sm font-medium text-white shadow-sm outline-none hover:bg-teal-800 focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-4 w-4">
            <path d="M8 2v8M4.5 6.5 8 10l3.5-3.5M2.5 13.5h11" />
          </svg>
          Export purchase order
          <span className="rounded bg-white/20 px-1.5 text-xs tabular-nums">{fmtInt(toOrder)}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Forecast demand, next 7 days" value={<AnimatedNumber value={summary.forecast7dUnits} memoryKey="store.forecast7d" />} unit="units" detail={`${storeLabel(storeId)}, ${inv.model}`} />
        <KpiCard
          label="Items at shortage risk"
          value={<AnimatedNumber value={summary.shortageRisk} memoryKey="store.shortageRisk" />}
          unit={`of ${fmtInt(summary.items)}`}
          detail={`${fmtInt(summary.reorder)} more to reorder, ${fmtInt(summary.ok)} OK`}
        />
        <KpiCard label="Units to order" value={<AnimatedNumber value={summary.orderUnits} memoryKey="store.orderUnits" />} unit="units" detail={`Across ${fmtInt(toOrder)} items`} />
        <KpiCard
          label="Stock now"
          value={<AnimatedNumber value={summary.stockUnits} memoryKey="store.stockUnits" />}
          unit="units"
          detail={avgDailyForecast > 0 ? `About ${fmt1(summary.stockUnits / avgDailyForecast)} days of forecast demand` : undefined}
          extra={<SimulatedBadge align="right" />}
        />
      </div>

      <TotalForecastCard
        title={`${storeLabel(storeId)} total: daily units sold and forecast`}
        subtitle={`Last 8 weeks of sales and the 28-day ${inv.model} forecast, summed over the store's ${fmtInt(summary.items)} items`}
        total={total}
        model={inv.model}
      />

      <Card className="overflow-hidden">
        <CardHeader
          title="Reorder recommendations"
          subtitle="Most urgent first. Select a row to see the item's forecast and inventory details. Sort by any column."
        />
        <div className="pt-3">
          <RecommendationsTable key={storeId} storeId={storeId} recs={recs} leadTime={inv.params.leadTime} review={inv.params.review} />
        </div>
      </Card>

      <TransfersPanel storeId={storeId} transfers={inv.transfers} />
    </div>
  )
}
