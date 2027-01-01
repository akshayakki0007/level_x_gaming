// Model (pure): Reports → Daily Revenue — invoice labels, search, sort, the edit form check, and Excel / PDF export.
import { escapeHtml as esc, paymentLabel } from './billing.js'
import { PHONE_RE } from './customers.js'
import { formatClock, formatSignedMoney } from './stationSession.js'

export const paymentGroup = (mode) => (mode === 'cash' ? 'Cash' : 'Online')

/** Discount or extra charge together with any credits redeemed, in ₹ (negative = off the bill). */
export const discountTotal = (inv) => Math.round((inv.adjustment - (inv.credit_discount ?? 0)) * 100) / 100
export const discountText = (inv) => (discountTotal(inv) ? formatSignedMoney(discountTotal(inv)) : '—')

export const customerLabel = (inv) => inv.customer_name || inv.customer_phone || 'Walk-in'

/** The games played on an invoice's stations; invoices from before games were recorded have none. */
export const gamesLabel = (inv) => (inv.games?.length ? inv.games.join(', ') : '—')

export function filterInvoices(list, q) {
  const s = q.trim().toLowerCase()
  if (!s) return list
  return list.filter((i) => [i.number, i.customer_name, i.customer_phone, ...(i.stations ?? []), ...(i.games ?? [])].some((v) => v && v.toLowerCase().includes(s)))
}

/** Newest first ('desc') or oldest first ('asc'), by the time paid. */
export const sortInvoices = (list, dir) => [...list].sort((x, y) => (dir === 'asc' ? 1 : -1) * (x.paid_at < y.paid_at ? -1 : x.paid_at > y.paid_at ? 1 : x.id - y.id))

export function validateInvoiceEdit(f) {
  const e = {}
  if (f.name.trim().length > 100) e.name = 'Keep the name under 100 characters.'
  if (f.phone.trim() && !PHONE_RE.test(f.phone.trim())) e.phone = 'Enter a 10-digit mobile number.'
  if (!f.mode) e.mode = 'Choose a payment mode.'
  return e
}

export const exportRows = (list) => [
  ['Invoice', 'Date', 'Time', 'Customer', 'Phone', 'Stations', 'Game', 'Played', 'Amount', 'Discount', 'Total', 'Payment'],
  ...list.map((i) => [
    i.number, i.date, i.time, customerLabel(i), i.customer_phone ?? '', (i.stations ?? []).join(', '), (i.games ?? []).join(', '), formatClock(i.played_seconds),
    i.subtotal.toFixed(2), discountTotal(i).toFixed(2), i.total.toFixed(2), paymentLabel(i.payment_mode),
  ]),
]

/** A print-ready table page; the browser's print dialog saves it as PDF. */
export function tableHtml(title, subtitle, [head, ...body]) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
  body{font:12px system-ui,sans-serif;margin:24px;color:#111}h1{font-size:18px;margin:0 0 4px}p{margin:0 0 16px;color:#555}
  table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #ddd}th{background:#f3f4f6}
  </style></head><body><h1>${esc(title)}</h1><p>${esc(subtitle)}</p>
  <table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
  <tbody>${body.map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`
}

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  .map((label, i) => ({ value: String(i + 1).padStart(2, '0'), label }))

/** Years for the Monthly Revenue picker: the last five up to this one, plus the picked year if it falls outside. */
export function yearChoices(current, picked) {
  const years = Array.from({ length: 5 }, (_, i) => current - 4 + i)
  if (picked && !years.includes(picked)) years.push(picked)
  return years.sort((a, b) => b - a)
}
