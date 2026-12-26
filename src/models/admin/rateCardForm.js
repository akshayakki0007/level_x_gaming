// Model (pure): Rate Card card <-> form draft. Fixed pricing: one price per player count per billing interval.

export const MAX_PLAYERS = 10
const whole = (v, min, max) => /^\d+$/.test(String(v).trim()) && Number(v) >= min && Number(v) <= max

export function toDraft(type) {
  const byPlayers = new Map(type.prices.map((p) => [p.players, String(p.price)]))
  return {
    name: type.name,
    interval: String(type.billing_interval_min),
    maxPlayers: String(type.max_players),
    prices: Array.from({ length: type.max_players }, (_, i) => byPlayers.get(i + 1) ?? ''),
  }
}

/** One price box per player; keeps what was typed when Max players changes. */
export function resizePrices(prices, count) {
  if (!Number.isInteger(count) || count < 1 || count > MAX_PLAYERS) return prices
  return Array.from({ length: count }, (_, i) => prices[i] ?? '')
}

/** @returns {{name?: string, interval?: string, maxPlayers?: string, prices?: Record<number, string>}} empty when valid */
export function validateDraft(d) {
  const errors = {}
  if (!d.name.trim()) errors.name = 'Enter a name.'
  if (!whole(d.interval, 1, 1440)) errors.interval = 'Whole minutes, 1–1440.'
  if (!whole(d.maxPlayers, 1, MAX_PLAYERS)) errors.maxPlayers = `1–${MAX_PLAYERS} players.`
  const prices = {}
  d.prices.forEach((p, i) => {
    const v = p.trim()
    if (v !== '' && !(/^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= 1000000)) prices[i] = 'Enter a price like 150 or 99.50.'
  })
  if (Object.keys(prices).length) errors.prices = prices
  return errors
}

export function toPayload(d) {
  return {
    name: d.name.trim(),
    billing_interval_min: Number(d.interval),
    max_players: Number(d.maxPlayers),
    prices: d.prices
      .map((p, i) => ({ players: i + 1, raw: p.trim() }))
      .filter((p) => p.raw !== '')
      .map((p) => ({ players: p.players, price: Number(p.raw) })),
  }
}
