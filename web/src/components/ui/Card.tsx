import type { CSSProperties, ReactNode } from 'react'

export function Card({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white shadow-sm ${className}`} style={style}>
      {children}
    </section>
  )
}

export function CardHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-4">
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  )
}

interface KpiCardProps {
  label: string
  value: ReactNode
  unit?: string
  detail?: ReactNode
  extra?: ReactNode
  className?: string
  style?: CSSProperties
}

export function KpiCard({ label, value, unit, detail, extra, className = '', style }: KpiCardProps) {
  return (
    <Card className={`flex flex-col px-5 py-4 ${className}`} style={style}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        {extra}
      </div>
      <p className="mt-2 truncate text-2xl font-semibold text-slate-900">
        {value}
        {unit && <span className="ml-1 text-sm font-normal text-slate-500">{unit}</span>}
      </p>
      {detail && <p className="mt-1 text-xs text-slate-500">{detail}</p>}
    </Card>
  )
}
