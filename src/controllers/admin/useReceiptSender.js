// Controller: sending a receipt on WhatsApp in two clicks.
// 1. prepare(): draws the receipt image and copies it while this page still has focus (the browser refuses
//    the copy once another tab is open). 2. open(): staff click "Open WhatsApp"; they paste (Ctrl+V) and Send.
// If the browser can't copy images (plain http, older browsers), WhatsApp gets the whole receipt as text.
import { useRef, useState } from 'react'
import { receiptChatUrl } from '../../models/admin/receipt.js'
import { downloadBlob } from '../../models/admin/browserExport.js'
import { receiptBlob } from '../../views/admin/receiptImage.js'

async function copyImage(blob) {
  try {
    if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') return false
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    return true
  } catch {
    return false
  }
}

/** status: null | 'copying' | 'copied' | 'failed' */
export function useReceiptSender() {
  const [state, setState] = useState(null) // { inv, status }
  const run = useRef(0)

  async function prepare(inv) {
    const n = ++run.current
    setState({ inv, status: 'copying' })
    let ok = false
    try { ok = await copyImage(await receiptBlob(inv)) } catch { ok = false }
    if (run.current === n) setState({ inv, status: ok ? 'copied' : 'failed' })
  }

  return {
    status: state?.status ?? null,
    phone: state?.inv.customer_phone ?? null,
    prepare,
    copyAgain: () => state && prepare(state.inv),
    open: () => state && window.open(receiptChatUrl(state.inv, state.status === 'copied'), '_blank', 'noopener'),
    reset: () => { run.current++; setState(null) },
  }
}

/** Saves the receipt image, e.g. to attach it by hand or send it again later. */
export async function downloadReceipt(inv) {
  downloadBlob(await receiptBlob(inv), `${inv.number}.png`)
}
