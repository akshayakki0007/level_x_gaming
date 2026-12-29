// Controller: send the invoice PDF on WhatsApp.
// Where the browser can share files (WhatsApp desktop app installed, or a phone), the share window opens with the
// PDF: pick WhatsApp, then the customer. Otherwise (e.g. WhatsApp Web) the PDF downloads and the customer's chat
// opens in WhatsApp; staff attach the file there.
import { whatsappUrl } from '../../models/admin/billing.js'
import { imagePdf, invoicePdfName, pdfChatText } from '../../models/admin/invoicePdf.js'
import { downloadBlob } from '../../models/admin/browserExport.js'
import { invoiceJpeg } from '../../views/admin/invoiceCanvas.js'

const PT_PER_CSS_PX = 0.75

/** The invoice as a PDF File. */
export async function invoicePdfFile(inv) {
  const { blob, pixelW, pixelH, cssW, cssH } = await invoiceJpeg(inv)
  const pdf = imagePdf(new Uint8Array(await blob.arrayBuffer()), pixelW, pixelH, cssW * PT_PER_CSS_PX, cssH * PT_PER_CSS_PX)
  return new File([pdf], invoicePdfName(inv), { type: 'application/pdf' })
}

/** Resolves 'shared' (share window used), 'cancelled' (closed without sharing) or 'downloaded' (fallback). */
export async function sendInvoicePdf(inv) {
  const file = await invoicePdfFile(inv)
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: pdfChatText(inv) })
      return 'shared'
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled'
      // NotAllowedError etc.: fall through to download + chat
    }
  }
  downloadBlob(file, file.name)
  window.open(whatsappUrl(inv.customer_phone, pdfChatText(inv)), '_blank', 'noopener')
  return 'downloaded'
}
