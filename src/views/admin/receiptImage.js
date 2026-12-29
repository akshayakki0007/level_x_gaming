// View (browser): draws the WhatsApp receipt (models/admin/receipt.js) as a PNG on a canvas.
// Laid out twice: once to measure the height, once to draw.
import { receiptModel } from '../../models/admin/receipt.js'

const W = 600 // CSS pixels; drawn at 2× so it stays sharp on phones
const SCALE = 2
const PAD = 32
const FONT = '"Segoe UI", system-ui, -apple-system, Roboto, sans-serif'
const C = {
  ink: '#0f172a', muted: '#64748b', line: '#e2e8f0', paper: '#ffffff',
  head1: '#070a14', head2: '#1e3a8a', blue: '#2563eb', gold: '#fbbf24', green: '#16a34a', soft: '#eff6ff',
}

let logo = null
function loadLogo() {
  logo ??= new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null) // the receipt still draws without it
    img.src = `${import.meta.env?.BASE_URL ?? '/'}brand/logo-square-512.png`
  })
  return logo
}

const font = (size, weight = 400) => `${weight} ${size}px ${FONT}`

/** Splits text into lines that fit `width`. */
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

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** Lays the receipt out from the top; draws only when `draw` is true. Returns the height used. */
function paint(ctx, m, img, draw) {
  const right = W - PAD
  const text = (s, x, y, { size = 15, weight = 400, color = C.ink, align = 'left' } = {}) => {
    ctx.font = font(size, weight)
    if (!draw) return
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.fillText(s, x, y)
  }
  const dashed = (y) => {
    if (!draw) return
    ctx.save()
    ctx.strokeStyle = C.line
    ctx.setLineDash([6, 5])
    ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(right, y); ctx.stroke()
    ctx.restore()
  }
  /** A label on the left (wrapped) and an amount on the right. */
  const row = (y, label, value, style = {}) => {
    ctx.font = font(style.vsize ?? style.size ?? 15, style.vweight ?? 600)
    const vw = ctx.measureText(value).width
    ctx.font = font(style.size ?? 15, style.weight ?? 400)
    const lines = wrap(ctx, label, right - PAD - vw - 16)
    lines.forEach((l, i) => text(l, PAD, y + i * 21, { ...style, color: style.color ?? C.ink }))
    text(value, right, y, { size: style.vsize ?? style.size ?? 15, weight: style.vweight ?? 600, align: 'right', color: style.vcolor ?? C.ink })
    return y + lines.length * 21
  }

  // Header band: logo, shop name, address and Instagram.
  const headH = 132
  if (draw) {
    const g = ctx.createLinearGradient(0, 0, W, headH)
    g.addColorStop(0, C.head1); g.addColorStop(1, C.head2)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, headH)
    const strip = ctx.createLinearGradient(0, 0, W, 0)
    strip.addColorStop(0, C.blue); strip.addColorStop(1, C.gold)
    ctx.fillStyle = strip
    ctx.fillRect(0, headH, W, 5)
    if (img) {
      ctx.save()
      roundRect(ctx, PAD, 30, 72, 72, 16); ctx.clip()
      ctx.drawImage(img, PAD, 30, 72, 72)
      ctx.restore()
    }
  }
  const tx = img ? PAD + 90 : PAD
  text(m.shop, tx, 58, { size: 24, weight: 800, color: '#ffffff' })
  m.contact.forEach((c, i) => text(c, tx, 84 + i * 20, { size: 13, color: '#cbd5e1' }))

  // Invoice details and the stamp.
  let y = headH + 5 + 40
  const stampPaid = m.stamp.startsWith('PAID')
  ctx.font = font(13, 800)
  const sw = ctx.measureText(m.stamp).width + 24
  if (draw) {
    ctx.save()
    roundRect(ctx, right - sw, y - 22, sw, 30, 15)
    ctx.fillStyle = stampPaid ? 'rgba(22, 163, 74, .12)' : 'rgba(100, 116, 139, .12)'
    ctx.fill()
    ctx.strokeStyle = stampPaid ? C.green : C.muted
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.restore()
  }
  text(m.stamp, right - sw / 2, y - 2, { size: 13, weight: 800, color: stampPaid ? C.green : C.muted, align: 'center' })
  for (const [label, value] of m.meta) {
    text(label.toUpperCase(), PAD, y - 12, { size: 11, weight: 700, color: C.muted })
    text(value, PAD, y + 8, { size: 16, weight: 600 })
    y += 48
  }

  // Stations and their charges.
  dashed(y - 8)
  y += 24
  for (const it of m.items) {
    text(it.title, PAD, y, { size: 17, weight: 700 })
    y += 22
    ctx.font = font(13)
    for (const l of wrap(ctx, it.sub, right - PAD)) { text(l, PAD, y, { size: 13, color: C.muted }); y += 19 }
    y += 8
    for (const [label, amount] of it.lines) y = row(y, label, amount) + 6
    y += 14
  }

  // Totals.
  dashed(y - 10)
  y += 20
  for (const [label, value] of m.totals) y = row(y, label, value, { color: C.muted, vcolor: label === 'Subtotal' ? C.ink : C.green }) + 8
  y += 10
  if (draw) {
    ctx.save()
    roundRect(ctx, PAD - 12, y - 28, right - PAD + 24, 48, 12)
    ctx.fillStyle = C.soft
    ctx.fill()
    ctx.restore()
  }
  text('Total', PAD, y + 4, { size: 18, weight: 700 })
  text(m.total, right, y + 6, { size: 26, weight: 800, color: C.blue, align: 'right' })
  y += 52

  // Footer.
  text(m.footer, W / 2, y + 10, { size: 13, weight: 600, color: C.muted, align: 'center' })
  return y + 40
}

/** The receipt for an invoice as a PNG blob. */
export async function receiptBlob(inv) {
  const m = receiptModel(inv)
  const img = await loadLogo()
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const h = Math.ceil(paint(ctx, m, img, false))
  canvas.width = W * SCALE
  canvas.height = h * SCALE
  ctx.scale(SCALE, SCALE)
  ctx.fillStyle = C.paper
  ctx.fillRect(0, 0, W, h)
  paint(ctx, m, img, true)
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not draw the receipt.'))), 'image/png'))
}
