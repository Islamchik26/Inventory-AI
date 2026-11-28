import type { ReactNode } from 'react'

export function LoadingScreen({ message = 'Loading forecasts…' }: { message?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-slate-500" role="status" aria-live="polite">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-teal-600" />
      <p className="text-sm">{message}</p>
      <p className="text-xs text-slate-400">Parsing 1,200 item-store series and 8 models</p>
    </div>
  )
}

export function ErrorPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto mt-16 max-w-lg rounded-xl border border-red-200 bg-red-50 p-6 text-red-800" role="alert">
      <h1 className="font-semibold">{title}</h1>
      <div className="mt-2 text-sm">{children}</div>
    </div>
  )
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 px-6 py-10 text-center">
      <p className="text-sm font-medium text-slate-700">{title}</p>
      {children && <div className="mt-1 text-xs text-slate-500">{children}</div>}
    </div>
  )
}
