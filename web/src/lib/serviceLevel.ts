// Service level -> safety factor Z.

/**
 * Inverse of the standard normal CDF (Acklam's rational approximation).
 * Relative error below 1.2e-9 for 0 < p < 1, far more than the UI needs.
 */
export function inverseNormalCdf(p: number): number {
  if (!(p > 0 && p < 1)) throw new Error(`p must be in (0, 1), got ${p}`)
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239]
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1]
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783]
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416]
  const pLow = 0.02425
  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p))
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  } else if (p <= 1 - pLow) {
    const q = p - 0.5
    const r = q * q
    return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p))
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  }
}

/** Service levels offered in the UI, in percent. */
export const SERVICE_LEVELS = [90, 95, 97.5, 99] as const
export type ServiceLevel = (typeof SERVICE_LEVELS)[number]

/** The notebook's default service level; it uses meta.z (1.65) so the app reproduces the Python results. */
export const DEFAULT_SERVICE_LEVEL: ServiceLevel = 95

/** Z for a service level. 95% uses the notebook's Z (meta.z = 1.65); the others use the exact inverse normal. */
export function zForServiceLevel(level: number, notebookZ: number): number {
  if (level === DEFAULT_SERVICE_LEVEL) return notebookZ
  return inverseNormalCdf(level / 100)
}
