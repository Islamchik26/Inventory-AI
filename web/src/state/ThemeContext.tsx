import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { chartPalette, type ChartPalette } from '../lib/colors'
import { THEME_STORAGE_KEY, otherTheme, parseStoredTheme, resolveTheme, type Theme } from '../lib/theme'
import { prefersReducedMotion } from './useAnimatedNumber'

interface ThemeState {
  theme: Theme
  toggle: () => void
}

const ThemeContext = createContext<ThemeState | null>(null)
const DARK_QUERY = '(prefers-color-scheme: dark)'

function readStored(): Theme | null {
  try {
    return parseStoredTheme(localStorage.getItem(THEME_STORAGE_KEY))
  } catch {
    return null // storage blocked (e.g. some privacy modes): just follow the system
  }
}

/** Light/dark theme: follows the system until the user toggles, then remembers the choice. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<Theme | null>(readStored)
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.(DARK_QUERY).matches ?? false)
  const theme = resolveTheme(stored, systemDark)

  useEffect(() => {
    const mq = window.matchMedia?.(DARK_QUERY)
    if (!mq) return
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Before paint, so a toggle never shows a frame in the old theme.
  useLayoutEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0b1120' : '#0E3B38')
  }, [theme])

  const toggle = useCallback(() => {
    const next = otherTheme(theme)
    const apply = () => {
      flushSync(() => setStored(next))
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next)
      } catch {
        // not stored; the theme still changes for this visit
      }
    }
    // Cross-fade the whole page (see .theme-switching in index.css); instant when motion is reduced or unsupported.
    if (typeof document.startViewTransition !== 'function' || prefersReducedMotion()) return apply()
    const root = document.documentElement
    root.classList.add('theme-switching')
    document.startViewTransition(apply).finished.finally(() => root.classList.remove('theme-switching'))
  }, [theme])

  const value = useMemo(() => ({ theme, toggle }), [theme, toggle])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeState {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>')
  return ctx
}

/** Chart colors for the current theme. */
export function useChartPalette(): ChartPalette {
  const { theme } = useTheme()
  return useMemo(() => chartPalette(theme), [theme])
}
