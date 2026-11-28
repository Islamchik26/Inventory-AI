import { InfoIcon } from './icons'
import { InfoTip } from './InfoTip'

/** Marks stock numbers as simulated: M5 has no stock or lead-time data. */
export function SimulatedBadge({ align = 'center', compact = false }: { align?: 'center' | 'left' | 'right'; compact?: boolean }) {
  return (
    <InfoTip
      align={align}
      tip="The M5 dataset has no stock data. Starting stock was drawn at random as 7 to 21 days of each item's recent demand."
    >
      {compact ? (
        <span className="rounded bg-violet-50 px-1 py-px text-[10px] font-medium text-violet-700 ring-1 ring-inset ring-violet-600/20">simulated</span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-1.5 py-px text-[11px] font-medium text-violet-700 ring-1 ring-inset ring-violet-600/20">
          <InfoIcon className="h-3 w-3" />
          simulated stock
        </span>
      )}
    </InfoTip>
  )
}
