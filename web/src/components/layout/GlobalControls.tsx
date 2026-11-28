import { useData } from '../../data/DataContext'
import { LEAD_TIME_MIN, maxLeadTime } from '../../lib/settings'
import { SERVICE_LEVELS, zForServiceLevel, type ServiceLevel } from '../../lib/serviceLevel'
import { useSettings } from '../../state/useSettings'
import { InfoTip } from '../ui/InfoTip'
import { InfoIcon } from '../ui/icons'

const label = 'text-[11px] font-medium uppercase tracking-wide text-slate-500'
const select =
  'h-8 rounded-md border border-slate-300 bg-white pl-2.5 pr-8 text-sm text-slate-900 shadow-xs outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/30'

/** Model, service level and lead time. They apply to every page and live in the URL. */
export function GlobalControls() {
  const { meta, models } = useData()
  const { settings, ctx, update, reset, isDefault } = useSettings()
  const isBest = settings.model === meta.bestModel
  const z = zForServiceLevel(settings.serviceLevel, meta.z)
  const leadTimes = Array.from({ length: maxLeadTime(ctx) - LEAD_TIME_MIN + 1 }, (_, i) => LEAD_TIME_MIN + i)

  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
      <div className="flex flex-col gap-1">
        <label htmlFor="ctl-model" className={label}>
          Forecast model
        </label>
        <div className="flex items-center gap-2">
          <select id="ctl-model" className={select} value={settings.model} onChange={(e) => update({ model: e.target.value })}>
            {models.map((m) => (
              <option key={m} value={m}>
                {m}
                {m === meta.bestModel ? ' (default)' : ''}
              </option>
            ))}
          </select>
          {isBest ? (
            <InfoTip tip="This model had the lowest validation error on 7-day totals (28 days before the test period), so the notebook used it for recommendations.">
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800 ring-1 ring-inset ring-teal-600/20">
                <InfoIcon className="h-3 w-3" />
                Selected by validation
              </span>
            </InfoTip>
          ) : (
            <button type="button" onClick={() => update({ model: meta.bestModel })} className="text-xs font-medium text-teal-700 hover:underline">
              Use {meta.bestModel} (selected by validation)
            </button>
          )}
        </div>
      </div>

      <fieldset className="flex flex-col gap-1">
        <legend className={`${label} mb-1`}>Service level</legend>
        <div className="flex items-center gap-2">
          <div className="inline-flex h-8 rounded-md border border-slate-300 bg-white p-0.5 shadow-xs">
            {SERVICE_LEVELS.map((sl) => (
              <button
                key={sl}
                type="button"
                aria-pressed={settings.serviceLevel === sl}
                onClick={() => update({ serviceLevel: sl as ServiceLevel })}
                className={`rounded px-2.5 text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  settings.serviceLevel === sl ? 'bg-slate-900 font-medium text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {sl}%
              </button>
            ))}
          </div>
          <InfoTip tip="Chance of not running out before the next order arrives. It sets the safety factor Z: 95% uses the notebook's Z = 1.65 so the results match the Python export.">
            <span className="text-xs tabular-nums text-slate-500">Z = {z.toFixed(z === meta.z ? 2 : 3)}</span>
          </InfoTip>
        </div>
      </fieldset>

      <div className="flex flex-col gap-1">
        <label htmlFor="ctl-lead" className={label}>
          Lead time
        </label>
        <div className="flex items-center gap-2">
          <select id="ctl-lead" className={select} value={settings.leadTime} onChange={(e) => update({ leadTime: Number(e.target.value) })}>
            {leadTimes.map((d) => (
              <option key={d} value={d}>
                {d} {d === 1 ? 'day' : 'days'}
              </option>
            ))}
          </select>
          <span className="text-xs text-slate-500">review every {meta.review} days</span>
        </div>
      </div>

      {!isDefault && (
        <button type="button" onClick={reset} className="ml-auto pb-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:underline">
          Reset to defaults
        </button>
      )}
    </div>
  )
}
