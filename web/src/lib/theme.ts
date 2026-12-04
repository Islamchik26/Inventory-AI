// Light / dark theme choice (pure). The inline script in index.html applies the same rule before first paint.

export type Theme = 'light' | 'dark'

/** localStorage key; keep in sync with the inline script in index.html. */
export const THEME_STORAGE_KEY = 'inventory-ai-theme'

/** A stored choice, or null when the user hasn't chosen (then the system setting decides). */
export const parseStoredTheme = (value: string | null): Theme | null => (value === 'light' || value === 'dark' ? value : null)

export const resolveTheme = (stored: Theme | null, systemPrefersDark: boolean): Theme => stored ?? (systemPrefersDark ? 'dark' : 'light')

export const otherTheme = (theme: Theme): Theme => (theme === 'dark' ? 'light' : 'dark')
