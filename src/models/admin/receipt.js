// Model (pure): the receipt sent on WhatsApp — what the designed image shows, and the short message that goes with it.
import { ADDRESS, INSTAGRAM_HANDLE, PHONE } from '../site.js'
import { formatClock, formatMoney, formatSignedMoney } from './stationSession.js'
import { adjustmentLabel, billedTo, paymentLabel, timeRange } from './billing.js'

/** Everything the receipt image prints, as text, in order. */
export function receiptModel(inv) {
  const meta = [['Invoice', inv.number], ['Date', `${inv.date} · ${inv.time}`]]
  if (billedTo(inv)) meta.push(['Billed to', billedTo(inv)])
  return {
    shop: inv.shop_name,
    contact: [ADDRESS, `Instagram ${INSTAGRAM_HANDLE} · ${PHONE}`],
    meta,
    items: inv.items.map((it) => ({
      title: it.station,
      sub: [it.type_name, it.game, timeRange(it.started_at, it.ended_at).replace(' - ', ' – '), `${formatClock(it.played_seconds)} played`]
        .filter(Boolean).join(' · '),
      lines: it.lines.map((l) => [l.label, formatMoney(l.amount)]),
    })),
    totals: inv.adjustment ? [['Subtotal', formatMoney(inv.subtotal)], [adjustmentLabel(inv), formatSignedMoney(inv.adjustment)]] : [],
    total: formatMoney(inv.total),
    stamp: inv.paid ? `PAID · ${paymentLabel(inv.payment_mode).toUpperCase()}` : 'DRAFT',
    footer: `Thank you for playing! Follow us ${INSTAGRAM_HANDLE}`,
  }
}

/** The text typed into the WhatsApp chat; staff paste the receipt image (Ctrl+V) with it. */
export function receiptMessage(inv) {
  const paid = inv.paid ? ` (paid by ${paymentLabel(inv.payment_mode)})` : ''
  return [
    `*${inv.shop_name}*`,
    `Hi${inv.customer_name ? ` ${inv.customer_name}` : ''}, thanks for playing with us!`,
    `Invoice ${inv.number} · Total *${formatMoney(inv.total)}*${paid}`,
    '',
    `📍 ${ADDRESS}`,
    `📸 Instagram: ${INSTAGRAM_HANDLE}`,
  ].join('\n')
}
