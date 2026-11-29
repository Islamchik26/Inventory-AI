import type { ReactNode } from 'react'
import { fmtInt } from '../../lib/format'
import type { InventorySummary } from '../../lib/inventory'
import { AppLink } from '../ui/AppLink'
import { Card } from '../ui/Card'
import { ArrowRightIcon } from '../ui/icons'
import { SimulatedBadge } from '../ui/SimulatedBadge'
import { storeLabel } from '../../lib/labels'

interface Props {
  storeId: string
  summary: InventorySummary
  transfersIn: number
  transfersOut: number
}

function Stat({ label, value, extra }: { label: string; value: string; extra?: ReactNode }) {
  return (
    <div>
      <dt className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-slate-500">
        <span className="whitespace-nowrap">{label}</span>
        {extra && <span className="whitespace-nowrap">{extra}</span>}
      </dt>
      <dd className="mt-0.5 text-base font-semibold tabular-nums text-slate-900">{value}</dd>
    </div>
  )
}

export function StoreCard({ storeId, summary, transfersIn, transfersOut }: Props) {
  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-baseline justify-between">
        <h3 className="text-base font-semibold text-slate-900">{storeLabel(storeId)}</h3>
        <span className="text-xs text-slate-500">{fmtInt(summary.items)} items</span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
        <span className="rounded-full bg-red-50 px-2 py-0.5 font-medium text-red-700 ring-1 ring-inset ring-red-600/20">
          {fmtInt(summary.shortageRisk)} shortage risk
        </span>
        <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-800 ring-1 ring-inset ring-amber-600/25">{fmtInt(summary.reorder)} reorder</span>
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">{fmtInt(summary.ok)} OK</span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        <Stat label="Forecast, next 7 days" value={`${fmtInt(summary.forecast7dUnits)} units`} />
        <Stat label="Units to order" value={fmtInt(summary.orderUnits)} />
        <Stat label="Stock now" value={fmtInt(summary.stockUnits)} extra={<SimulatedBadge align="left" />} />
        <Stat label="Transfers in / out" value={`${fmtInt(transfersIn)} / ${fmtInt(transfersOut)} units`} />
      </dl>

      <AppLink
        to={`/store/${storeId}`}
        className="mt-5 inline-flex items-center gap-1.5 self-start text-sm font-medium text-teal-700 hover:text-teal-900 hover:underline"
      >
        Open {storeLabel(storeId)} <ArrowRightIcon />
      </AppLink>
    </Card>
  )
}
