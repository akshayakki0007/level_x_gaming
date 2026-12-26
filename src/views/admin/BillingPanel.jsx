// View: Dashboard Billing panel (right side) and the invoice popup.
import { formatClock, formatMoney } from '../../models/admin/stationSession.js'
import {
  adjustmentLabel, adjustmentSummary, billedTo, itemSummary, PAYMENT_MODES, paymentLabel, timeRange,
} from '../../models/admin/billing.js'
import { AdminIcon } from './AdminIcon.jsx'
import { Modal } from './Modal.jsx'

const I = {
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeOff: 'M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M1 1l22 22M14.12 14.12a3 3 0 1 1-4.24-4.24',
  caret: 'M6 9l6 6 6-6',
  print: 'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
  check: 'M20 6 9 17l-5-5',
  card: 'M3 5h18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM1 10h22',
  chat: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z',
  receipt: 'M4 2v20l3-2 3 2 3-2 3 2 3-2 3 2V2l-3 2-3-2-3 2-3-2-3 2zM8 8h8M8 12h8M8 16h5',
}

function BillItem({ s, b }) {
  const on = b.selected.has(s.id)
  return (
    <li className={`bl-item${on ? ' is-on' : ''}`}>
      <label className="bl-item-top">
        <input type="checkbox" checked={on} onChange={() => b.toggle(s)} aria-label={`Bill ${s.station}`} />
        <span className="bl-item-title">
          <strong>{s.station}</strong>
          <small>{s.customer_name ? `${s.customer_name}  -  ` : ''}{timeRange(s.started_at, s.ended_at)} ({formatClock(s.played_seconds)})</small>
        </span>
        <b className="bl-item-amt">{formatMoney(s.amount)}</b>
      </label>
      <ul className="bl-lines">
        {itemSummary(s).map((l) => <li key={l.label}><span>{l.label}</span><span>{formatMoney(l.amount)}</span></li>)}
      </ul>
      <div className="bl-item-actions">
        <button type="button" onClick={() => b.continueSession(s)} disabled={b.busy}>Continue</button>
        <button type="button" className="is-danger" onClick={() => b.discard(s)} disabled={b.busy}>Reset</button>
        <button type="button" onClick={() => b.openEdit(s)} disabled={b.busy}>Edit</button>
      </div>
    </li>
  )
}

function Discount({ b }) {
  const a = b.adj
  return (
    <div className={`bl-disc${a.open ? ' is-open' : ''}`}>
      <div className="bl-disc-head">
        <button type="button" aria-expanded={a.open} aria-controls="bl-disc-body" onClick={() => b.setAdj({ open: !a.open })}>
          <span className="bl-caret"><AdminIcon d={I.caret} size={14} /></span> Discount / Adjustment
        </button>
        {a.open && (
          <label className="bl-check"><input type="checkbox" checked={a.percent} onChange={(e) => b.setAdj({ percent: e.target.checked, value: '0' })} /> % discount</label>
        )}
      </div>
      <div id="bl-disc-body" className="bl-disc-body" hidden={!a.open}>
        <p className="bl-hint">{a.percent
          ? 'Enter a discount percentage (0–100) off the bill.'
          : 'Enter negative value for discount (−₹) or positive for price increase (+₹)'}</p>
        <div className="bl-disc-input">
          {a.percent
            ? <input type="number" min="0" max="100" step="1" inputMode="decimal" value={a.value} aria-label="Discount percentage" aria-invalid={!!b.adjError}
                onChange={(e) => b.setAdj({ value: e.target.value })} onFocus={(e) => e.target.select()} />
            : <input inputMode="decimal" value={a.value} aria-label="Discount or adjustment in rupees" aria-invalid={!!b.adjError}
                onChange={(e) => b.setAdj({ value: e.target.value })} onFocus={(e) => e.target.select()} />}
          <span>{a.percent ? '%' : '₹'}</span>
        </div>
        {b.adjError && <small className="bl-err">{b.adjError}</small>}
        <div className="bl-on">
          <span>Discount on:</span>
          <label className="bl-check is-locked"><input type="checkbox" checked disabled /> Gaming</label>
          <label className="bl-check"><input type="checkbox" checked={a.accessories} onChange={(e) => b.setAdj({ accessories: e.target.checked })} /> Accessories</label>
        </div>
        {!b.adjError && b.totals.adjustment !== 0 && (
          <p className={`bl-applied${b.totals.adjustment < 0 ? ' is-discount' : ''}`}>{adjustmentSummary(a, b.totals.adjustment)}</p>
        )}
      </div>
    </div>
  )
}

function EditAmount({ b }) {
  const e = b.edit
  return (
    <Modal title={`Edit · ${e.session.station}`} onClose={b.closeEdit}
      footer={<>
        <button type="button" className="btn btn-ghost btn-sm" onClick={b.closeEdit} disabled={e.saving}>Cancel</button>
        <button type="submit" form="bl-edit" className="btn btn-primary btn-sm" disabled={e.saving}>{e.saving ? 'Saving…' : 'Save'}</button>
      </>}>
      <form id="bl-edit" className="adm-modal-body" onSubmit={b.saveEdit} noValidate>
        <label className="adm-field">
          <span>Play charge (₹)</span>
          <input autoFocus inputMode="decimal" value={e.value} onChange={(ev) => b.setEditValue(ev.target.value)} aria-invalid={!!e.error} />
          {e.error && <small className="cu-err">{e.error}</small>}
        </label>
        <p className="adm-muted bl-note">Worked out from the Rate Card: {itemSummary(e.session)[0].label}. Accessories ({formatMoney(e.session.accessories_amount)}) stay as they are.</p>
      </form>
    </Modal>
  )
}

function InvoiceModal({ b }) {
  const v = b.invoice
  const inv = v.data
  return (
    <Modal title="Invoice" onClose={b.closeInvoice} wide>
      <div className="iv-bar">
        <p className="adm-muted">{inv.paid ? `Paid by ${paymentLabel(inv.payment_mode)}` : 'Review invoice'}</p>
        <div className="iv-tools">
          <button type="button" className="iv-icon" title="Print" aria-label="Print invoice" onClick={b.print}><AdminIcon d={I.print} size={18} /></button>
        </div>
      </div>
      <div className="iv-actions">
        {inv.paid ? <span className="iv-paid"><AdminIcon d={I.check} size={16} /> Paid · {paymentLabel(inv.payment_mode)}</span> : (
          <label className={`iv-mode${v.tried && !v.mode ? ' is-bad' : ''}`}>
            <AdminIcon d={I.card} size={16} />
            <select value={v.mode} onChange={(e) => b.setPaymentMode(e.target.value)} aria-label="Payment mode" aria-invalid={v.tried && !v.mode}>
              <option value="">Payment Mode *</option>
              {PAYMENT_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </label>
        )}
        <span className="iv-grow" />
        <button type="button" className="iv-wa" onClick={b.whatsapp} title={inv.customer_phone ? `Send to ${inv.customer_phone}` : 'Opens WhatsApp; pick the contact there'}>
          <AdminIcon d={I.chat} size={16} /> WhatsApp
        </button>
        {inv.paid
          ? <button type="button" className="btn btn-primary btn-sm" onClick={b.closeInvoice}>Done</button>
          : <button type="button" className="btn btn-primary btn-sm" onClick={b.markPaid} disabled={v.saving}><AdminIcon d={I.check} size={16} /> {v.saving ? 'Saving…' : 'Mark as Paid'}</button>}
      </div>
      {v.error && <p className="adm-error iv-error" role="alert">{v.error}</p>}

      <div className="iv-body">
        <article className="iv-paper">
          <header className="iv-head">
            <span className="iv-logo" aria-hidden="true">{inv.shop_name?.[0] ?? 'L'}</span>
            <h3>{inv.shop_name}</h3>
            <span className="iv-tag">Bill of supply</span>
          </header>
          <div className="iv-meta">
            <div><b>{inv.number}</b>{!inv.paid && <em> (draft)</em>}{billedTo(inv) && <p>Billed to: <b>{inv.customer_name}</b>{inv.customer_phone && ` (${inv.customer_phone})`}</p>}</div>
            <div className="is-right"><span>{inv.date}</span><p>Time: {inv.time}</p></div>
          </div>
          <div className="iv-cut" />
          <div className="iv-cols"><span>Description</span><span>Amount</span></div>
          {inv.items.map((it) => (
            <div key={it.session_id} className="iv-item">
              <b>{it.station}</b>
              <small>{it.type_name} · {timeRange(it.started_at, it.ended_at).replace(' - ', ' – ')} · {formatClock(it.played_seconds)} played</small>
              {it.lines.map((l) => <div key={l.label} className="iv-row"><span>{l.label}</span><span>{formatMoney(l.amount)}</span></div>)}
            </div>
          ))}
          {inv.adjustment !== 0 && (
            <>
              <div className="iv-cut" />
              <div className="iv-row"><span>Subtotal</span><span>{formatMoney(inv.subtotal)}</span></div>
              <div className="iv-row"><span>{adjustmentLabel(inv)}</span><span>{inv.adjustment > 0 ? '+' : '−'}{formatMoney(Math.abs(inv.adjustment))}</span></div>
            </>
          )}
          <div className="iv-cut" />
          <div className="iv-total"><span>Total:</span><strong>{formatMoney(inv.total)}</strong></div>
        </article>
      </div>
    </Modal>
  )
}

export function BillingPanel({ b }) {
  const n = b.sessions.length
  return (
    <aside className="bl" aria-label="Billing">
      <div className="bl-rev">
        <span>Revenue <b>{b.showRevenue ? formatMoney(b.revenue) : '₹****'}</b></span>
        <button type="button" className="bl-eye" aria-label={b.showRevenue ? 'Hide revenue' : 'Show today’s revenue'} aria-pressed={b.showRevenue} onClick={b.toggleRevenue}>
          <AdminIcon d={b.showRevenue ? I.eyeOff : I.eye} size={14} />
        </button>
      </div>

      <section className="bl-card">
        <header className="bl-head">
          <div>
            <h2>Billing</h2>
            {n > 0 && <small>{b.chosen.length} of {n} selected{b.chosen.length ? ` · ${formatMoney(b.totals.subtotal)}` : ''}</small>}
          </div>
          {n > 0 && <label className="bl-check"><input type="checkbox" checked={b.allSelected} onChange={b.toggleAll} /> {b.allSelected ? 'Unselect all' : 'Select all'}</label>}
        </header>

        {n === 0 ? (
          <p className="bl-empty">No completed sessions yet.<br />Click “Done” on a station to add it here.</p>
        ) : (
          <ul className="bl-items">{b.sessions.map((s) => <BillItem key={s.id} s={s} b={b} />)}</ul>
        )}

        <Discount b={b} />

        <div className="bl-total"><span>Final Total:</span><strong>{formatMoney(b.totals.total)}</strong></div>

        <div className="bl-cust">
          <h3>Customer Details</h3>
          <label className="adm-field">
            <span>Customer Phone Number</span>
            <input value={b.phone} inputMode="numeric" placeholder="Enter 10-digit phone number" autoComplete="off" aria-invalid={b.phoneInvalid} onChange={(e) => b.setPhone(e.target.value)} />
            {b.phoneInvalid && <small className="cu-err">Enter a 10-digit mobile number.</small>}
          </label>
          <label className="adm-field">
            <span>Customer Name</span>
            <input value={b.name} maxLength={100} placeholder="Enter customer name" autoComplete="off" onChange={(e) => b.setName(e.target.value)} />
          </label>
        </div>

        {b.error && <p className="adm-error" role="alert">{b.error}</p>}
        <button type="button" className="btn btn-primary bl-generate" onClick={b.generate} disabled={!b.canGenerate}>
          <AdminIcon d={I.receipt} size={18} /> {b.busy ? 'Please wait…' : 'Generate Invoice'}
        </button>
      </section>

      {b.edit && <EditAmount b={b} />}
      {b.invoice && <InvoiceModal b={b} />}
    </aside>
  )
}
