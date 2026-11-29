// Models page helpers: best values per column and the "What we found" text (pure functions).
import { fmtInt, fmtPct } from './format'
import type { Meta, ModelComparisonRow, SimulationRow } from './types'

export type Best = 'min' | 'max' | 'closestTo1'

/** Indexes of the best value(s) in a column (ties all count). NaN values never win. */
export function bestIndexes(values: number[], mode: Best): Set<number> {
  const score = (v: number) => (mode === 'min' ? v : mode === 'max' ? -v : Math.abs(v - 1))
  let best = Infinity
  values.forEach((v) => Number.isFinite(v) && (best = Math.min(best, score(v))))
  return new Set(values.flatMap((v, i) => (Number.isFinite(v) && Math.abs(score(v) - best) < 1e-12 ? [i] : [])))
}

/** The reference row ("Perfect forecast (reference)") in the simulation table. */
export const isReference = (model: string) => /perfect|reference/i.test(model)

export interface Finding {
  title: string
  body: string
}

const BASELINE = 'Moving average (28d)'

/** The five key findings (CLAUDE.md §5), with numbers taken from the exported results wherever they exist. */
export function buildFindings(meta: Meta, comparison: ModelComparisonRow[], simulation: SimulationRow[]): Finding[] {
  const out: Finding[] = []
  const cmp = (m: string) => comparison.find((r) => r.model === m)
  const sim = (m: string) => simulation.find((r) => r.model === m)
  const models = simulation.filter((r) => !isReference(r.model))

  // 1. Best daily accuracy
  const bestDaily = comparison.reduce<ModelComparisonRow | undefined>((b, r) => (!b || r.wapeTest < b.wapeTest ? r : b), undefined)
  const base = cmp(BASELINE)
  if (bestDaily) {
    out.push({
      title: `Best daily accuracy: ${bestDaily.model}`,
      body: base
        ? `${bestDaily.model} had the lowest daily error on the test period (WAPE ${fmtPct(bestDaily.wapeTest)}), ${bestDaily.wapeGainPct.toFixed(1)}% lower than the 28-day moving-average baseline (${fmtPct(base.wapeTest)}).`
        : `${bestDaily.model} had the lowest daily error on the test period (WAPE ${fmtPct(bestDaily.wapeTest)}).`,
    })
  }

  // 2. Best for inventory decisions
  const fewestLost = models.reduce<SimulationRow | undefined>((b, r) => (!b || r.lostSales < b.lostSales ? r : b), undefined)
  const bestFill = models.reduce<SimulationRow | undefined>((b, r) => (!b || r.fillRate > b.fillRate ? r : b), undefined)
  if (fewestLost && bestFill) {
    const same = fewestLost.model === bestFill.model
    const bias = cmp(fewestLost.model)?.biasTest
    out.push({
      title: `Best for inventory decisions: ${fewestLost.model}`,
      body:
        `In the 28-day inventory simulation, ${fewestLost.model} had the fewest lost sales (${fmtInt(fewestLost.lostSales)} units)` +
        (same ? ` and the highest fill rate (${fmtPct(fewestLost.fillRate)}). ` : `; ${bestFill.model} had the highest fill rate (${fmtPct(bestFill.fillRate)}). `) +
        `Orders depend on demand summed over several days, so a forecast that is right on average matters more than daily accuracy` +
        (bias !== undefined ? `: ${fewestLost.model}'s forecasts are nearly unbiased (${fmtPct(bias)} of actual sales).` : '.'),
    })
  }

  // 3. Median-forecast bias
  const medians = ['TFT', 'DeepAR'].map(cmp).filter((r): r is ModelComparisonRow => !!r)
  if (medians.length) {
    const under = medians.reduce((s, r) => s + (1 - r.biasTest), 0) / medians.length
    const tft = sim('TFT')
    const tftBc = sim('TFT (bias-corrected)')
    const cut = tft && tftBc ? (tft.lostSales - tftBc.lostSales) / tft.lostSales : NaN
    out.push({
      title: 'Median forecasts run low',
      body:
        `${medians.map((r) => r.model).join(' and ')} forecast the median, which for skewed sales data runs about ${Math.round(under * 100)}% below actual sales ` +
        `(${medians.map((r) => `${r.model} ${fmtPct(r.biasTest)}`).join(', ')} of actual), which leads to under-ordering.` +
        (Number.isFinite(cut)
          ? ` Bias correction (scaling forecasts by the validation under-forecast) cut TFT's lost sales by ${Math.round(cut * 100)}% (${fmtInt(tft!.lostSales)} → ${fmtInt(tftBc!.lostSales)}).`
          : ''),
    })
  }

  // 4. Model selection
  const picked = cmp(meta.bestModel)
  const pickedSim = sim(meta.bestModel)
  if (picked && fewestLost && fewestLost.model !== meta.bestModel) {
    const winner = cmp(fewestLost.model)
    out.push({
      title: `Validation picked ${meta.bestModel}`,
      body:
        `Choosing the model with the lowest 7-day validation error selected ${meta.bestModel}. On the test period ${fewestLost.model} did better` +
        (winner ? ` (7-day WAPE ${fmtPct(winner.wape7dTest)} vs ${fmtPct(picked.wape7dTest)}` : '') +
        (pickedSim ? `${winner ? '; ' : ' ('}lost sales ${fmtInt(fewestLost.lostSales)} vs ${fmtInt(pickedSim.lostSales)})` : winner ? ')' : '') +
        `, so a single 28-day validation window is an imperfect guide.`,
    })
  } else if (picked) {
    out.push({ title: `Validation picked ${meta.bestModel}`, body: `Choosing the model with the lowest 7-day validation error selected ${meta.bestModel}.` })
  }

  // 5. More data (separate single-store experiment on CA_1; these numbers are not in the exported files)
  out.push({
    title: 'More data: no accuracy gain, but one model for all stores',
    body:
      'Training on all 4 stores instead of one gave no accuracy gain on Store 1 when each was tuned to its best setting (7-day WAPE 28.2% vs 27.8%). ' +
      'The whole-state model is still useful in practice: one model serves all stores, and it enables the store dashboards and transfers.',
  })
  return out
}
