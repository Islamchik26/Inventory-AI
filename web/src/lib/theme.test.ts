import { describe, expect, it } from 'vitest'
import { chartPalette } from './colors'
import { otherTheme, parseStoredTheme, resolveTheme } from './theme'

describe('theme choice', () => {
  it('follows the system until the user picks a theme', () => {
    expect(resolveTheme(null, true)).toBe('dark')
    expect(resolveTheme(null, false)).toBe('light')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })

  it('ignores unknown stored values', () => {
    expect(parseStoredTheme('dark')).toBe('dark')
    expect(parseStoredTheme('blue')).toBeNull()
    expect(parseStoredTheme(null)).toBeNull()
    expect(otherTheme('dark')).toBe('light')
  })
})

describe('chart palette', () => {
  it('keeps each model on the same hue slot in both themes', () => {
    const light = chartPalette('light')
    const dark = chartPalette('dark')
    expect(light.model('XGBoost')).toBe('#257de0')
    expect(dark.model('XGBoost')).toBe('#338ced')
    expect(dark.model('LSTM')).toBe('#e76624')
    expect(light.model('Unknown')).toBe(dark.model('Unknown'))
  })

  it('uses light ink on the dark surface and dark ink on the light one', () => {
    expect(chartPalette('light').sales).toBe('#334155')
    expect(chartPalette('dark').sales).toBe('#e2e8f0')
    expect(chartPalette('dark').surface).toBe('#0f172a')
  })
})
