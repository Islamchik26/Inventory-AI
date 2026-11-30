import { describe, expect, it } from 'vitest'
import { easeOutCubic, stagger, tween } from './motion'

describe('motion helpers', () => {
  it('eases from 0 to 1 and clamps', () => {
    expect(easeOutCubic(0)).toBe(0)
    expect(easeOutCubic(1)).toBe(1)
    expect(easeOutCubic(0.5)).toBeCloseTo(0.875)
    expect(easeOutCubic(-1)).toBe(0)
    expect(easeOutCubic(2)).toBe(1)
  })

  it('tweens between values and lands exactly on the target', () => {
    expect(tween(0, 100, 0, 700)).toBe(0)
    expect(tween(0, 100, 350, 700)).toBeCloseTo(87.5)
    expect(tween(45586, 44215, 700, 700)).toBe(44215)
    expect(tween(10, 20, 5, 0)).toBe(20)
    expect(tween(200, 100, 350, 700)).toBeCloseTo(112.5) // counting down works too
  })

  it('staggers delays', () => {
    expect(stagger(0)).toBe('0ms')
    expect(stagger(3)).toBe('210ms')
    expect(stagger(2, 50)).toBe('100ms')
  })
})
