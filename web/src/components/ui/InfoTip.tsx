import type { ReactNode } from 'react'

/** Hover/focus tooltip. The trigger is focusable so keyboard users get the same text. Hidden tips take no layout space (no page overflow). */
export function InfoTip({ children, tip, align = 'center' }: { children: ReactNode; tip: ReactNode; align?: 'center' | 'left' | 'right' }) {
  const pos = align === 'left' ? 'left-0' : align === 'right' ? 'right-0' : 'left-1/2 -translate-x-1/2'
  return (
    <span className="group relative inline-flex">
      <span tabIndex={0} className="inline-flex cursor-help items-center rounded outline-none focus-visible:ring-2 focus-visible:ring-teal-600">
        {children}
      </span>
      <span
        role="tooltip"
        className={`pointer-events-none absolute top-full z-30 mt-1.5 hidden w-64 rounded-md bg-slate-900 px-3 py-2 text-left text-xs font-normal leading-relaxed whitespace-normal text-white normal-case shadow-lg group-focus-within:block group-hover:block ${pos}`}
      >
        {tip}
      </span>
    </span>
  )
}
