// Model (pure): Customer Details — form checks, search, sorting, labels and the Excel (CSV) export.
import { formatClock, formatMoney } from './stationSession.js'

export const PHONE_RE = /^\d{10}$/
const MONEY_RE = /^\d+(\.\d{1,2})?$/

export const emptyForm = () => ({ name: '', phone: '', credit: '' })
export const toForm = (c) => ({ name: c.name, phone: c.phone, credit: c.credit_limit === null ? '' : String(c.credit_limit) })

/** @returns {object} errors by field; empty when the form can be saved. */
export function validateCustomer(f) {
  const e = {}
  if (!f.name.trim()) e.name = 'Enter the customer’s name.'
  if (!PHONE_RE.test(f.phone.trim())) e.phone = 'Enter a 10-digit mobile number.'
  const credit = f.credit.trim()
  if (credit !== '' && !(MONEY_RE.test(credit) && Number(credit) <= 1000000)) e.credit = 'Enter an amount like 500 or 99.50.'
  return e
}

export const toCustomerPayload = (f) => ({
  name: f.name.trim(), phone: f.phone.trim(), credit_limit: f.credit.trim() === '' ? null : Number(f.credit),
})

/** Keep digits only, at most 10. */
export const cleanPhone = (v) => v.replace(/\D/g, '').slice(0, 10)

export function filterCustomers(list, query) {
  const q = query.trim().toLowerCase()
  if (!q) return list
  return list.filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q))
}

/** Credit limit shown in the list: the customer's own, else the shop default; 0 means no limit. */
export function creditOf(c, defaultCredit) {
  const v = c.credit_limit ?? defaultCredit
  return v > 0 ? v : null
}
export const creditLabel = (c, defaultCredit) => {
  const v = creditOf(c, defaultCredit)
  return v === null ? 'No limit' : formatMoney(v)
}

const SORT_VALUE = {
  name: (c) => c.name.toLowerCase(),
  created_at: (c) => c.created_at,
  visits: (c) => c.visits,
  played_seconds: (c) => c.played_seconds,
  spent: (c) => c.spent,
}
export const SORTABLE = Object.keys(SORT_VALUE)

export function sortCustomers(list, key, dir = 'asc', defaultCredit = 0) {
  const value = key === 'credit' ? (c) => creditOf(c, defaultCredit) ?? Infinity : SORT_VALUE[key]
  if (!value) return list
  const sign = dir === 'desc' ? -1 : 1
  return [...list].sort((a, b) => {
    const x = value(a)
    const y = value(b)
    return (x < y ? -1 : x > y ? 1 : a.id - b.id) * sign
  })
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** "27 Dec 26" in the browser's time zone. */
export function formatShortDate(iso) {
  const d = new Date(iso)
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`
}

export const EXPORT_COLUMNS = [
  ['Customer', (c) => c.name],
  ['Phone', (c) => c.phone],
  ['Registered', (c) => formatShortDate(c.created_at)],
  ['Visits', (c) => c.visits],
  ['Played', (c) => formatClock(c.played_seconds)],
  ['Spent (₹)', (c) => c.spent.toFixed(2)],
  ['Credit', (c, dc) => { const v = creditOf(c, dc); return v === null ? 'No limit' : v.toFixed(2) }],
]

export function exportRows(list, defaultCredit) {
  return [EXPORT_COLUMNS.map(([h]) => h), ...list.map((c) => EXPORT_COLUMNS.map(([, get]) => String(get(c, defaultCredit))))]
}

/** CSV that Excel opens correctly (BOM for ₹, CRLF lines). Phone is written as text so leading digits stay. */
export function toCsv(rows) {
  const cell = (v, i, r) => {
    const s = r > 0 && i === 1 ? `="${v}"` : v
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return '\uFEFF' + rows.map((row, r) => row.map((v, i) => cell(v, i, r)).join(',')).join('\r\n')
}
