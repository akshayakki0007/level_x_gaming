// Model (pure): Win Back — the WhatsApp message, offer dates and labels, and the settings form checks.
import { formatShortDate } from './customers.js'

/** "Away for" choices on the page, in days. */
export const DAY_CHOICES = [7, 14, 30, 60, 90]

/** Placeholders the message can use, for the settings form. */
export const PLACEHOLDERS = [
  ['{name}', 'customer’s first name'],
  ['{days}', 'days since their last visit'],
  ['{bonus}', 'bonus credits'],
  ['{expiry}', 'last day of the offer'],
  ['{shop}', 'shop name'],
]

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "9 Jan": the offer's last day, `validDays` after today. */
export function expiryLabel(validDays, now = new Date()) {
  const d = new Date(now)
  d.setDate(d.getDate() + validDays)
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`
}

export const firstName = (name) => name.trim().split(/\s+/)[0] || name

/** The message with its {placeholders} filled in; unknown ones are left as typed. */
export function fillMessage(template, { name, days, bonus, expiry, shop }) {
  const values = { name: firstName(name), days: String(days), bonus: String(bonus), expiry, shop: shop || 'our cafe' }
  return template.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all))
}

/** The message for one customer with today's settings. */
export const messageFor = (customer, settings, shop, now = new Date()) => fillMessage(settings.message, {
  name: customer.name, days: customer.days_away, bonus: settings.bonus, expiry: expiryLabel(settings.valid_days, now), shop,
})

/** What the Offer column says: { tone: 'none'|'sent'|'returned'|'expired', text }. */
export function offerLabel(offer) {
  if (!offer) return { tone: 'none', text: 'Not messaged' }
  if (offer.status === 'returned') return { tone: 'returned', text: `Came back ${formatShortDate(offer.returned_at)}` }
  if (offer.status === 'expired') return { tone: 'expired', text: `Sent ${formatShortDate(offer.sent_at)} · expired` }
  return { tone: 'sent', text: `Sent ${formatShortDate(offer.sent_at)} · until ${formatShortDate(offer.expires_at)}` }
}

export const daysLabel = (n) => (n === 1 ? '1 day' : `${n} days`)

export const toSettingsForm = (s) => ({ after_days: String(s.after_days), bonus: String(s.bonus), valid_days: String(s.valid_days), message: s.message })

const whole = (v, min, max) => /^\d+$/.test(v.trim()) && Number(v) >= min && Number(v) <= max

/** @returns {object} errors by field; empty when the settings can be saved. Same limits as the API. */
export function validateSettings(f) {
  const e = {}
  if (!whole(f.after_days, 1, 365)) e.after_days = 'Enter days away between 1 and 365.'
  if (!whole(f.bonus, 1, 1000)) e.bonus = 'Enter bonus credits between 1 and 1000.'
  if (!whole(f.valid_days, 1, 60)) e.valid_days = 'Enter how long the offer lasts: 1 to 60 days.'
  if (!f.message.trim()) e.message = 'Write the WhatsApp message.'
  else if (f.message.trim().length > 700) e.message = 'Keep the message under 700 characters.'
  return e
}

export const toSettingsPayload = (f) => ({
  after_days: Number(f.after_days), bonus: Number(f.bonus), valid_days: Number(f.valid_days), message: f.message.trim(),
})
