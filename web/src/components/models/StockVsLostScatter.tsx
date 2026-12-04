import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useChartPalette } from '../../state/ThemeContext'
import { fmt1, fmtInt, fmtPct, niceScale } from '../../lib/format'
import type { SimulationRow } from '../../lib/types'
import { ChartLegend } from '../charts/ChartLegend'

const H = 340
const M = { top: 16, right: 24, bottom: 44, left: 64 }
const LABEL_H = 14
const charW = 6.2 // approx. width of an 11px system-ui character

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(640)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    setW(el.getBoundingClientRect().width) // measure now; the observer handles later resizes
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

type Box = { x: number; y: number; w: number; h: number }
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** Average stock held vs lost sales per model (lower-left is better). Custom SVG so labels can be placed without collisions. */
export function StockVsLostScatter({ rows }: { rows: SimulationRow[] }) {
  const pal = useChartPalette()
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<string | null>(null)

  const { xs, ys, points, labels } = useMemo(() => {
    const xs = niceScale(Math.min(...rows.map((r) => r.avgStock)), Math.max(...rows.map((r) => r.avgStock)), 6)
    const ys = niceScale(Math.min(...rows.map((r) => r.lostSales)), Math.max(...rows.map((r) => r.lostSales)), 5)
    const iw = Math.max(width - M.left - M.right, 100)
    const ih = H - M.top - M.bottom
    const sx = (v: number) => M.left + ((v - xs[0]) / (xs.at(-1)! - xs[0])) * iw
    const sy = (v: number) => M.top + ih - ((v - ys[0]) / (ys.at(-1)! - ys[0])) * ih
    const points = rows.map((r) => ({ row: r, x: sx(r.avgStock), y: sy(r.lostSales) }))

    // Greedy label placement: right, left, above, below; skip if every spot collides (the tooltip and table still have it).
    const taken: Box[] = points.map((p) => ({ x: p.x - 6, y: p.y - 6, w: 12, h: 12 }))
    const labels: { model: string; x: number; y: number; anchor: 'start' | 'end' | 'middle' }[] = []
    for (const p of [...points].sort((a, b) => a.y - b.y)) {
      const w = p.row.model.length * charW
      const options = [
        { box: { x: p.x + 9, y: p.y - LABEL_H / 2, w, h: LABEL_H }, x: p.x + 9, y: p.y + 4, anchor: 'start' as const },
        { box: { x: p.x - 9 - w, y: p.y - LABEL_H / 2, w, h: LABEL_H }, x: p.x - 9, y: p.y + 4, anchor: 'end' as const },
        { box: { x: p.x - w / 2, y: p.y - 10 - LABEL_H, w, h: LABEL_H }, x: p.x, y: p.y - 13, anchor: 'middle' as const },
        { box: { x: p.x - w / 2, y: p.y + 10, w, h: LABEL_H }, x: p.x, y: p.y + 21, anchor: 'middle' as const },
      ]
      const fit = options.find((o) => o.box.x >= 0 && o.box.x + o.box.w <= width && o.box.y >= 0 && o.box.y + o.box.h <= H - M.bottom + 4 && !taken.some((t) => overlaps(t, o.box)))
      if (fit) {
        taken.push(fit.box)
        labels.push({ model: p.row.model, x: fit.x, y: fit.y, anchor: fit.anchor })
      }
    }
    return { xs, ys, points: points.map((p) => ({ ...p, sx, sy })), labels }
  }, [rows, width])

  const sx = points[0]?.sx
  const sy = points[0]?.sy
  const hovered = points.find((p) => p.row.model === hover)

  return (
    <div>
      <ChartLegend items={rows.map((r) => ({ label: r.model, color: pal.model(r.model), shape: 'box' as const }))} />
      <div ref={ref} className="relative mt-2" style={{ height: H }}>
        {sx && sy && (
          <svg width={width} height={H} role="img" aria-label="Average stock held versus lost sales per model; lower-left is better">
            {ys.map((t) => (
              <g key={`y${t}`}>
                <line x1={M.left} x2={width - M.right} y1={sy(t)} y2={sy(t)} stroke={pal.grid} />
                <text x={M.left - 8} y={sy(t) + 4} textAnchor="end" fontSize={11} fill={pal.tick} className="tabular-nums">
                  {fmtInt(t)}
                </text>
              </g>
            ))}
            {xs.map((t) => (
              <text key={`x${t}`} x={sx(t)} y={H - M.bottom + 18} textAnchor="middle" fontSize={11} fill={pal.tick}>
                {fmt1(t).replace(/\.0$/, '')}
              </text>
            ))}
            <line x1={M.left} x2={width - M.right} y1={H - M.bottom} y2={H - M.bottom} stroke={pal.axis} />
            <text x={M.left + (width - M.left - M.right) / 2} y={H - 6} textAnchor="middle" fontSize={11} fill={pal.tick}>
              Average stock held (units per series)
            </text>
            <text transform={`translate(14 ${M.top + (H - M.top - M.bottom) / 2}) rotate(-90)`} textAnchor="middle" fontSize={11} fill={pal.tick}>
              Lost sales (units)
            </text>
            <text x={M.left + 8} y={H - M.bottom - 8} fontSize={11} fill={pal.tick} fontStyle="italic">
              ← lower-left is better
            </text>

            {points.map((p) => (
              <g key={p.row.model} onPointerEnter={() => setHover(p.row.model)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(p.row.model)} onBlur={() => setHover(null)} tabIndex={0} aria-label={`${p.row.model}: average stock ${fmt1(p.row.avgStock)}, lost sales ${fmtInt(p.row.lostSales)}`} className="outline-none">
                <circle cx={p.x} cy={p.y} r={12} fill="transparent" />
                <circle cx={p.x} cy={p.y} r={hover === p.row.model ? 6.5 : 5} fill={pal.model(p.row.model)} stroke={pal.surface} strokeWidth={2} />
              </g>
            ))}
            {labels.map((l) => (
              <text key={l.model} x={l.x} y={l.y} textAnchor={l.anchor} fontSize={11} fill={pal.label} pointerEvents="none">
                {l.model}
              </text>
            ))}
          </svg>
        )}
        {hovered && (
          <div
            className="pointer-events-none absolute z-10 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg"
            style={{ left: Math.min(hovered.x + 14, width - 200), top: Math.max(hovered.y - 60, 0) }}
          >
            <p className="mb-1 flex items-center gap-1.5 font-medium text-slate-700">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: pal.model(hovered.row.model) }} />
              {hovered.row.model}
            </p>
            <p>
              <span className="font-semibold tabular-nums text-slate-900">{fmtInt(hovered.row.lostSales)}</span> <span className="text-slate-500">lost sales (units)</span>
            </p>
            <p>
              <span className="font-semibold tabular-nums text-slate-900">{fmt1(hovered.row.avgStock)}</span> <span className="text-slate-500">avg stock per series</span>
            </p>
            <p>
              <span className="font-semibold tabular-nums text-slate-900">{fmtPct(hovered.row.fillRate)}</span> <span className="text-slate-500">fill rate</span>
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
