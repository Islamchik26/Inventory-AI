import { fmtInt } from '../../lib/format'
import type { Transfer } from '../../lib/types'
import { AppLink } from '../ui/AppLink'
import { Card, CardHeader } from '../ui/Card'
import { EmptyState } from '../ui/States'
import { storeLabel } from '../../lib/labels'

function TransferTable({ storeId, rows, direction }: { storeId: string; rows: Transfer[]; direction: 'in' | 'out' }) {
  const total = rows.reduce((s, t) => s + t.units, 0)
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between">
        <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{direction === 'in' ? 'Incoming' : 'Outgoing'}</h3>
        <span className="text-xs text-slate-500">
          {fmtInt(rows.length)} {rows.length === 1 ? 'transfer' : 'transfers'} · {fmtInt(total)} units
        </span>
      </div>
      {rows.length === 0 ? (
        <div className="mt-2">
          <EmptyState title={direction === 'in' ? 'No incoming transfers' : 'No outgoing transfers'}>
            {direction === 'in' ? 'No other store has spare stock for this store’s shortage items.' : 'No other store needs this store’s spare stock.'}
          </EmptyState>
        </div>
      ) : (
        <div className="mt-2 max-h-72 overflow-auto rounded-lg border border-slate-200">
          <table className="w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr className="[&>th]:sticky [&>th]:top-0 [&>th]:border-b [&>th]:border-slate-200 [&>th]:bg-slate-50 [&>th]:px-3 [&>th]:py-1.5 [&>th]:text-xs [&>th]:font-medium [&>th]:text-slate-600">
                <th scope="col" className="text-left">
                  Item
                </th>
                <th scope="col" className="text-left">
                  {direction === 'in' ? 'From store' : 'To store'}
                </th>
                <th scope="col" className="text-right">
                  Units
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={`${t.itemId}|${t.fromStore}|${t.toStore}`} className="[&>td]:border-b [&>td]:border-slate-100 [&>td]:px-3 [&>td]:py-1.5">
                  <td>
                    <AppLink to={`/store/${storeId}/item/${encodeURIComponent(t.itemId)}`} className="font-medium text-teal-800 hover:underline">
                      {t.itemId}
                    </AppLink>
                  </td>
                  <td>
                    <AppLink to={`/store/${direction === 'in' ? t.fromStore : t.toStore}`} className="text-slate-700 hover:underline">
                      {storeLabel(direction === 'in' ? t.fromStore : t.toStore)}
                    </AppLink>
                  </td>
                  <td className="text-right font-semibold tabular-nums">{fmtInt(t.units)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

/** Stock moves between stores for the same item, suggested before ordering from the supplier. */
export function TransfersPanel({ storeId, transfers }: { storeId: string; transfers: Transfer[] }) {
  const byUnits = (a: Transfer, b: Transfer) => b.units - a.units || a.itemId.localeCompare(b.itemId)
  const incoming = transfers.filter((t) => t.toStore === storeId).sort(byUnits)
  const outgoing = transfers.filter((t) => t.fromStore === storeId).sort(byUnits)
  return (
    <Card>
      <CardHeader
        title="Transfers between stores"
        subtitle="When a store is at shortage risk for an item and another store holds more than its target, move the surplus (largest need first). An alternative to waiting for a supplier order."
      />
      <div className="grid grid-cols-1 gap-6 px-5 pt-3 pb-5 lg:grid-cols-2">
        <TransferTable storeId={storeId} rows={incoming} direction="in" />
        <TransferTable storeId={storeId} rows={outgoing} direction="out" />
      </div>
    </Card>
  )
}
