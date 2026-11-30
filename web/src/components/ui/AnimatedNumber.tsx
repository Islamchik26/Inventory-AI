import { fmtInt } from '../../lib/format'
import { useAnimatedNumber } from '../../state/useAnimatedNumber'

interface Props {
  value: number
  format?: (v: number) => string
  duration?: number
  /** Remembers the last shown value across page changes (see useAnimatedNumber). */
  memoryKey?: string
}

/** A number that counts up on first view and rolls to new values when it changes. */
export function AnimatedNumber({ value, format = fmtInt, duration, memoryKey }: Props) {
  const shown = useAnimatedNumber(value, { duration, memoryKey })
  return <span className="tabular-nums">{format(shown)}</span>
}
