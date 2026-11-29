import { fmtDays, fmtInt } from '../../lib/format'
import type { Recommendation } from '../../lib/inventory'
import type { Transfer } from '../../lib/types'
import { AppLink } from '../ui/AppLink'
import { Card, CardHeader } from '../ui/Card'
import { SimulatedBadge } from '../ui/SimulatedBadge'
import { EmptyState } from '../ui/States'
import { StatusBadge } from '../ui/StatusBadge'
import { storeLabel } from '../../lib/labels'

/** The same item in the other stores, plus any transfers suggested for it. */
export function OtherStores({ itemId, storeId, others, transfers }: { itemId: string; storeId: string; others: Recommendation[]; transfers: Transfer[] }) {
  const path = (s: string) => `/store/${s}/item/${encodeURIComponent(itemId)}`
  return (
    <Card>
      <CardHeader title="Same item in other stores" subtitle="Same model and settings. Select a store to open this item there." />
      <div className="px-5 pt-3 pb-5">
        {others.length === 0 ? (
          <EmptyState title="This item is not stocked in any other store" />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 [&>th]:py-1.5 [&>th]:font-medium">
                <th scope="col" className="text-left">
                  Store
                </th>
                <th scope="col" className="text-left">
                  Status
                </th>
                <th scope="col" className="text-right">
                  <span className="inline-flex items-center gap-1">
                    <SimulatedBadge compact align="right" /> Stock
                  </span>
                </th>
                <th scope="col" className="text-right">
                  Days of cover
                </th>
                <th scope="col" className="text-right">
                  Order
                </th>
              </tr>
            </thead>
            <tbody>
              {others.map((r) => (
                <tr key={r.storeId} className="border-b border-slate-100 last:border-0 [&>td]:py-2">
                  <td>
                    <AppLink to={path(r.storeId)} className="font-medium text-teal-800 hover:underline">
                      {storeLabel(r.storeId)}
                    </AppLink>
                  </td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="text-right tabular-nums">{fmtInt(r.stockNow)}</td>
                  <td className="text-right tabular-nums">{fmtDays(r.daysOfCover)}</td>
                  <td className="text-right font-semibold tabular-nums">{fmtInt(r.suggestedOrder)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <h3 className="mt-5 text-xs font-semibold tracking-wide text-slate-500 uppercase">Suggested transfers for this item</h3>
        {transfers.length === 0 ? (
          <p className="mt-1.5 text-xs text-slate-500">None: no store is at shortage risk while another holds more than its target.</p>
        ) : (
          <ul className="mt-1.5 space-y-1 text-sm">
            {transfers.map((t) => (
              <li key={`${t.fromStore}-${t.toStore}`} className="flex items-center gap-2">
                <span className={t.fromStore === storeId ? 'font-semibold' : ''}>{storeLabel(t.fromStore)}</span>
                <span aria-label="to" className="text-slate-400">
                  →
                </span>
                <span className={t.toStore === storeId ? 'font-semibold' : ''}>{storeLabel(t.toStore)}</span>
                <span className="ml-auto font-semibold tabular-nums">{fmtInt(t.units)} units</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  )
}
