// Model (pure): Rate Card card <-> form draft.
// Tabs: Day Pricing (price per day × players), Accessories, Happy Hours. Days are 1 = Mon … 7 = Sun.

export const MAX_PLAYERS = 10
export const DAYS = [
  { n: 1, short: 'Mon' }, { n: 2, short: 'Tue' }, { n: 3, short: 'Wed' }, { n: 4, short: 'Thu' },
  { n: 5, short: 'Fri' }, { n: 6, short: 'Sat', weekend: true }, { n: 7, short: 'Sun', weekend: true },
].map((d) => ({ weekend: false, ...d }))
export const BILLING = [
  { value: 'fixed', label: 'Fixed Price' },
  { value: 'per_interval', label: 'Per Interval' },
]

const PRICE_RE = /^\d+(\.\d{1,2})?$/
const PRICE_MSG = 'Enter a price like 150 or 99.50.'
const badPrice = (v) => !(PRICE_RE.test(v.trim()) && Number(v) <= 1000000)
const isTime = (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v)

/** { 1: ['150', ''], …, 7: [...] } — one text box per player for every day. */
function grid(rows, players) {
  const by = new Map(rows.map((r) => [`${r.day}-${r.players}`, String(r.price)]))
  return Object.fromEntries(DAYS.map(({ n }) => [n, Array.from({ length: players }, (_, i) => by.get(`${n}-${i + 1}`) ?? '')]))
}
const mapGrid = (g, fn) => Object.fromEntries(Object.entries(g).map(([day, row]) => [day, fn(row)]))

export function toDraft(type) {
  const players = type.max_players
  const hh = type.happy_hours
  return {
    interval: String(type.billing_interval_min),
    players,
    prices: grid(type.prices, players),
    accessories: type.accessories.map((a) => ({ key: `a${a.id}`, name: a.name, billing: a.billing, price: String(a.price) })),
    happy: { enabled: hh.is_enabled, start: hh.starts_at, end: hh.ends_at, days: [...hh.days], prices: grid(hh.prices, players) },
  }
}

export function addPlayer(d) {
  if (d.players >= MAX_PLAYERS) return d
  const add = (row) => [...row, '']
  return { ...d, players: d.players + 1, prices: mapGrid(d.prices, add), happy: { ...d.happy, prices: mapGrid(d.happy.prices, add) } }
}

export function removePlayer(d) {
  if (d.players <= 1) return d
  const drop = (row) => row.slice(0, -1)
  return { ...d, players: d.players - 1, prices: mapGrid(d.prices, drop), happy: { ...d.happy, prices: mapGrid(d.happy.prices, drop) } }
}

export const copyMondayToAll = (d) => ({ ...d, prices: mapGrid(d.prices, () => [...d.prices[1]]) })

export function toggleHappyDay(d, n) {
  const days = d.happy.days.includes(n) ? d.happy.days.filter((x) => x !== n) : [...d.happy.days, n].sort((a, b) => a - b)
  return { ...d, happy: { ...d.happy, days } }
}

export const addAccessory = (d, key) => ({ ...d, accessories: [...d.accessories, { key, name: '', billing: 'fixed', price: '' }] })
export const updateAccessory = (d, key, patch) => ({ ...d, accessories: d.accessories.map((a) => (a.key === key ? { ...a, ...patch } : a)) })
export const removeAccessory = (d, key) => ({ ...d, accessories: d.accessories.filter((a) => a.key !== key) })

function gridErrors(g, days) {
  const out = {}
  for (const n of days) {
    g[n].forEach((v, i) => { if (v.trim() !== '' && badPrice(v)) out[`${n}-${i}`] = PRICE_MSG })
  }
  return out
}

/** @returns {object} empty when valid; otherwise errors keyed by where they show: prices['day-index'], accessories[key], happy.* */
export function validateDraft(d) {
  const e = {}
  if (!/^\d+$/.test(d.interval.trim()) || Number(d.interval) < 1 || Number(d.interval) > 1440) e.interval = 'Whole minutes, 1–1440.'

  const prices = gridErrors(d.prices, DAYS.map((x) => x.n))
  if (Object.keys(prices).length) e.prices = prices

  const acc = {}
  for (const a of d.accessories) {
    const ae = {}
    if (!a.name.trim()) ae.name = 'Enter a name.'
    if (a.price.trim() === '' || badPrice(a.price)) ae.price = PRICE_MSG
    if (Object.keys(ae).length) acc[a.key] = ae
  }
  if (Object.keys(acc).length) e.accessories = acc

  // The server checks the times even while happy hours are OFF (they are kept for next time).
  const h = {}
  if (!isTime(d.happy.start) || !isTime(d.happy.end)) h.time = 'Enter both times.'
  else if (d.happy.end <= d.happy.start) h.time = 'Happy hours must end after they start.'
  if (d.happy.enabled && d.happy.days.length === 0) h.days = 'Pick at least one day.'
  const hp = gridErrors(d.happy.prices, d.happy.days)
  if (Object.keys(hp).length) h.prices = hp
  if (Object.keys(h).length) e.happy = h

  return e
}

function gridRows(g, days) {
  return days.flatMap((n) => g[n]
    .map((v, i) => ({ day: n, players: i + 1, raw: v.trim() }))
    .filter((r) => r.raw !== '')
    .map((r) => ({ day: r.day, players: r.players, price: Number(r.raw) })))
}

export function toPayload(d) {
  return {
    billing_interval_min: Number(d.interval),
    max_players: d.players,
    prices: gridRows(d.prices, DAYS.map((x) => x.n)),
    accessories: d.accessories.map((a) => ({ name: a.name.trim(), billing: a.billing, price: Number(a.price) })),
    happy_hours: {
      is_enabled: d.happy.enabled,
      starts_at: d.happy.start,
      ends_at: d.happy.end,
      days: d.happy.days,
      prices: gridRows(d.happy.prices, d.happy.days),
    },
  }
}
