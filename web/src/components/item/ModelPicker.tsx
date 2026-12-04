import { useChartPalette } from '../../state/ThemeContext'
import { fmtPct } from '../../lib/format'

interface Props {
  models: string[]
  primary: string
  selected: string[]
  onToggle: (model: string) => void
  /** Per-model error on this item (shown only once "what actually happened" is revealed). */
  wapeByModel?: Record<string, number>
}

/** Chips to choose which models to draw. The primary model (used for orders) is always drawn. */
export function ModelPicker({ models, primary, selected, onToggle, wapeByModel }: Props) {
  const pal = useChartPalette()
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Models to draw">
      {models.map((m) => {
        const isPrimary = m === primary
        const on = isPrimary || selected.includes(m)
        const w = wapeByModel?.[m]
        return (
          <button
            key={m}
            type="button"
            aria-pressed={on}
            disabled={isPrimary}
            onClick={() => onToggle(m)}
            title={isPrimary ? 'The model selected in the header; used for the inventory numbers' : on ? `Hide ${m}` : `Draw ${m}`}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs ring-1 ring-inset outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
              on ? 'bg-white font-medium text-slate-900 ring-slate-400' : 'bg-slate-50 text-slate-500 ring-slate-200 hover:bg-white hover:text-slate-800'
            } ${isPrimary ? 'cursor-default' : ''}`}
          >
            <span className="h-0.5 w-3.5 rounded" style={{ background: on ? pal.model(m) : pal.inactive }} />
            {m}
            {isPrimary && <span className="rounded bg-slate-100 px-1 text-[10px] font-medium text-slate-600">orders</span>}
            {w !== undefined && on && <span className="tabular-nums text-slate-500">· WAPE {Number.isFinite(w) ? fmtPct(w, 0) : 'n/a'}</span>}
          </button>
        )
      })}
    </div>
  )
}
