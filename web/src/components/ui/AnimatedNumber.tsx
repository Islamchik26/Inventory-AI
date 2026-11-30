import { fmtInt } from '../../lib/format'
import { useAnimatedNumber } from '../../state/useAnimatedNumber'

/** A number that counts up on load and rolls to new values when it changes. */
export function AnimatedNumber({ value, format = fmtInt, duration }: { value: number; format?: (v: number) => string; duration?: number }) {
  const shown = useAnimatedNumber(value, duration)
  return <span className="tabular-nums">{format(shown)}</span>
}
