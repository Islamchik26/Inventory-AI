export interface LegendItem {
  label: string
  color: string
  /** 'line' (default) mirrors line marks; 'box' mirrors bars and bands. */
  shape?: 'line' | 'box'
  /** Outline for pale box swatches (e.g. range bands) so they stay visible. */
  outline?: string
}

/** Legend above a chart. Labels use text colors; the colored key beside them carries identity. */
export function ChartLegend({ items }: { items: LegendItem[] }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-1.5">
          {it.shape === 'box' ? (
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: it.color, boxShadow: it.outline ? `inset 0 0 0 1px ${it.outline}` : undefined }} />
          ) : (
            <span className="h-0.5 w-4 rounded" style={{ background: it.color }} />
          )}
          {it.label}
        </li>
      ))}
    </ul>
  )
}
