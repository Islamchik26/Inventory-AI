// User-facing names for the dataset's codes. The codes (CA_1, FOODS_1, …) stay in URLs, data and exports;
// the interface shows these labels instead.

const STATE_NAMES: Record<string, string> = { CA: 'California', TX: 'Texas', WI: 'Wisconsin' }

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()

/** "CA_1" -> "Store 1". Unknown formats are shown as they are. */
export function storeLabel(storeId: string): string {
  const m = /^[A-Z]{2}_(\d+)$/.exec(storeId)
  return m ? `Store ${m[1]}` : storeId
}

/** "CA" -> "California". */
export const stateLabel = (code: string) => STATE_NAMES[code] ?? code

/** "FOODS" -> "Foods". */
export const categoryLabel = (code: string) => titleCase(code)

/** "FOODS_1" -> "Foods 1". */
export function deptLabel(deptId: string): string {
  const m = /^([A-Z]+)_(\d+)$/.exec(deptId)
  return m ? `${titleCase(m[1])} ${m[2]}` : deptId
}

/** "Store 1, Store 2, Store 3 and Store 4" */
export function storeList(storeIds: string[]): string {
  const names = storeIds.map(storeLabel)
  return names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}
