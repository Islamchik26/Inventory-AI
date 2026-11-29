import type { ReactNode } from 'react'
import { STATUS_COLOR } from '../../lib/colors'
import { fmtInt } from '../../lib/format'
import type { InventorySummary } from '../../lib/inventory'
import type { Status } from '../../lib/types'
import { AlertIcon, CartIcon, CheckIcon } from '../ui/icons'
import { AppLink } from '../ui/AppLink'
import { storeLabel } from '../../lib/labels'

const PARTS: { status: Status; key: 'shortageRisk' | 'reorder' | 'ok'; ink: string; icon: ReactNode }[] = [
  { status: 'Shortage risk', key: 'shortageRisk', ink: '#ffffff', icon: <AlertIcon className="h-3 w-3" /> },
  { status: 'Reorder', key: 'reorder', ink: '#0b0b0b', icon: <CartIcon className="h-3 w-3" /> },
  { status: 'OK', key: 'ok', ink: '#ffffff', icon: <CheckIcon className="h-3 w-3" /> },
]

/** One segmented bar per store: its items split by status. Each bar is a whole (all items in the store). */
export function StatusBars({ rows }: { rows: { storeId: string; summary: InventorySummary }[] }) {
  return (
    <div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        {PARTS.map((p) => (
          <li key={p.status} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: STATUS_COLOR[p.status] }} />
            {p.status}
          </li>
        ))}
      </ul>
      <div className="mt-3 space-y-2.5">
        {rows.map(({ storeId, summary }) => (
          <AppLink
            key={storeId}
            to={`/store/${storeId}`}
            className="group grid grid-cols-[4rem_1fr] items-center gap-3 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            aria-label={`${storeLabel(storeId)}: ${PARTS.map((p) => `${summary[p.key]} ${p.status}`).join(', ')} of ${summary.items} items`}
          >
            <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900">{storeLabel(storeId)}</span>
            <div className="flex h-7 gap-0.5">
              {PARTS.map((p) => {
                const n = summary[p.key]
                if (!n) return null
                const share = n / Math.max(summary.items, 1)
                return (
                  <div
                    key={p.status}
                    title={`${storeLabel(storeId)} · ${p.status}: ${fmtInt(n)} items (${Math.round(share * 100)}%)`}
                    className="flex items-center gap-1 overflow-hidden rounded px-1.5 text-xs font-medium transition-opacity group-hover:opacity-90"
                    style={{ width: `${share * 100}%`, background: STATUS_COLOR[p.status], color: p.ink }}
                  >
                    {share >= 0.1 && (
                      <>
                        {p.icon}
                        <span className="tabular-nums">{fmtInt(n)}</span>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          </AppLink>
        ))}
      </div>
    </div>
  )
}
