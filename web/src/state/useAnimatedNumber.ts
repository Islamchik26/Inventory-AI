import { useEffect, useRef, useState } from 'react'
import { tween } from '../lib/motion'

/** True when the user's system asks for less motion; animations then jump straight to the end. */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
}

/** Last value shown per memory key, so a number doesn't recount from 0 every time its page is revisited. */
const lastShown = new Map<string, number>()

/**
 * Animates a number towards `target`: counts up from 0 the first time, then rolls from the current
 * value to each new target (e.g. when the model, service level or store changes).
 * With a `memoryKey`, the starting point survives page changes: revisiting shows the value at once,
 * and switching between stores rolls from one store's value to the other's.
 */
export function useAnimatedNumber(target: number, { duration = 700, memoryKey }: { duration?: number; memoryKey?: string } = {}): number {
  const [reduce] = useState(prefersReducedMotion)
  const [initial] = useState(() => (reduce ? target : memoryKey !== undefined ? (lastShown.get(memoryKey) ?? 0) : 0))
  const [value, setValue] = useState(initial)
  const current = useRef(initial)

  useEffect(() => {
    const remember = (v: number) => {
      current.current = v
      if (memoryKey !== undefined) lastShown.set(memoryKey, v)
    }
    if (reduce || !Number.isFinite(target) || current.current === target) {
      remember(target)
      setValue(target)
      return
    }
    const from = current.current
    const start = performance.now()
    let frame = 0
    const step = (now: number) => {
      const v = tween(from, target, now - start, duration)
      remember(v)
      setValue(v)
      if (v !== target) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, duration, reduce, memoryKey])

  return value
}
