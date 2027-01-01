// Model (pure): Billing panel — selection totals, discount / adjustment, and invoice text for print and WhatsApp.
// The adjustment rule matches SessionPricing::adjustment() in the API.
import { formatClock, formatMoney, formatSignedMoney, formatTime } from './stationSession.js'

export const PAYMENT_MODES = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'card', label: 'Card' },
]
export const paymentLabel = (v) => PAYMENT_MODES.find((m) => m.value === v)?.label ?? v

const round2 = (n) => Math.round(n * 100) / 100
const FLAT_RE = /^[-+]?\d+(\.\d{1,2})?$/
const PCT_RE = /^\d+(\.\d{1,2})?$/

export const emptyAdjustment = () => ({ open: false, percent: false, value: '0', accessories: true })

/**
 * The number in the box, or null while it isn't a valid one.
 * Percent: a discount of 0–100 (no sign). Flat: ₹, negative = discount, positive = increase.
 */
export function adjustmentValue(adj) {
  const v = adj.value.trim()
  if (v === '' || (!adj.percent && (v === '-' || v === '+'))) return 0
  if (!(adj.percent ? PCT_RE : FLAT_RE).test(v)) return null
  const n = Number(v)
  if (adj.percent ? n > 100 : Math.abs(n) > 1000000) return null
  return n
}
export const adjustmentError = (adj) => (adjustmentValue(adj) === null
  ? (adj.percent ? 'Enter a discount percentage between 0 and 100.' : 'Enter an amount like -50 or 20.')
  : '')

/** Change to the bill in ₹ (negative = discount) on gaming, plus accessories when ticked; never below zero. */
export function adjustmentAmount(gaming, accessories, adj) {
  const value = adjustmentValue(adj) ?? 0
  const base = gaming + (adj.accessories ? accessories : 0)
  const amount = adj.percent ? -base * value / 100 : value
  return round2(Math.max(-base, amount)) || 0
}

/** "5% off = ₹-4.50 discount applied" — the line under the box. */
export function adjustmentSummary(adj, amount) {
  if (!amount) return ''
  if (adj.percent) return `${adjustmentValue(adj)}% off = ${formatMoney(amount)} discount applied`
  return amount < 0 ? `${formatMoney(amount)} discount applied` : `${formatSignedMoney(amount)} price increase applied`
}

/**
 * Loyalty credits used on a bill of `due` ₹, and the ₹ they take off: at most rules.redeem_at credits, and never more
 * than the bill needs. Matches VisitCredits::redemption() in the API.
 */
export function creditRedemption(due, rules) {
  const credits = Math.min(rules.redeem_at, Math.ceil(Number((due / rules.rupees).toFixed(4))))
  return { credits, creditDiscount: round2(Math.min(due, credits * rules.rupees)) }
}

/** `redeem`: the credit rules when credits are being redeemed on this bill, else null. */
export function billTotals(sessions, adj, redeem = null) {
  const gaming = round2(sessions.reduce((s, x) => s + x.play_amount, 0))
  const accessories = round2(sessions.reduce((s, x) => s + x.accessories_amount, 0))
  const adjustment = adjustmentAmount(gaming, accessories, adj)
  const due = round2(Math.max(0, gaming + accessories + adjustment))
  const { credits, creditDiscount } = redeem ? creditRedemption(due, redeem) : { credits: 0, creditDiscount: 0 }
  return { gaming, accessories, subtotal: round2(gaming + accessories), adjustment, credits, creditDiscount, total: round2(due - creditDiscount) }
}

export const toAdjustmentPayload = (adj) => ({ type: adj.percent ? 'percent' : 'flat', value: adjustmentValue(adj) ?? 0, accessories: adj.accessories })

/** "Play, 1P, 1 × 60 min" and "Accessories, 2x Controller" lines on a billing item. */
export function itemSummary(s) {
  const lines = [{ label: `Play, ${s.players}P, ${s.intervals} × ${s.interval_min} min`, amount: s.play_amount }]
  if (s.accessories.length) {
    lines.push({ label: `Accessories, ${s.accessories.map((a) => `${a.qty}x ${a.name}`).join(', ')}`, amount: s.accessories_amount })
  }
  return lines
}

export const timeRange = (startIso, endIso) => `${formatTime(startIso).slice(0, 5)} - ${endIso ? formatTime(endIso).slice(0, 5) : '…'}`

export function adjustmentLabel(inv) {
  if (inv.adjustment_type === 'percent') return `Discount (${inv.adjustment_value}%)`
  return inv.adjustment < 0 ? 'Discount' : 'Adjustment'
}

/** The discount and redeemed-credits lines under the stations: [{ label, amount }], empty when there are none. */
export const reductionLines = (inv) => [
  ...(inv.adjustment ? [{ label: adjustmentLabel(inv), amount: inv.adjustment }] : []),
  ...(inv.credit_discount ? [{ label: `Credits redeemed (${inv.credits_redeemed})`, amount: -inv.credit_discount }] : []),
]

/** Loyalty credits under the total: [{ label, value }]; empty for walk-ins and invoices from before credits. */
export const creditLines = (inv) => (inv.credits_earned || inv.credits_redeemed || inv.credits_balance
  ? [
    ...(inv.credits_earned ? [{ label: 'Credits earned', value: `+${inv.credits_earned}` }] : []),
    { label: 'Credit balance', value: String(inv.credits_balance ?? 0) },
  ]
  : [])

export const billedTo = (inv) => [inv.customer_name, inv.customer_phone && `(${inv.customer_phone})`].filter(Boolean).join(' ')

/** Plain text for WhatsApp. */
export function invoiceText(inv) {
  const out = [`*${inv.shop_name}*`, `Invoice ${inv.number}`, `${inv.date} ${inv.time}`]
  if (billedTo(inv)) out.push(`Billed to: ${billedTo(inv)}`)
  out.push('')
  for (const it of inv.items) {
    out.push(`*${it.station}* (${it.game ? `${it.game} · ` : ''}${formatClock(it.played_seconds)} played)`)
    for (const l of it.lines) out.push(`  ${l.label}: ${formatMoney(l.amount)}`)
  }
  const reductions = reductionLines(inv)
  if (reductions.length) out.push('', ...reductions.map((l) => `${l.label}: ${formatSignedMoney(l.amount)}`))
  out.push('', `*Total: ${formatMoney(inv.total)}*`)
  if (inv.paid) out.push(`Paid by ${paymentLabel(inv.payment_mode)}. Thank you!`)
  const credits = creditLines(inv)
  if (credits.length) out.push('', ...credits.map((l) => `${l.label}: ${l.value}`))
  return out.join('\n')
}

export const whatsappUrl = (phone, text) => `https://wa.me/${phone ? `91${phone}` : ''}?text=${encodeURIComponent(text)}`

export const escapeHtml = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch])

/** A printable page (receipt width) for the browser's print dialog. */
export function invoiceHtml(inv) {
  const items = inv.items.map((it) => `
    <div class="it"><b>${escapeHtml(it.station)}</b>
      <small>${escapeHtml(it.type_name ?? '')} · ${it.game ? `${escapeHtml(it.game)} · ` : ''}${escapeHtml(timeRange(it.started_at, it.ended_at))} · ${formatClock(it.played_seconds)} played</small>
      ${it.lines.map((l) => `<div class="row"><span>${escapeHtml(l.label)}</span><span>${formatMoney(l.amount)}</span></div>`).join('')}
    </div>`).join('')
  const adj = reductionLines(inv)
    .map((l) => `<div class="row"><span>${escapeHtml(l.label)}</span><span>${formatSignedMoney(l.amount)}</span></div>`).join('')
  const credits = creditLines(inv)
    .map((l) => `<div class="row"><span>${escapeHtml(l.label)}</span><span>${escapeHtml(l.value)}</span></div>`).join('')
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(inv.number)}</title><style>
  body{font:13px/1.45 system-ui,sans-serif;color:#111;margin:0;padding:20px}main{max-width:380px;margin:auto}
  h1{font-size:18px;margin:0}.tag{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#555}
  .meta{display:flex;justify-content:space-between;margin:10px 0;font-size:12px}hr{border:0;border-top:1px dashed #999;margin:12px 0}
  .it{margin-bottom:10px}.it small{display:block;color:#666;font-size:11px}.row{display:flex;justify-content:space-between;gap:12px}
  .total{font-size:18px;font-weight:700}.paid{margin-top:8px;font-size:12px;color:#444}
  </style></head><body><main>
  <h1>${escapeHtml(inv.shop_name)}</h1><div class="tag">Bill of supply</div>
  <div class="meta"><div><b>${escapeHtml(inv.number)}</b>${billedTo(inv) ? `<br>Billed to: ${escapeHtml(billedTo(inv))}` : ''}</div><div style="text-align:right">${escapeHtml(inv.date)}<br>Time: ${escapeHtml(inv.time)}</div></div>
  <hr>${items}${adj ? `<hr>${adj}` : ''}<hr>
  <div class="row total"><span>TOTAL</span><span>${formatMoney(inv.total)}</span></div>
  ${inv.paid ? `<div class="paid">Paid by ${escapeHtml(paymentLabel(inv.payment_mode))}</div>` : ''}
  ${credits ? `<hr>${credits}` : ''}
  </main></body></html>`
}
