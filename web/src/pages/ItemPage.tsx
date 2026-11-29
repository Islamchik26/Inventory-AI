import { useMemo, useState, type ReactNode } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { ForecastChart, type ForecastBand, type ForecastLine } from '../components/charts/ForecastChart'
import { DailyValues } from '../components/item/DailyValues'
import { InventoryPanel } from '../components/item/InventoryPanel'
import { ModelPicker } from '../components/item/ModelPicker'
import { OtherStores } from '../components/item/OtherStores'
import { AppLink } from '../components/ui/AppLink'
import { Card, CardHeader } from '../components/ui/Card'
import { EmptyState } from '../components/ui/States'
import { Toggle } from '../components/ui/Toggle'
import { useData } from '../data/DataContext'
import { useIntervals } from '../data/useIntervals'
import { wape } from '../lib/dashboard'
import { parseCompare, writeCompare } from '../lib/itemView'
import { seriesKey } from '../lib/parse'
import { useInventory } from '../state/InventoryContext'
import { usePageTitle } from '../state/usePageTitle'
import { useSettings } from '../state/useSettings'
import { categoryLabel, deptLabel, stateLabel, storeLabel, storeList } from '../lib/labels'

type BandMode = 'both' | '80' | '95' | 'off'
const BAND_MODES: { value: BandMode; label: string }[] = [
  { value: 'both', label: '80% + 95%' },
  { value: '80', label: '80%' },
  { value: '95', label: '95%' },
  { value: 'off', label: 'Off' },
]

export function ItemPage() {
  const { storeId = '', itemId = '' } = useParams()
  const data = useData()
  const inv = useInventory()
  const { settings, update } = useSettings()
  const [params, setParams] = useSearchParams()
  const [showActual, setShowActual] = useState(false)
  const [bandMode, setBandMode] = useState<BandMode>('both')
  const intervals = useIntervals(data.testDates)
  usePageTitle(`${itemId} in ${storeLabel(storeId)}`)

  const key = seriesKey(storeId, itemId)
  const series = data.series.get(key)
  const rec = inv.byKey.get(key)
  const primary = inv.model
  const compare = useMemo(() => parseCompare(params, data.models, primary), [params, data.models, primary])

  const forecasts: ForecastLine[] = useMemo(
    () => (series ? [primary, ...compare].map((m) => ({ model: m, values: series.forecasts[m] })) : []),
    [series, primary, compare],
  )

  const bandSet = intervals.status === 'ready' ? intervals.index?.get(key)?.[primary] : undefined
  const firstBands = intervals.status === 'ready' ? intervals.index?.values().next().value : undefined
  const bandModels = firstBands ? data.models.filter((m) => m in firstBands) : []
  const bands: ForecastBand[] = useMemo(() => {
    if (!bandSet || bandMode === 'off') return []
    const out: ForecastBand[] = []
    if (bandMode === 'both' || bandMode === '95') out.push({ model: primary, level: 95, lo: bandSet.lo95, hi: bandSet.hi95 })
    if (bandMode === 'both' || bandMode === '80') out.push({ model: primary, level: 80, lo: bandSet.lo80, hi: bandSet.hi80 })
    return out
  }, [bandSet, bandMode, primary])

  const wapeByModel = useMemo(
    () => (series && showActual ? Object.fromEntries(data.models.map((m) => [m, wape(series.actual, series.forecasts[m])])) : undefined),
    [series, showActual, data.models],
  )

  if (!series || !rec) {
    return (
      <EmptyState title={`No data for ${itemId} in ${storeLabel(storeId)}`}>
        The app covers the top {data.meta.nItems} {categoryLabel(data.meta.category).toLowerCase()} items in {storeList(data.meta.stores)}.{' '}
        <AppLink to={data.meta.stores.includes(storeId) ? `/store/${storeId}` : '/'} className="font-medium text-teal-700 hover:underline">
          {data.meta.stores.includes(storeId) ? `Back to ${storeLabel(storeId)}` : 'Back to the overview'}
        </AppLink>
      </EmptyState>
    )
  }

  const toggleModel = (m: string) =>
    setParams((prev) => writeCompare(prev, compare.includes(m) ? compare.filter((x) => x !== m) : [...compare, m]), { replace: true })

  const others = data.meta.stores.filter((s) => s !== storeId).flatMap((s) => inv.byKey.get(seriesKey(s, itemId)) ?? [])
  const itemTransfers = inv.transfers.filter((t) => t.itemId === itemId)

  let bandNote: ReactNode = null
  if (intervals.status === 'loading') bandNote = 'Loading range bands…'
  else if (intervals.status === 'error') bandNote = `Range bands unavailable: ${intervals.error}`
  else if (intervals.status === 'ready' && !intervals.index) bandNote = null // optional file not exported: hide quietly
  else if (!bandSet && bandModels.length > 0)
    bandNote = (
      <>
        {primary} gives point forecasts only. Range bands exist for{' '}
        {bandModels.map((m, i) => (
          <span key={m}>
            {i > 0 && ', '}
            <button type="button" onClick={() => update({ model: m })} className="font-medium text-teal-700 hover:underline">
              {m}
            </button>
          </span>
        ))}
        .
      </>
    )

  return (
    <div className="space-y-6">
      <div>
        <nav className="text-xs text-slate-500" aria-label="Breadcrumb">
          <AppLink to="/" className="hover:underline">
            {stateLabel(data.meta.state)} overview
          </AppLink>{' '}
          /{' '}
          <AppLink to={`/store/${storeId}`} className="hover:underline">
            {storeLabel(storeId)}
          </AppLink>{' '}
          / <span className="text-slate-700">{itemId}</span>
        </nav>
        <h1 className="mt-1 text-xl font-semibold text-slate-900">
          {itemId} <span className="font-normal text-slate-500">in {storeLabel(storeId)}</span>
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Department {deptLabel(series.deptId)} · {categoryLabel(data.meta.category)} · daily units sold
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Sales history and forecasts"
            subtitle={`Last 8 weeks of sales and the 28-day forecasts. ${primary} (header) drives the inventory numbers; add others to compare.`}
            actions={<Toggle checked={showActual} onChange={setShowActual} label="Show what actually happened" />}
          />
          <div className="space-y-3 px-5 pt-3 pb-4">
            <ModelPicker models={data.models} primary={primary} selected={compare} onToggle={toggleModel} wapeByModel={wapeByModel} />
            {bandSet && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span>{primary} range band:</span>
                <div className="inline-flex rounded-md border border-slate-300 bg-white p-0.5" role="group" aria-label="Range band">
                  {BAND_MODES.map((b) => (
                    <button
                      key={b.value}
                      type="button"
                      aria-pressed={bandMode === b.value}
                      onClick={() => setBandMode(b.value)}
                      className={`rounded px-2 py-0.5 outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                        bandMode === b.value ? 'bg-slate-900 font-medium text-white' : 'hover:bg-slate-100'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
                <span className="text-slate-400">the actual value should fall inside the band on about 80% / 95% of days</span>
              </div>
            )}
            {bandNote && <p className="text-xs text-slate-500">{bandNote}</p>}
            <ForecastChart
              historyDates={data.historyDates}
              history={series.history}
              testDates={data.testDates}
              actual={series.actual}
              showActual={showActual}
              forecasts={forecasts}
              bands={bands}
              decimals={1}
              height={320}
            />
          </div>
        </Card>

        <InventoryPanel
          rec={rec}
          params={inv.params}
          model={primary}
          serviceLevel={settings.serviceLevel}
          sigma={series.sigma[primary] ?? 0}
          actual={series.actual}
          testDates={data.testDates}
          showActual={showActual}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <DailyValues dates={data.testDates} actual={series.actual} showActual={showActual} forecasts={forecasts} bands={bands} />
        </div>
        <OtherStores itemId={itemId} storeId={storeId} others={others} transfers={itemTransfers} />
      </div>
    </div>
  )
}
