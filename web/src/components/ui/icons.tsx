// Small inline icons (no icon library needed).
type IconProps = { className?: string }

const base = 'inline-block shrink-0'

export const AlertIcon = ({ className = 'h-3.5 w-3.5' }: IconProps) => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={`${base} ${className}`}>
    <path d="M8 1.5a1 1 0 0 1 .87.5l6.5 11.25A1 1 0 0 1 14.5 14.75h-13a1 1 0 0 1-.87-1.5L7.13 2A1 1 0 0 1 8 1.5Zm0 4a.75.75 0 0 0-.75.75v3.5a.75.75 0 0 0 1.5 0v-3.5A.75.75 0 0 0 8 5.5Zm0 7.25a.9.9 0 1 0 0-1.8.9.9 0 0 0 0 1.8Z" />
  </svg>
)

export const CartIcon = ({ className = 'h-3.5 w-3.5' }: IconProps) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`${base} ${className}`}>
    <path d="M1.5 2h2l1.6 8h7.4l1.5-5.5H4.3" />
    <circle cx="6.5" cy="13.2" r="1.1" fill="currentColor" stroke="none" />
    <circle cx="11.5" cy="13.2" r="1.1" fill="currentColor" stroke="none" />
  </svg>
)

export const CheckIcon = ({ className = 'h-3.5 w-3.5' }: IconProps) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`${base} ${className}`}>
    <path d="M3 8.5l3.2 3L13 4.5" />
  </svg>
)

export const InfoIcon = ({ className = 'h-3.5 w-3.5' }: IconProps) => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={`${base} ${className}`}>
    <path d="M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1Zm0 6a.75.75 0 0 0-.75.75v3.5a.75.75 0 0 0 1.5 0v-3.5A.75.75 0 0 0 8 7Zm0-2.75a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Z" />
  </svg>
)

export const ArrowRightIcon = ({ className = 'h-3.5 w-3.5' }: IconProps) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`${base} ${className}`}>
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
)

export const CalendarIcon = ({ className = 'h-3.5 w-3.5' }: IconProps) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true" className={`${base} ${className}`}>
    <rect x="2" y="3" width="12" height="11" rx="2" />
    <path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" />
  </svg>
)

export const SunIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true" className={`${base} ${className}`}>
    <circle cx="8" cy="8" r="3" />
    <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1" />
  </svg>
)

export const MoonIcon = ({ className = 'h-4 w-4' }: IconProps) => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={`${base} ${className}`}>
    <path d="M13.6 10.2A6 6 0 0 1 5.8 2.4a.5.5 0 0 0-.7-.6A6.5 6.5 0 1 0 14.2 10.9a.5.5 0 0 0-.6-.7Z" />
  </svg>
)
