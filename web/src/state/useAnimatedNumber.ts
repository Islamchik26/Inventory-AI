import { useEffect, useRef, useState } from 'react'
import { tween } from '../lib/motion'

/** True when the user's system asks for less motion; animations then jump straight to the end. */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
}

/**
 * Animates a number towards `target`: counts up from 0 on first render, then rolls from the
 * current value to each new target (e.g. when the model or service level changes).
 */
export function useAnimatedNumber(target: number, duration = 700): number {
  const [reduce] = useState(prefersReducedMotion)
  const [value, setValue] = useState(reduce ? target : 0)
  const current = useRef(reduce ? target : 0)

  useEffect(() => {
    if (reduce || !Number.isFinite(target)) {
      current.current = target
      setValue(target)
      return
    }
    const from = current.current
    const start = performance.now()
    let frame = 0
    const step = (now: number) => {
      const v = tween(from, target, now - start, duration)
      current.current = v
      setValue(v)
      if (v !== target) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, duration, reduce])

  return value
}
