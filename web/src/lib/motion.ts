// Small animation helpers (pure).

/** Ease-out cubic: fast start, gentle stop. t in [0, 1]. */
export const easeOutCubic = (t: number) => 1 - (1 - Math.min(Math.max(t, 0), 1)) ** 3

/** Value between `from` and `to` after `elapsed` ms of a `duration` ms ease-out animation. Lands exactly on `to`. */
export function tween(from: number, to: number, elapsed: number, duration: number): number {
  if (duration <= 0 || elapsed >= duration) return to
  return from + (to - from) * easeOutCubic(elapsed / duration)
}

/** Staggered entrance delay for the i-th element, in ms. */
export const stagger = (i: number, step = 70) => `${i * step}ms`
