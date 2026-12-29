// Model (pure): dashboard station sessions — the live timer and cost.
// Same formula as api/app/Services/SessionPricing.php:
// cost = rate × intervals started (at least 1) + accessories (fixed: price × qty; per interval: price × qty × intervals).

/** Seconds played: wall time since start minus paused time. `now` is a ms timestamp on the server's clock. */
export function playedSeconds(s, now) {
  if (!s) return 0
  const end = s.ended_at ? Date.parse(s.ended_at) : s.paused_at ? Date.parse(s.paused_at) : now
  return Math.max(0, Math.floor((end - Date.parse(s.started_at)) / 1000) - s.paused_seconds)
}

export const intervals = (s, now) => Math.max(1, Math.ceil(playedSeconds(s, now) / (Math.max(1, s.interval_min) * 60)))

const round2 = (n) => Math.round(n * 100) / 100

/** { units, play, accessories, total } — all zero when there is no session. */
export function sessionCost(s, now) {
  if (!s) return { units: 0, play: 0, accessories: 0, total: 0 }
  const units = intervals(s, now)
  const play = round2((s.rate ?? 0) * units)
  const accessories = round2(s.accessories.reduce((sum, a) => sum + a.price * a.qty * (a.billing === 'per_interval' ? units : 1), 0))
  return { units, play, accessories, total: round2(play + accessories) }
}

// Stop timer: the session pauses once `stop_after_min` minutes have been played (the server enforces it).
export const STOP_PRESETS = [30, 60, 90]
export const WARN_SECONDS = 60

/** Seconds left before the stop timer pauses the session; null when there is no limit. */
export function remainingSeconds(s, now) {
  if (!s || s.stop_after_min == null) return null
  return Math.max(0, s.stop_after_min * 60 - playedSeconds(s, now))
}

/** 'none' (no limit), 'counting', 'warning' (last minute) or 'up' (limit reached). */
export function stopState(s, now) {
  const left = remainingSeconds(s, now)
  if (left === null) return 'none'
  if (left === 0) return 'up'
  return left <= WARN_SECONDS ? 'warning' : 'counting'
}

/**
 * Stop-timer alerts to raise now: [{ key, kind: 'warn' | 'up', st }]. `fired` holds keys already raised, so each
 * alert comes once per session and limit ('7:30:warn'); adding time makes a new limit, which can warn again.
 */
export function stopAlertsDue(stations, now, fired) {
  const due = []
  for (const st of stations) {
    const state = stopState(st.session, now)
    const kind = state === 'up' ? 'up' : state === 'warning' ? 'warn' : null
    if (!kind) continue
    const key = `${st.session.id}:${st.session.stop_after_min}:${kind}`
    if (!fired.has(key)) due.push({ key, kind, st })
  }
  return due
}

const pad = (n) => String(n).padStart(2, '0')

/** Edit timer: seconds → the HH / MM / SS boxes ('01', '15', '13'). */
export const splitHms = (sec) => ({ h: pad(Math.floor(sec / 3600)), m: pad(Math.floor((sec % 3600) / 60)), s: pad(sec % 60) })

/** Edit timer: the boxes → seconds, or null when a box isn't a whole number in range (HH 0–23, MM and SS 0–59). Empty = 0. */
export function joinHms({ h, m, s }) {
  const parts = [h, m, s].map((v) => (String(v).trim() === '' ? 0 : /^\d+$/.test(String(v).trim()) ? Number(v) : NaN))
  const [hh, mm, ss] = parts
  if (parts.some(Number.isNaN) || hh > 23 || mm > 59 || ss > 59) return null
  return hh * 3600 + mm * 60 + ss
}

/** Time left on the stop timer: '32:10' under an hour, '1:05:00' from an hour. */
export const formatLeft = (sec) => {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  return h ? `${h}:${pad(m)}:${pad(sec % 60)}` : `${m}:${pad(sec % 60)}`
}
export const formatClock = (sec) => `${pad(Math.floor(sec / 3600))}:${pad(Math.floor((sec % 3600) / 60))}:${pad(sec % 60)}`
const rupees = (n) => `₹${Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
/** 1234.5 → '₹1,234.50'; a negative amount → '−₹5.00' (never '₹-0.00'). */
export const formatMoney = (n) => { const v = Number(n || 0); return `${v < 0 ? '−' : ''}${rupees(v)}` }
/** Always signed, for discounts and surcharges: '+₹20.00' / '−₹16.00'. */
export const formatSignedMoney = (n) => `${Number(n) < 0 ? '−' : '+'}${rupees(Number(n || 0))}`
export const formatTime = (iso) => {
  const d = new Date(iso)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

/** "/hr" for 60 minutes, otherwise "/30 min". */
export const intervalLabel = (min) => (min === 60 ? '/hr' : `/${min} min`)

export const rateFor = (rates, players) => rates.find((r) => r.players === players)?.price ?? null

/** Quantity of an accessory in the session (0 when not added). */
export const accessoryQty = (s, id) => s?.accessories.find((a) => a.id === id)?.qty ?? 0

/** The accessories list to send after changing one accessory's quantity. */
export function withAccessoryQty(s, id, qty) {
  const list = s.accessories.map((a) => ({ id: a.id, qty: a.id === id ? qty : a.qty }))
  if (!list.some((a) => a.id === id)) list.push({ id, qty })
  return list.filter((a) => a.qty > 0)
}

// Stations grouped by game type (PS5, PS4, …). Groups come in the order their first station appears,
// and stations keep their order, so the Manage Resources order still decides the layout.
export function groupByType(stations) {
  const groups = new Map()
  for (const st of stations) {
    const key = st.type.id
    if (!groups.has(key)) groups.set(key, { type: st.type, stations: [], active: 0 })
    const g = groups.get(key)
    g.stations.push(st)
    if (st.session) g.active += 1
  }
  return [...groups.values()]
}

/** "Game being played" suggestions: from 2 letters, names containing the text (starting with it first), at most `limit`. */
export function matchGames(names, query, limit = 6) {
  const q = query.trim().toLowerCase()
  if (q.length < 2) return []
  const hits = names.filter((n) => n.toLowerCase().includes(q))
  if (hits.length === 1 && hits[0].toLowerCase() === q) return [] // already typed in full
  const starts = hits.filter((n) => n.toLowerCase().startsWith(q))
  return [...starts, ...hits.filter((n) => !starts.includes(n))].slice(0, limit)
}
