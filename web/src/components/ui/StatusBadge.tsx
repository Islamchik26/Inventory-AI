import type { ReactNode } from 'react'
import type { Status } from '../../lib/types'
import { AlertIcon, CartIcon, CheckIcon } from './icons'

const STYLES: Record<Status, { cls: string; icon: ReactNode }> = {
  'Shortage risk': { cls: 'bg-red-50 text-red-700 ring-red-600/20', icon: <AlertIcon /> },
  Reorder: { cls: 'bg-amber-50 text-amber-800 ring-amber-600/25', icon: <CartIcon /> },
  OK: { cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', icon: <CheckIcon /> },
}

/** Status as a colored badge with an icon and a label (never color alone, never emoji). */
export function StatusBadge({ status }: { status: Status }) {
  const s = STYLES[status]
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${s.cls}`}>
      {s.icon}
      {status}
    </span>
  )
}