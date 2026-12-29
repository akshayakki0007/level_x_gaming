// Model (pure): the invoice PDF sent on WhatsApp — a one-page PDF around a JPEG of the invoice, its file name,
// and the chat text that goes with it. No PDF library: a single image page is a few lines of PDF.
import { formatMoney } from './stationSession.js'

const enc = new TextEncoder()

/** A one-page PDF showing `jpeg` (pixelW × pixelH) on a page of pageW × pageH points. */
export function imagePdf(jpeg, pixelW, pixelH, pageW, pageH) {
  const content = `q ${pageW} 0 0 ${pageH} 0 0 cm /Im0 Do Q`
  const objects = [
    ['<< /Type /Catalog /Pages 2 0 R >>'],
    ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
    [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`],
    [`<< /Type /XObject /Subtype /Image /Width ${pixelW} /Height ${pixelH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, '\nendstream'],
    [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`],
  ]
  const parts = []
  let size = 0
  const add = (p) => { const b = typeof p === 'string' ? enc.encode(p) : p; parts.push(b); size += b.length }
  add('%PDF-1.4\n')
  const offsets = objects.map((pieces, i) => {
    const at = size
    add(`${i + 1} 0 obj\n`)
    pieces.forEach(add)
    add('\nendobj\n')
    return at
  })
  const xref = size
  add(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`)
  add(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
  const out = new Uint8Array(size)
  let at = 0
  for (const b of parts) { out.set(b, at); at += b.length }
  return out
}

export const invoicePdfName = (inv) => `${inv.number}.pdf`

/** Typed in the WhatsApp chat with the PDF (no emoji: the wa.me link breaks them). */
export const pdfChatText = (inv) =>
  `Hi${inv.customer_name ? ` ${inv.customer_name}` : ''}, here is your invoice ${inv.number} (${formatMoney(inv.total)}) from ${inv.shop_name}. Thank you for playing!`
