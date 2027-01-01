// Model: Reports → System Usage. Date spans for Date / Month / Range, and the formatting of figures and CSV.
// Dates are 'YYYY-MM-DD' strings; times come from the API already in shop time ('2026-12-26T17:40:00+05:30').
import { formatClock } from './stationSession.js'

const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
const parse = (s) => new Date(`${s}T00:00:00Z`)

export const todayIso = (now = new Date()) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

/** The span to ask for. Range uses the two picked dates (either order); an unfinished range falls back to the day. */
export function periodFor(mode, day, range = {}) {
  if (mode === 'month') {
    const d = parse(day)
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0))
    return { from: `${day.slice(0, 7)}-01`, to: iso(last) }
  }
  if (mode === 'range' && range.from && range.to) {
    return range.from <= range.to ? { from: range.from, to: range.to } : { from: range.to, to: range.from }
  }
  return { from: day, to: day }
}

/** ‹ › : a day in Date mode, a month (to its 1st) in Month mode. */
export function shiftDay(mode, day, step) {
  const d = parse(day)
  if (mode === 'month') return iso(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + step, 1)))
  d.setUTCDate(d.getUTCDate() + step)
  return iso(d)
}

const dmy = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`
export const periodLabel = ({ from, to }) => (from === to ? dmy(from) : `${dmy(from)} – ${dmy(to)}`)

export const fmtHours = (sec) => `${+(sec / 3600).toFixed(2)} hrs`

export function fmtAvg(sec) {
  if (!sec) return '—'
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  return h ? `${h}h ${m}m ${s}s` : `${m}m ${s}s`
}

export { formatClock as fmtClock } from './stationSession.js'

/** '2026-12-26T23:08:00+05:30' → '11:08 pm', read as written (shop time), whatever the browser's time zone. */
export function fmtTime(at) {
  if (!at) return '—'
  const h = +at.slice(11, 13)
  return `${pad(h % 12 || 12)}:${at.slice(14, 16)} ${h < 12 ? 'am' : 'pm'}`
}

export const fmtPeak = (peak) => (peak ? `${pad(peak.hour)}:00 – ${pad((peak.hour + 1) % 24)}:00` : '—')

export const statusLabel = (s) => ({ done: 'Completed', running: 'Running', paused: 'Paused' })[s] ?? s

// Our own "keep these digits as text" cell, e.g. ="9876543210" for phone numbers. Nothing else may start a formula.
const TEXT_DIGITS = /^="\d+"$/
// A negative amount such as -50 or -₹1,250.00 is data, not a formula.
const NEGATIVE_AMOUNT = /^-[₹\d.,\s]+$/

/**
 * Stop a typed value being run as a spreadsheet formula when the CSV is opened (CSV / formula injection):
 * a cell starting with = + - @ or a tab / carriage return gets a leading apostrophe, so Excel shows it as text.
 */
export function safeCell(v) {
  if (TEXT_DIGITS.test(v) || NEGATIVE_AMOUNT.test(v)) return v
  return /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
}

/** Rows of cells → CSV text with a BOM, so Excel reads ₹ and – correctly. */
export function toCsvText(lines) {
  const cell = (raw) => {
    const v = safeCell(raw)
    return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
  }
  return '\uFEFF' + lines.map((l) => l.map((v) => cell(String(v))).join(',')).join('\r\n')
}

export const usageCsv = (rows) => toCsvText([
  ['Date', 'Station', 'Game Type', 'Start Time', 'End Time', 'Duration', 'Status'],
  ...rows.map((r) => [dmy(r.started_at.slice(0, 10)), r.station ?? '', r.game_type ?? '', fmtTime(r.started_at), fmtTime(r.ended_at), formatClock(r.played_seconds), statusLabel(r.status)]),
])
