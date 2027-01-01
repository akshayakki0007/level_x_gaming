// View: Reports → Daily Revenue (day / range) and Monthly Revenue (month / range, with `monthly`) — span picker, totals, and the invoice list. An invoice number opens the invoice;
// the pencil corrects its customer or payment mode; the bin deletes it and sends its sessions back to Billing.
import { useRevenueReportController } from '../../controllers/admin/useRevenueReportController.js'
import { MONTHS, customerLabel, discountText, discountTotal, gamesLabel, paymentGroup, yearChoices } from '../../models/admin/revenueReport.js'
import { periodLabel } from '../../models/admin/usageReport.js'
import { PAYMENT_MODES, paymentLabel } from '../../models/admin/billing.js'
import { cleanPhone } from '../../models/admin/customers.js'
import { formatClock, formatMoney } from '../../models/admin/stationSession.js'
import { AdminIcon } from './AdminIcon.jsx'
import { InvoicePaper } from './InvoicePaper.jsx'
import { Modal } from './Modal.jsx'

const I = {
  left: 'M15 18l-6-6 6-6',
  right: 'M9 18l6-6-6-6',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  cash: 'M2 6h20v12H2zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 12h.01M18 12h.01',
  receipt: 'M4 2v20l3-2 3 2 3-2 3 2 3-2 3 2V2l-3 2-3-2-3 2-3-2-3 2zM8 8h8M8 12h8M8 16h5',
  bill: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6',
  tag: 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8zM7 7h.01',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  arrowDown: 'M12 5v14M19 12l-7 7-7-7',
  arrowUp: 'M12 19V5M5 12l7-7 7 7',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  trash: 'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6',
  print: 'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
  chat: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z',
}

const DAY_MODES = [['date', 'Date'], ['range', 'Range']]
const MONTH_MODES = [['month', 'Month'], ['range', 'Range']]

function InvoiceView({ r }) {
  const inv = r.viewing
  return (
    <Modal title="Invoice" icon={I.receipt} onClose={r.closeView} wide>
      <div className="iv-bar">
        <p className="adm-muted">Paid by {paymentLabel(inv.payment_mode)}</p>
        <div className="iv-tools">
          <button type="button" className="iv-wa" onClick={r.whatsapp} disabled={r.pdfSend === 'making'}
            title={inv.customer_phone ? `Send the invoice PDF to ${inv.customer_phone} on WhatsApp` : 'Send the invoice PDF on WhatsApp; pick the contact there'}>
            <AdminIcon d={I.chat} size={16} /> {r.pdfSend === 'making' ? 'Preparing PDF…' : 'WhatsApp'}
          </button>
          <button type="button" className="iv-icon" title="Print" aria-label="Print invoice" onClick={r.print}><AdminIcon d={I.print} size={18} /></button>
        </div>
      </div>
      {r.pdfSend === 'downloaded' && (
        <p className="pdf-note" role="status"><b>{inv.number}.pdf downloaded.</b> In the WhatsApp chat that opened, drag the file in (or use the paperclip), then Send.</p>
      )}
      {r.pdfSend === 'shared' && <p className="pdf-note is-ok" role="status">✓ Invoice PDF shared.</p>}
      {r.pdfSend === 'error' && <p className="adm-error iv-error" role="alert">Couldn’t make the PDF. Try again, or use Print → Save as PDF.</p>}
      <div className="iv-body"><InvoicePaper inv={inv} /></div>
    </Modal>
  )
}

function EditInvoice({ r }) {
  const e = r.edit
  const err = e.errors
  return (
    <Modal title={`Edit ${e.inv.number}`} icon={I.edit} onClose={r.closeEdit}
      footer={<>
        <button type="button" className="btn btn-ghost btn-sm" onClick={r.closeEdit} disabled={e.saving}>Cancel</button>
        <button type="submit" form="rv-edit" className="btn btn-primary btn-sm" disabled={e.saving}>{e.saving ? 'Saving…' : 'Save changes'}</button>
      </>}>
      <form id="rv-edit" className="adm-modal-body" onSubmit={r.saveEdit} noValidate>
        <label className="adm-field">
          <span>Customer name <i className="adm-muted">(optional)</i></span>
          <input autoFocus value={e.form.name} maxLength={100} placeholder="Walk-in customer" aria-invalid={!!err.name} onChange={(ev) => r.setEditField('name', ev.target.value)} />
          {err.name && <small className="cu-err">{err.name}</small>}
        </label>
        <label className="adm-field">
          <span>Mobile number <i className="adm-muted">(optional)</i></span>
          <input value={e.form.phone} inputMode="numeric" autoComplete="off" placeholder="10-digit mobile number" aria-invalid={!!err.phone} onChange={(ev) => r.setEditField('phone', cleanPhone(ev.target.value))} />
          {err.phone && <small className="cu-err">{err.phone}</small>}
        </label>
        <label className="adm-field">
          <span>Payment mode</span>
          <select value={e.form.mode} aria-invalid={!!err.mode} onChange={(ev) => r.setEditField('mode', ev.target.value)}>
            {PAYMENT_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
          {err.mode && <small className="cu-err">{err.mode}</small>}
        </label>
        <p className="adm-muted rv-note">Amounts can’t be changed. To re-bill, delete the invoice: its sessions go back to the Billing panel.</p>
        {e.error && <p className="adm-error" role="alert">{e.error}</p>}
      </form>
    </Modal>
  )
}

export function RevenueReportView({ monthly = false }) {
  const r = useRevenueReportController({ monthly })
  const s = r.data?.summary
  const unit = r.mode === 'month' ? 'month' : 'day'
  const dated = r.mode !== 'date' // several days in view: lead with a Date column
  const sortLabel = <>{dated ? 'Date' : 'Invoice'} <AdminIcon d={r.sortDir === 'desc' ? I.arrowDown : I.arrowUp} size={12} /></>
  const sortTh = <th aria-sort={r.sortDir === 'desc' ? 'descending' : 'ascending'}><button type="button" className="cu-sort" onClick={r.toggleSort}>{sortLabel}</button></th>
  const money = (n) => (s ? formatMoney(n) : '—')
  const total = r.data?.invoices.length ?? 0

  return (
    <div className="ur">
      <section className="adm-card ur-bar">
        {r.mode === 'range' ? (
          <div className="ur-range">
            <input type="date" value={r.range.from} max={r.range.to || undefined} onChange={(e) => r.setRangeFrom(e.target.value)} aria-label="From date" />
            <span className="adm-muted">to</span>
            <input type="date" value={r.range.to} min={r.range.from || undefined} onChange={(e) => r.setRangeTo(e.target.value)} aria-label="To date" />
          </div>
        ) : (
          <div className="ur-step">
            <button type="button" className="ur-arrow" onClick={r.prev} aria-label={`Previous ${unit}`}><AdminIcon d={I.left} size={18} /></button>
            {r.mode === 'month' ? (<>
              <select value={r.day.slice(5, 7)} onChange={(e) => r.setMonth(e.target.value)} aria-label="Month">
                {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
              <select value={+r.day.slice(0, 4)} onChange={(e) => r.setYear(e.target.value)} aria-label="Year">
                {yearChoices(new Date().getFullYear(), +r.day.slice(0, 4)).map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </>) : (
              <input type="date" value={r.day} onChange={(e) => r.setDay(e.target.value)} aria-label="Date" />
            )}
            <button type="button" className="ur-arrow" onClick={r.next} aria-label={`Next ${unit}`}><AdminIcon d={I.right} size={18} /></button>
          </div>
        )}
        <button type="button" className="btn btn-ghost btn-xs ur-today" onClick={r.today}>{monthly ? 'Current' : 'Today'}</button>
        <div className="ur-modes" role="group" aria-label="Report period">
          {(monthly ? MONTH_MODES : DAY_MODES).map(([k, label]) => (
            <button key={k} type="button" className={r.mode === k ? 'is-on' : ''} aria-pressed={r.mode === k} onClick={() => r.setMode(k)}>{label}</button>
          ))}
        </div>
        <div className="ur-tools">
          <button type="button" className="btn btn-ghost btn-sm" onClick={r.refresh} disabled={r.loading} title="Refresh"><AdminIcon d={I.refresh} size={16} /></button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={r.exportExcel} disabled={!r.rows.length}><AdminIcon d={I.file} size={16} /> Excel</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={r.exportPdf} disabled={!r.rows.length}><AdminIcon d={I.download} size={16} /> PDF</button>
        </div>
      </section>

      {r.error && <p className="adm-error" role="alert">{r.error}</p>}

      <section className="adm-card ur-stats rv-stats" aria-busy={r.loading}>
        <div className="rv-profit">
          <div><span className="is-green"><AdminIcon d={I.cash} size={15} /> Total collected</span><strong>{money(s?.total)}</strong></div>
          <dl><dt>Cash</dt><dd>{money(s?.cash)}</dd><dt>Online</dt><dd>{money(s?.online)}</dd></dl>
        </div>
        <div><span><AdminIcon d={I.receipt} size={15} /> Invoices</span><strong>{s ? s.invoices : '—'}</strong></div>
        <div><span className="is-muted"><AdminIcon d={I.bill} size={15} /> Bill amount</span><strong>{money(s?.bill_amount)}</strong></div>
        <div><span className="is-red"><AdminIcon d={I.tag} size={15} /> Discounts</span><strong className={s?.discounts ? 'is-red' : ''}>{money(s?.discounts)}</strong></div>
      </section>

      <section className="adm-card cu-list">
        <header className="cu-list-head rv-head">
          <h2>Invoices <small className="adm-muted">{periodLabel(r.period)}</small></h2>
          <label className="cu-search rv-search">
            <AdminIcon d={I.search} size={16} />
            <input type="search" placeholder="Search…" value={r.search} onChange={(e) => r.setSearch(e.target.value)} aria-label="Search invoices" />
          </label>
          {r.selected.size > 0 && (
            <button type="button" className="btn btn-ghost btn-xs rv-del" onClick={r.removeSelected}><AdminIcon d={I.trash} size={14} /> Delete {r.selected.size}</button>
          )}
          <span className="adm-muted rv-count">{r.rows.length} record{r.rows.length === 1 ? '' : 's'}</span>
        </header>
        {!r.data && r.loading ? (
          <p className="cu-empty adm-muted">Loading invoices…</p>
        ) : r.rows.length === 0 ? (
          <p className="cu-empty adm-muted">{total ? 'No invoices match your search.' : 'No invoices in this period.'}</p>
        ) : (
          <div className="cu-table-wrap">
            <table className="cu-table rv-table">
              <thead>
                <tr>
                  <th className="rv-check"><input type="checkbox" checked={r.allSelected} onChange={r.toggleAll} aria-label="Select all invoices" /></th>
                  {dated ? <>{sortTh}<th>Invoice</th></> : sortTh}
                  <th>Customer</th><th>Stations</th><th>Game</th><th>Played Time</th><th className="is-num">Amount</th><th className="is-num">Discount</th>
                  <th className="is-num">Total</th><th>Payment</th><th className="is-num">Actions</th>
                </tr>
              </thead>
              <tbody>
                {r.rows.map((inv) => (
                  <tr key={inv.id} className={r.selected.has(inv.id) ? 'is-picked' : ''}>
                    <td className="rv-check"><input type="checkbox" checked={r.selected.has(inv.id)} onChange={() => r.toggle(inv.id)} aria-label={`Select ${inv.number}`} /></td>
                    {dated && <td className="rv-date">{inv.date}<small className="rv-time">{inv.time}</small></td>}
                    <td><button type="button" className="rv-num" onClick={() => r.view(inv)}>{inv.number}</button>{!dated && <small className="rv-time">{inv.time}</small>}</td>
                    <td className={inv.customer_name || inv.customer_phone ? 'rv-cust' : 'rv-cust adm-muted'}>{customerLabel(inv)}</td>
                    <td>{inv.stations.join(', ')}</td>
                    <td className={inv.games?.length ? undefined : 'adm-muted'}>{gamesLabel(inv)}</td>
                    <td className="ur-dur">{formatClock(inv.played_seconds)}</td>
                    <td className="is-num adm-muted">{formatMoney(inv.subtotal)}</td>
                    <td title={inv.credits_redeemed ? `Includes ${inv.credits_redeemed} credits redeemed` : undefined} className={`is-num${discountTotal(inv) < 0 ? ' is-red' : ''}`}>{discountText(inv)}</td>
                    <td className="is-num"><span className="rv-total">{formatMoney(inv.total)}</span></td>
                    <td><span className={`rv-pay is-${paymentGroup(inv.payment_mode).toLowerCase()}`} title={paymentLabel(inv.payment_mode)}>{paymentGroup(inv.payment_mode)}</span></td>
                    <td className="is-num">
                      <div className="cu-actions">
                        <button type="button" title="Preview invoice" aria-label={`Preview ${inv.number}`} onClick={() => r.view(inv)}><AdminIcon d={I.eye} size={16} /></button>
                        <button type="button" title="Edit customer or payment mode" aria-label={`Edit ${inv.number}`} onClick={() => r.openEdit(inv)}><AdminIcon d={I.edit} size={16} /></button>
                        <button type="button" className="is-danger" title="Delete invoice" aria-label={`Delete ${inv.number}`} onClick={() => r.remove(inv)}><AdminIcon d={I.trash} size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {r.viewing && <InvoiceView r={r} />}
      {r.edit && <EditInvoice r={r} />}
    </div>
  )
}
