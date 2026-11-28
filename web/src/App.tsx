import { useMemo } from 'react'
import { DataProvider, useData, type DataState } from './data/DataContext'
import { computeRecommendations, summarize } from './lib/inventory'

function LoadState({ state }: { state: DataState }) {
  if (state.status === 'error') {
    return (
      <div className="mx-auto mt-24 max-w-lg rounded-lg border border-red-200 bg-red-50 p-6 text-red-800">
        <h1 className="font-semibold">Could not load the data</h1>
        <p className="mt-2 text-sm">{state.error}</p>
      </div>
    )
  }
  return <p className="mt-24 text-center text-slate-500">Loading forecasts…</p>
}

// Phase 1 placeholder: proves the data layer works end to end. Replaced by the real layout in phase 2.
function DataCheck() {
  const data = useData()
  const { meta } = data
  const summary = useMemo(
    () => summarize(computeRecommendations(data.seriesList, meta.bestModel, { leadTime: meta.leadTime, review: meta.review, z: meta.z })),
    [data, meta],
  )
  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-2xl font-semibold">Inventory AI</h1>
      <p className="mt-2 text-slate-600">
        {data.seriesList.length.toLocaleString('en-US')} series · {data.models.length} models · test {meta.testStart} to {meta.testEnd}
      </p>
      <p className="mt-1 text-slate-600">
        {meta.bestModel}: {summary.shortageRisk} at shortage risk, {summary.reorder} to reorder, {summary.ok} OK,{' '}
        {summary.orderUnits.toLocaleString('en-US')} units to order
      </p>
    </main>
  )
}

export default function App() {
  return (
    <DataProvider fallback={(state) => <LoadState state={state} />}>
      <DataCheck />
    </DataProvider>
  )
}
