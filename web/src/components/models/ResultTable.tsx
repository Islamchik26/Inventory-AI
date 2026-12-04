import type { ReactNode } from 'react'
import { useChartPalette } from '../../state/ThemeContext'
import { bestIndexes, type Best } from '../../lib/models'
import { InfoTip } from '../ui/InfoTip'
import { InfoIcon } from '../ui/icons'

export interface ResultColumn<T> {
  label: string
  value: (row: T) => number
  format: (v: number) => string
  /** How to pick the best value; omit to highlight nothing. */
  best?: Best
  tip?: string
}

interface Props<T> {
  rows: T[]
  model: (row: T) => string
  columns: ResultColumn<T>[]
  /** Rows excluded from "best" (e.g. the perfect-forecast reference). */
  excludeFromBest?: (row: T) => boolean
  /** Extra content after the model name (badges). */
  badges?: (row: T) => ReactNode
  highlightModel?: string
  caption: string
}

export function ModelName({ model }: { model: string }) {
  const pal = useChartPalette()
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className="h-0.5 w-3.5 rounded" style={{ background: pal.model(model) }} />
      {model}
    </span>
  )
}

/** Results table with the best value in each column highlighted (bold, tinted, and marked for screen readers). */
export function ResultTable<T>({ rows, model, columns, excludeFromBest, badges, highlightModel, caption }: Props<T>) {
  const candidates = rows.map((r) => !excludeFromBest?.(r))
  const best = columns.map((c) => (c.best ? bestIndexes(rows.map((r, i) => (candidates[i] ? c.value(r) : NaN)), c.best) : new Set<number>()))

  return (
    // relative: keeps the absolutely positioned sr-only labels inside the scroll area (otherwise they widen the page).
    <div className="relative overflow-x-auto">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="[&>th]:border-b [&>th]:border-slate-200 [&>th]:bg-slate-50 [&>th]:px-3 [&>th]:py-2 [&>th]:text-xs [&>th]:font-medium [&>th]:text-slate-600">
            <th scope="col" className="pl-5 text-left">
              Model
            </th>
            {columns.map((c) => (
              <th key={c.label} scope="col" className="text-right whitespace-nowrap last:pr-5">
                <span className="inline-flex items-center gap-1">
                  {c.tip && (
                    <InfoTip tip={c.tip} align="right">
                      <InfoIcon className="h-3.5 w-3.5 text-slate-400" />
                    </InfoTip>
                  )}
                  {c.label}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const name = model(r)
            const ref = !candidates[i]
            return (
              <tr
                key={name}
                className={`[&>td]:border-b [&>td]:border-slate-100 [&>td]:px-3 [&>td]:py-2 ${ref ? 'bg-slate-50/70 italic text-slate-500' : ''} ${
                  name === highlightModel ? 'bg-teal-50/50' : ''
                }`}
              >
                <th scope="row" className="border-b border-slate-100 py-2 pr-3 pl-5 text-left font-medium text-slate-800">
                  <span className="inline-flex flex-wrap items-center gap-2">
                    {ref ? name : <ModelName model={name} />}
                    {badges?.(r)}
                  </span>
                </th>
                {columns.map((c, j) => {
                  const isBest = best[j].has(i)
                  return (
                    <td key={c.label} className={`text-right tabular-nums last:pr-5 ${isBest ? 'font-semibold text-emerald-800' : ''}`}>
                      {isBest ? (
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 ring-1 ring-emerald-600/20 ring-inset">
                          {c.format(c.value(r))}
                          <span className="sr-only"> (best)</span>
                        </span>
                      ) : (
                        c.format(c.value(r))
                      )}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
