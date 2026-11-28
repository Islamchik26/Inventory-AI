import type { ReactNode } from 'react'
import { sumOf } from '../../lib/dashboard'
import { fmt1, fmtDate, fmtDays, fmtInt } from '../../lib/format'
import type { InventoryParams, Recommendation } from '../../lib/inventory'
import { statusReason, stockoutDay } from '../../lib/itemView'
import { Card, CardHeader } from '../ui/Card'
import { SimulatedBadge } from '../ui/SimulatedBadge'
import { StatusBadge } from '../ui/StatusBadge'

function Row({ label, value, note, strong }: { label: ReactNode; value: string; note?: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <dt className="text-sm text-slate-600">
        {label}
        {note && <span className="block text-[11px] text-slate-400">{note}</span>}
      </dt>
      <dd className={`tabular-nums ${strong ? 'text-xl font-semibold text-slate-900' : 'text-sm font-medium text-slate-900'}`}>{value}</dd>
    </div>
  )
}

interface Props {
  rec: Recommendation
  params: InventoryParams
  model: string
  serviceLevel: number
  sigma: number
  actual: number[]
  testDates: string[]
  showActual: boolean
}

/** Inventory numbers for this item with the current global controls. */
export function InventoryPanel({ rec, params, model, serviceLevel, sigma, actual, testDates, showActual }: Props) {
  const L = params.leadTime
  const window = L + params.review
  const outDay = stockoutDay(rec.stockNow, actual)

  return (
    <Card className="flex flex-col">
      <CardHeader title="Inventory" subtitle={`${model} · ${serviceLevel}% service level · ${L}-day lead time · review every ${params.review} days`} />
      <div className="px-5 pt-3 pb-5">
        <div className="flex items-center gap-2">
          <StatusBadge status={rec.status} />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">{statusReason(rec, params)}</p>

        <dl className="mt-3 divide-y divide-slate-100">
          <Row
            label={
              <span className="inline-flex items-center gap-1.5">
                Stock now <SimulatedBadge align="left" />
              </span>
            }
            value={fmtInt(rec.stockNow)}
          />
          <Row label="Forecast, next 7 days" value={fmt1(rec.forecast7d)} />
          <Row label="Forecast, next 14 days" value={fmt1(rec.forecast14d)} />
          {L !== 7 && <Row label={`Forecast over the ${L}-day lead time`} value={fmt1(rec.demandLeadTime)} />}
          {window !== 14 && <Row label={`Forecast, next ${window} days`} note="lead time + review period" value={fmt1(rec.demandLeadReview)} />}
          <Row label="Safety stock" note={`Z ${params.z.toFixed(2)} × σ ${sigma.toFixed(2)}/day × √${window}`} value={fmt1(rec.safetyStock)} />
          <Row label="Target level" note={`${window}-day forecast + safety stock`} value={fmt1(rec.targetLevel)} />
          <Row label="Days of cover" note="stock ÷ average daily forecast" value={fmtDays(rec.daysOfCover)} />
          <Row label="Suggested order" value={`${fmtInt(rec.suggestedOrder)} units`} strong />
        </dl>

        <div className="mt-4 rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
          <p className="font-medium text-slate-700">In hindsight</p>
          {showActual ? (
            <ul className="mt-1 space-y-0.5">
              <li>
                Actually sold: <span className="font-medium tabular-nums text-slate-900">{fmtInt(sumOf(actual, 7))}</span> in the next 7 days (forecast{' '}
                {fmt1(rec.forecast7d)}), <span className="font-medium tabular-nums text-slate-900">{fmtInt(sumOf(actual, 14))}</span> in 14 days (forecast{' '}
                {fmt1(rec.forecast14d)}).
              </li>
              <li>
                {outDay === null
                  ? 'Without a new delivery, the current stock would have lasted all 28 days.'
                  : outDay <= L
                    ? `Without a new delivery, stock would have run out on day ${outDay} (${fmtDate(testDates[outDay - 1])}), before an order placed today could arrive.`
                    : `Without a new delivery, stock would have run out on day ${outDay} (${fmtDate(testDates[outDay - 1])}).`}
              </li>
            </ul>
          ) : (
            <p className="mt-1">Turn on “Show what actually happened” to compare these numbers with real sales.</p>
          )}
        </div>
      </div>
    </Card>
  )
}
