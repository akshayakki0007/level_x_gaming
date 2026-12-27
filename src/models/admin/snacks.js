// Model: Shop Setup → Manage Snacks. Pure helpers for the item form and the list. Prices are numbers from the API and
// strings while typed; purchase price is optional.
import { formatMoney } from './stationSession.js'

export const emptySnackForm = () => ({ name: '', sale: '', purchase: '' })

export const snackForm = (s) => ({ name: s.name, sale: String(s.sale_price), purchase: s.purchase_price == null ? '' : String(s.purchase_price) })

const num = (v) => (String(v).trim() === '' ? NaN : Number(v))

/** Field → message for whatever is missing or wrong; empty when the form can be sent. */
export function validateSnack(f) {
  const e = {}
  if (!f.name.trim()) e.name = 'Enter the item name.'
  else if (f.name.trim().length > 80) e.name = 'Keep the name under 80 characters.'
  if (!(num(f.sale) >= 0)) e.sale = 'Enter the sale price.'
  if (String(f.purchase).trim() !== '' && !(num(f.purchase) >= 0)) e.purchase = 'Enter a price of 0 or more, or leave it empty.'
  return e
}

export const snackPayload = (f) => ({
  name: f.name.trim(), sale_price: Number(f.sale), purchase_price: String(f.purchase).trim() === '' ? null : Number(f.purchase),
})

export function filterSnacks(list, search) {
  const q = search.trim().toLowerCase()
  return q ? list.filter((s) => s.name.toLowerCase().includes(q)) : list
}

/** Profit on one unit, and as a share of the sale price; null without a purchase price. */
export function unitProfit(s) {
  if (s.purchase_price == null) return null
  const amount = Math.round((s.sale_price - s.purchase_price) * 100) / 100
  return { amount, percent: s.sale_price > 0 ? Math.round((amount / s.sale_price) * 1000) / 10 : null }
}

export function profitText(s) {
  const p = unitProfit(s)
  if (!p) return '—'
  const money = p.amount < 0 ? `−${formatMoney(-p.amount)}` : formatMoney(p.amount)
  return p.percent == null ? money : `${money} (${p.percent}%)`
}
