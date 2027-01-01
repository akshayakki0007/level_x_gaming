// View (browser): the invoice drawn on a canvas in the same design as the invoice popup (InvoicePaper),
// for the PDF sent on WhatsApp. Laid out twice: once to measure the height, once to draw.
import { formatClock, formatMoney, formatSignedMoney } from '../../models/admin/stationSession.js'
import { creditLines, reductionLines, timeRange } from '../../models/admin/billing.js'

const W = 560 // CSS pixels, drawn at 2×
export const SCALE = 2
const OUT = 20 // dark margin around the card, like the popup's body
const PAD = 24 // inside the card
const HEAD = '"Chakra Petch", system-ui, sans-serif'
const BODY = '"Exo 2", system-ui, sans-serif'
const C = {
  page: '#0d1428', card: '#162040', text: '#ffffff', muted: '#aab3c9', dim: '#7d87a3', gold: '#fbbf24',
  line: 'rgba(255, 255, 255, 0.1)', line2: 'rgba(255, 255, 255, 0.15)', primary: '#2563eb',
  tag: '#a5b4fc', tagBg: 'rgba(99, 102, 241, 0.15)', green: '#4ade80',
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function wrap(ctx, text, width) {
  const out = []
  let line = ''
  for (const word of String(text).split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > width) { out.push(line); line = word } else line = next
  }
  if (line) out.push(line)
  return out
}

/** Lays the invoice out; draws only when `draw` is true. Returns the total height. */
function paint(ctx, inv, draw) {
  const L = OUT + PAD
  const R = W - OUT - PAD
  const font = (size, weight, family = BODY) => { ctx.font = `${weight} ${size}px ${family}` }
  const text = (s, x, y, size, { weight = 400, color = C.text, align = 'left', family = BODY, spacing = 0 } = {}) => {
    font(size, weight, family)
    if (!draw) return ctx.measureText(s).width
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.letterSpacing = `${spacing}px`
    ctx.fillText(s, x, y)
    ctx.letterSpacing = '0px'
    return ctx.measureText(s).width
  }
  const cut = (y) => {
    if (!draw) return
    ctx.save()
    ctx.strokeStyle = C.line2
    ctx.setLineDash([4, 4])
    ctx.beginPath(); ctx.moveTo(OUT, y); ctx.lineTo(W - OUT, y); ctx.stroke()
    ctx.restore()
  }
  const row = (y, label, value, valueColor = C.text) => {
    font(13, 600)
    const vw = ctx.measureText(value).width
    font(13, 400)
    const lines = wrap(ctx, label, R - L - vw - 12)
    lines.forEach((l, i) => text(l, L, y + i * 18, 13))
    text(value, R, y, 13, { weight: 600, align: 'right', color: valueColor })
    return y + lines.length * 18
  }

  let y = OUT + 20
  // Header: logo, shop name, "Bill of supply".
  if (draw) {
    roundRect(ctx, L, y, 40, 40, 10); ctx.fillStyle = C.primary; ctx.fill()
  }
  text(inv.shop_name?.[0] ?? 'L', L + 20, y + 27, 18, { weight: 700, family: HEAD, align: 'center' })
  text((inv.shop_name ?? '').toUpperCase(), L + 52, y + 27, 18, { weight: 700, family: HEAD })
  font(10, 700)
  const tag = 'BILL OF SUPPLY'
  ctx.letterSpacing = '1.4px'
  const tw = ctx.measureText(tag).width + 20
  ctx.letterSpacing = '0px'
  if (draw) { roundRect(ctx, R - tw, y + 8, tw, 24, 12); ctx.fillStyle = C.tagBg; ctx.fill() }
  text(tag, R - tw / 2, y + 24, 10, { weight: 700, color: C.tag, align: 'center', spacing: 1.4 })
  y += 40 + 26

  // Number, customer, date and time.
  text(inv.number, L, y, 13, { weight: 700 })
  text(inv.date, R, y, 13, { color: C.muted, align: 'right' })
  y += 22
  if (inv.customer_name || inv.customer_phone) {
    const w1 = text('Billed to: ', L, y, 13, { color: C.muted })
    const w2 = text(inv.customer_name ?? '', L + w1, y, 13, { weight: 700 })
    if (inv.customer_phone) text(`${inv.customer_name ? ' ' : ''}(${inv.customer_phone})`, L + w1 + w2, y, 13, { color: C.muted })
  }
  text(`Time: ${inv.time}`, R, y, 13, { color: C.muted, align: 'right' })
  y += 22
  cut(y)
  y += 26

  // Column heads.
  text('DESCRIPTION', L, y, 11, { color: C.dim, spacing: 1.1 })
  text('AMOUNT', R, y, 11, { color: C.dim, align: 'right', spacing: 1.1 })
  y += 9
  if (draw) { ctx.fillStyle = C.line; ctx.fillRect(L, y, R - L, 1) }
  y += 26

  // Stations.
  for (const it of inv.items) {
    text(it.station, L, y, 13, { weight: 700 })
    y += 20
    const sub = [it.type_name, it.game, timeRange(it.started_at, it.ended_at).replace(' - ', ' – '), `${formatClock(it.played_seconds)} played`].filter(Boolean).join(' · ')
    font(11, 400)
    for (const l of wrap(ctx, sub, R - L)) { text(l, L, y, 11, { color: C.muted }); y += 16 }
    y += 4
    for (const l of it.lines) y = row(y, l.label, formatMoney(l.amount)) + 4
    y += 10
  }

  // Discount or extra charge, and credits redeemed.
  const reductions = reductionLines(inv)
  if (reductions.length) {
    cut(y - 6)
    y += 20
    y = row(y, 'Subtotal', formatMoney(inv.subtotal)) + 6
    for (const l of reductions) y = row(y, l.label, formatSignedMoney(l.amount)) + 6
  }

  // Total and the paid stamp.
  cut(y - 6)
  y += 34
  text('TOTAL:', L, y, 14, { weight: 700, color: C.muted, spacing: 1.4 })
  text(formatMoney(inv.total), R, y + 4, 28, { weight: 700, family: HEAD, align: 'right' })
  if (inv.paid && draw) {
    ctx.save()
    ctx.translate(W / 2, y - 5)
    ctx.rotate(-8 * Math.PI / 180)
    ctx.globalAlpha = 0.85
    font(13, 800, HEAD)
    ctx.letterSpacing = '2.6px'
    const sw = ctx.measureText('PAID').width + 28
    roundRect(ctx, -sw / 2, -14, sw, 28, 6)
    ctx.strokeStyle = C.green; ctx.lineWidth = 2; ctx.stroke()
    ctx.fillStyle = C.green; ctx.textAlign = 'center'
    ctx.fillText('PAID', 1.3, 5)
    ctx.restore()
  }
  y += 26

  // Loyalty credits.
  const credits = creditLines(inv)
  if (credits.length) {
    cut(y)
    y += 26
    for (const l of credits) y = row(y, l.label, l.value) + 6
    y += 6
  }
  const cardBottom = y
  return { height: cardBottom + OUT, cardBottom }
}

/** The invoice as a JPEG blob plus its size in pixels and CSS pixels. */
export async function invoiceJpeg(inv) {
  await Promise.all([`700 18px ${HEAD}`, `400 13px ${BODY}`, `700 13px ${BODY}`].map((f) => document.fonts?.load(f).catch(() => {})))
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const { height, cardBottom } = paint(ctx, inv, false)
  const h = Math.ceil(height)
  canvas.width = W * SCALE
  canvas.height = h * SCALE
  ctx.scale(SCALE, SCALE)
  ctx.fillStyle = C.page
  ctx.fillRect(0, 0, W, h)
  roundRect(ctx, OUT, OUT, W - OUT * 2, cardBottom - OUT, 16)
  ctx.fillStyle = C.card
  ctx.fill()
  paint(ctx, inv, true)
  const blob = await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not draw the invoice.'))), 'image/jpeg', 0.92))
  return { blob, pixelW: canvas.width, pixelH: canvas.height, cssW: W, cssH: h }
}
