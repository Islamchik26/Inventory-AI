import { useData } from '../../data/DataContext'
import { fmtDateLong } from '../../lib/format'
import { AppLink, AppNavLink } from '../ui/AppLink'
import { InfoTip } from '../ui/InfoTip'
import { CalendarIcon } from '../ui/icons'
import { GlobalControls } from './GlobalControls'
import { ThemeToggle } from './ThemeToggle'
import { storeLabel } from '../../lib/labels'

const navCls = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors ${isActive ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`

export function Header() {
  const { meta, historyDates } = useData()
  const today = historyDates.at(-1) ?? meta.testStart

  return (
    <header className="vt-header sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-6 py-3">
        <AppLink to="/" className="flex items-center gap-2">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="h-7 w-7" />
          <span className="font-semibold text-slate-900">Inventory AI</span>
        </AppLink>
        <nav className="flex flex-wrap items-center gap-1" aria-label="Main">
          <AppNavLink to="/" end className={navCls}>
            Overview
          </AppNavLink>
          {meta.stores.map((s) => (
            <AppNavLink key={s} to={`/store/${s}`} className={navCls}>
              {storeLabel(s)}
            </AppNavLink>
          ))}
          <AppNavLink to="/models" className={navCls}>
            Models
          </AppNavLink>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <InfoTip
            align="right"
            tip={`Retrospective demo: "today" is set to ${fmtDateLong(today)} and forecasts start the next day. The forecast period has already happened, so the app can also show what actually sold.`}
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs text-amber-900">
              <CalendarIcon />
              <span className="font-medium">Today (simulated):</span> {fmtDateLong(today)}
            </span>
          </InfoTip>
          <ThemeToggle />
        </div>
      </div>
      <div className="border-t border-slate-100 bg-slate-50/80">
        <div className="mx-auto max-w-7xl px-6 py-3">
          <GlobalControls />
        </div>
      </div>
    </header>
  )
}
