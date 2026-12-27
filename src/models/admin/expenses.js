// Model: Reports → Expenses. Pure helpers for the month view, the Add / Edit Income and Expense forms and the entry lists.
// Months are 'YYYY-MM', dates 'YYYY-MM-DD'; amounts are numbers from the API and strings while typed in a form.
import { MONTHS } from './revenueReport.js'

export const KIND = {
  income: { label: 'Income', entries: 'Income Entries', placeholder: 'e.g. Weekend FIFA Tournament', newCategory: 'e.g. PS5 Party Booking' },
  expense: { label: 'Expense', entries: 'Expense Entries', placeholder: 'e.g. June Shop Rent', newCategory: 'e.g. Water Cans' },
}

export const PAYMENT_TYPES = [{ value: 'cash', label: 'Cash' }, { value: 'online', label: 'Online' }, { value: 'split', label: 'Split' }]

const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** '2026-12' → 'December 2026' */
export const monthLabel = (month) => `${FULL[+month.slice(5, 7) - 1]} ${month.slice(0, 4)}`

/** '2026-12-05' → '05 Dec 2026' */
export const dateText = (d) => `${d.slice(8, 10)} ${MONTHS[+d.slice(5, 7) - 1].label} ${d.slice(0, 4)}`

export const paymentText = (e) => PAYMENT_TYPES.find((p) => p.value === e.payment_type)?.label ?? e.payment_type

export const marginText = (m) => (m == null ? '—' : `${m.toFixed(1)}%`)

/** A blank form: the first category, and today's date when today is in the month on screen (else that month's 1st). */
export function emptyForm(categories, today, month) {
  return {
    title: '', categoryId: categories[0]?.id ?? '', amount: '', date: today.startsWith(month) ? today : `${month}-01`,
    payment: 'cash', cash: '', online: '', notes: '',
  }
}

export const formFromEntry = (e) => ({
  title: e.title, categoryId: e.category_id, amount: String(e.amount), date: e.entry_date, payment: e.payment_type,
  cash: e.payment_type === 'split' ? String(e.cash_amount) : '', online: e.payment_type === 'split' ? String(e.online_amount) : '',
  notes: e.notes ?? '',
})

const num = (v) => (String(v).trim() === '' ? NaN : Number(v))

/** Field → message for whatever is missing or wrong; empty when the form can be sent. */
export function validateEntry(f) {
  const e = {}
  if (!f.title.trim()) e.title = 'Enter a title.'
  else if (f.title.trim().length > 120) e.title = 'Keep the title under 120 characters.'
  if (!f.categoryId) e.category = 'Choose a category.'
  const amount = num(f.amount)
  if (!(amount > 0)) e.amount = 'Enter an amount above zero.'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) e.date = 'Pick a date.'
  if (f.payment === 'split') {
    const cash = num(f.cash)
    const online = num(f.online)
    if (!(cash >= 0)) e.cash = 'Enter the cash part.'
    if (!(online >= 0)) e.online = 'Enter the online part.'
    else if (cash >= 0 && amount > 0 && Math.abs(cash + online - amount) > 0.001) e.online = 'Cash and online must add up to the amount.'
  }
  if (f.notes.length > 500) e.notes = 'Keep notes under 500 characters.'
  return e
}

export const entryPayload = (kind, f) => ({
  kind, title: f.title.trim(), category_id: Number(f.categoryId), amount: Number(f.amount), entry_date: f.date,
  payment_type: f.payment, cash_amount: f.payment === 'split' ? Number(f.cash) : null,
  online_amount: f.payment === 'split' ? Number(f.online) : null, notes: f.notes.trim() || null,
})

/** The categories used by these entries, in order of first use, with how many entries each has. */
export function categoryChips(entries) {
  const chips = new Map()
  for (const e of entries) {
    const c = chips.get(e.category_id) ?? { id: e.category_id, name: e.category, count: 0 }
    c.count++
    chips.set(e.category_id, c)
  }
  return [...chips.values()]
}

/** One tab's entries, narrowed to a category (null = all) and a search over title, category and notes. */
export function filterEntries(entries, kind, categoryId, search) {
  const q = search.trim().toLowerCase()
  return entries.filter((e) => e.kind === kind && (categoryId == null || e.category_id === categoryId)
    && (!q || [e.title, e.category, e.notes].some((v) => v?.toLowerCase().includes(q))))
}
