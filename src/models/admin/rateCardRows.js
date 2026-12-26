// Model: Rate Card price tables, kept as rows the admin edits (no React, no API).
// A row is { key, duration_min, prices: { [players]: '150' } }. Prices are strings so inputs can be blank.
// Fixed pricing edits the row at the billing interval; custom pricing edits every row. Both share the rows,
// so switching between them loses nothing.

let nextKey = 0
const newKey = () => `row-${++nextKey}`
const byDuration = (a, b) => (Number(a.duration_min) || 0) - (Number(b.duration_min) || 0)

export const newRow = (duration_min = '') => ({ key: newKey(), duration_min, prices: {} })

/** API rates [{ duration_min, players, price }] → rows sorted by duration. */
export function toRows(rates) {
  const map = new Map()
  for (const r of rates) {
    if (!map.has(r.duration_min)) map.set(r.duration_min, newRow(r.duration_min))
    map.get(r.duration_min).prices[r.players] = String(Number(r.price))
  }
  return [...map.values()].sort(byDuration)
}

/** Rows → API rates. Leaves out blank prices, players above maxPlayers and rows without a valid duration. */
export function fromRows(rows, maxPlayers) {
  const rates = []
  for (const row of rows) {
    const duration = Number(row.duration_min)
    if (!Number.isInteger(duration) || duration < 1 || row.duration_min === '') continue
    for (const [players, price] of Object.entries(row.prices)) {
      if (price === '' || price == null || Number(players) > maxPlayers || Number.isNaN(Number(price))) continue
      rates.push({ duration_min: duration, players: Number(players), price: Number(price) })
    }
  }
  return rates.sort((a, b) => a.duration_min - b.duration_min || a.players - b.players)
}

/** Durations that appear on more than one row. */
export function duplicateDurations(rows) {
  const seen = new Set()
  const dupes = new Set()
  for (const { duration_min } of rows) {
    const d = Number(duration_min)
    if (duration_min === '' || !d) continue
    if (seen.has(d)) dupes.add(d)
    seen.add(d)
  }
  return [...dupes]
}

const findInterval = (rows, interval) => rows.find((r) => Number(r.duration_min) === Number(interval))

/** Prices for one billing interval: { [players]: '150' }. */
export const fixedPrices = (rows, interval) => findInterval(rows, interval)?.prices || {}

/** Set one fixed price; adds the interval row if there isn't one. Returns new rows. */
export function setFixedPrice(rows, interval, players, value) {
  const row = findInterval(rows, interval)
  if (!row) return [...rows, { ...newRow(Number(interval)), prices: { [players]: value } }].sort(byDuration)
  return rows.map((r) => (r === row ? { ...r, prices: { ...r.prices, [players]: value } } : r))
}

/** When the billing interval changes on fixed pricing, move the fixed prices to the new interval. */
export function changeInterval(rows, mode, from, to) {
  if (mode !== 'fixed' || Number(from) === Number(to)) return rows
  const row = findInterval(rows, from)
  if (!row) return rows
  return rows
    .filter((r) => r === row || Number(r.duration_min) !== Number(to))
    .map((r) => (r === row ? { ...r, duration_min: to } : r))
    .sort(byDuration)
}
