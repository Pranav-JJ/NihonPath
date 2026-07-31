/** Small date helpers. All "day keys" are local-time `YYYY-MM-DD` strings. */

export function todayKey(d: Date = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Add (or subtract) whole days to a `YYYY-MM-DD` key, returning a new key. */
export function addDaysToKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(y, (m ?? 1) - 1, d ?? 1)
  date.setDate(date.getDate() + days)
  return todayKey(date)
}

/** Whole days between two day keys (b - a); positive if b is later. */
export function daysBetweenKeys(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  const da = Date.UTC(ay ?? 0, (am ?? 1) - 1, ad ?? 1)
  const db = Date.UTC(by ?? 0, (bm ?? 1) - 1, bd ?? 1)
  return Math.round((db - da) / 86_400_000)
}
