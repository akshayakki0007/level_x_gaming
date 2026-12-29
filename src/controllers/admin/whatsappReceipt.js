// Controller: send a receipt on WhatsApp. Copies the designed receipt image to the clipboard and opens the
// customer's chat with a short message; staff paste the image (Ctrl+V) and press Send.
// Where the browser can't copy images (plain http, older browsers) the chat gets the full text receipt instead.
import { invoiceText, whatsappUrl } from '../../models/admin/billing.js'
import { receiptMessage } from '../../models/admin/receipt.js'
import { receiptBlob } from '../../views/admin/receiptImage.js'
import { downloadBlob } from '../../models/admin/browserExport.js'

/** Starts copying an image that is still being made. Must run inside the click; resolves true once copied. */
function copyImage(blobPromise) {
  try {
    if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') return Promise.resolve(false)
    return navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })]).then(() => true, () => false)
  } catch {
    return Promise.resolve(false)
  }
}

/** An empty tab to point at WhatsApp later; opened on the click so the popup blocker allows it. */
function openBlankTab() {
  const tab = window.open('', '_blank')
  if (!tab) return null
  tab.opener = null
  tab.document.title = 'Opening WhatsApp…'
  tab.document.body.textContent = 'Opening WhatsApp…'
  return tab
}

/**
 * Call from a click. `invoice` may be a promise (e.g. the paid invoice still being saved).
 * Resolves true when the image was copied; rejects (and closes the tab) if the invoice promise fails.
 */
export function sendReceiptOnWhatsApp(invoice) {
  const inv = Promise.resolve(invoice)
  const blob = inv.then(receiptBlob)
  blob.catch(() => {}) // a failed save is reported by the caller
  const copied = copyImage(blob)
  const tab = openBlankTab()
  return inv.then(async (data) => {
    const ok = await copied
    const url = whatsappUrl(data.customer_phone, ok ? receiptMessage(data) : invoiceText(data))
    if (tab) tab.location.href = url
    else window.open(url, '_blank', 'noopener')
    return ok
  }, (e) => {
    tab?.close()
    throw e
  })
}

/** Saves the receipt image, e.g. to attach it by hand or send it again later. */
export async function downloadReceipt(inv) {
  downloadBlob(await receiptBlob(inv), `${inv.number}.png`)
}
