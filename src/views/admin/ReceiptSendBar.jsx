// View: the "Open WhatsApp" step after the receipt image has been copied (controllers/admin/useReceiptSender.js).
import { AdminIcon } from './AdminIcon.jsx'

const CHAT = 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z'

export function ReceiptSendBar({ s }) {
  if (!s.status) return null
  if (s.status === 'copying') return <div className="rs-bar" role="status">Copying the receipt image…</div>
  const copied = s.status === 'copied'
  return (
    <div className={`rs-bar${copied ? ' is-ok' : ' is-warn'}`} role="status">
      <p>
        {copied
          ? <><b>✓ Receipt image copied.</b> Open WhatsApp, press <kbd>Ctrl</kbd>+<kbd>V</kbd> in the chat, then Send.</>
          : <><b>The image couldn’t be copied here.</b> WhatsApp gets the receipt as text; to send the image, download it and attach it.</>}
      </p>
      <div className="rs-bar-actions">
        {copied && <button type="button" className="btn btn-ghost btn-sm" onClick={s.copyAgain}>Copy again</button>}
        <button type="button" className="iv-wa" onClick={s.open} title={s.phone ? `Opens the chat with ${s.phone}` : 'Opens WhatsApp; pick the contact there'}>
          <AdminIcon d={CHAT} size={16} /> Open WhatsApp
        </button>
      </div>
    </div>
  )
}
