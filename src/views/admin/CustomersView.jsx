// View: Customer Details — search, default credit, Add customer, Excel/PDF, totals and the customer list.
import { useCustomersController } from '../../controllers/admin/useCustomersController.js'
import { cleanPhone, creditLabel, formatShortDate } from '../../models/admin/customers.js'
import { formatClock, formatMoney } from '../../models/admin/stationSession.js'
import { AdminIcon } from './AdminIcon.jsx'
import { Modal } from './Modal.jsx'

const I = {
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  addUser: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6',
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  star: 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1z',
  history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  trash: 'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6',
}

function SortHead({ c, k, children, className }) {
  const on = c.sort.key === k
  return (
    <th className={className} aria-sort={on ? (c.sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="cu-sort" onClick={() => c.sortBy(k)}>
        {children} <span aria-hidden="true">{on ? (c.sort.dir === 'asc' ? '↑' : '↓') : '⇅'}</span>
      </button>
    </th>
  )
}

function CustomerForm({ c }) {
  const f = c.form
  const v = f.values
  const e = f.errors
  return (
    <Modal title={f.id ? 'Edit customer' : 'Add customer'} icon={I.addUser} onClose={c.closeForm}
      footer={<>
        <button type="button" className="btn btn-ghost btn-sm" onClick={c.closeForm} disabled={f.saving}>Cancel</button>
        <button type="submit" form="cu-form" className="btn btn-primary btn-sm" disabled={f.saving}>
          {f.saving ? 'Saving…' : f.id ? 'Save changes' : 'Add customer'}
        </button>
      </>}>
      <form id="cu-form" className="adm-modal-body" onSubmit={c.saveForm} noValidate>
        <label className="adm-field">
          <span>Customer name <b className="rs-req">*</b></span>
          <input autoFocus value={v.name} maxLength={100} placeholder="e.g. Ravi Kumar" aria-invalid={!!e.name} onChange={(ev) => c.changeForm({ name: ev.target.value })} />
          {e.name && <small className="cu-err">{e.name}</small>}
        </label>
        <label className="adm-field">
          <span>Mobile number <b className="rs-req">*</b></span>
          <input value={v.phone} inputMode="numeric" autoComplete="off" placeholder="10-digit mobile number" aria-invalid={!!e.phone} onChange={(ev) => c.changeForm({ phone: cleanPhone(ev.target.value) })} />
          {e.phone && <small className="cu-err">{e.phone}</small>}
        </label>
        <label className="adm-field">
          <span>Credit limit <i className="adm-muted">(optional)</i></span>
          <input type="number" min="0" step="0.01" inputMode="decimal" value={v.credit} placeholder="Leave empty to use the shop default" aria-invalid={!!e.credit} onChange={(ev) => c.changeForm({ credit: ev.target.value })} />
          {e.credit && <small className="cu-err">{e.credit}</small>}
        </label>
        {f.error && <p className="adm-error" role="alert">{f.error}</p>}
      </form>
    </Modal>
  )
}

function CreditsForm({ c }) {
  const k = c.credits
  return (
    <Modal title={`Add credits · ${k.customer.name}`} icon={I.star} onClose={c.closeCredits}
      footer={<>
        <button type="button" className="btn btn-ghost btn-sm" onClick={c.closeCredits} disabled={k.saving}>Cancel</button>
        <button type="submit" form="cu-credits" className="btn btn-primary btn-sm" disabled={k.saving}>{k.saving ? 'Saving…' : 'Save credits'}</button>
      </>}>
      <form id="cu-credits" className="adm-modal-body" onSubmit={c.saveCredits} noValidate>
        <p className="adm-muted">Current credits: <strong>{k.customer.credits}</strong></p>
        <label className="adm-field">
          <span>Credits to add <b className="rs-req">*</b></span>
          <input autoFocus value={k.value} maxLength={7} autoComplete="off" placeholder="e.g. 50, or -20 to remove" aria-invalid={!!k.error} onChange={(ev) => c.changeCredits({ value: ev.target.value })} />
          {k.error && <small className="cu-err" role="alert">{k.error}</small>}
        </label>
        <label className="adm-field">
          <span>Reason <i className="adm-muted">(optional)</i></span>
          <input value={k.note} maxLength={200} placeholder="e.g. Tournament prize" onChange={(ev) => c.changeCredits({ note: ev.target.value })} />
        </label>
        {k.past?.length > 0 && (
          <div className="cu-table-wrap">
            <table className="cu-table">
              <thead><tr><th>Date</th><th className="is-num">Credits</th><th>Reason</th></tr></thead>
              <tbody>
                {k.past.map((a) => (
                  <tr key={a.id}><td>{formatShortDate(a.created_at)}</td><td className="is-num">{a.credits > 0 ? `+${a.credits}` : a.credits}</td><td className="adm-muted">{a.note || '—'}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </form>
    </Modal>
  )
}

function History({ c }) {
  const h = c.history
  return (
    <Modal title={`History · ${h.customer.name}`} icon={I.history} onClose={c.closeHistory} wide>
      <div className="adm-modal-body">
        {h.error && <p className="adm-error" role="alert">{h.error}</p>}
        {h.sessions === null ? <p className="adm-muted">Loading…</p>
          : h.sessions.length === 0 ? <p className="adm-muted">No finished sessions yet.</p>
          : (
            <div className="cu-table-wrap">
              <table className="cu-table">
                <thead><tr><th>Date</th><th>Station</th><th>Players</th><th>Played</th><th className="is-num">Amount</th><th>Note</th></tr></thead>
                <tbody>
                  {h.sessions.map((s) => (
                    <tr key={s.id}>
                      <td>{formatShortDate(s.started_at)} {new Date(s.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                      <td>{s.station ?? 'Deleted station'}</td>
                      <td>{s.players}P</td>
                      <td>{formatClock(s.played_seconds)}</td>
                      <td className="is-num">{formatMoney(s.amount)}</td>
                      <td className="adm-muted">{s.note || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>
    </Modal>
  )
}

export function CustomersView() {
  const c = useCustomersController()

  if (c.loading) return <section className="adm-card adm-muted">Loading customers…</section>
  if (c.loadError) return <p className="adm-error" role="alert">{c.loadError}</p>

  return (
    <div className="cu">
      <section className="adm-card cu-bar">
        <label className="cu-search">
          <AdminIcon d={I.search} size={18} />
          <input type="search" placeholder="Search by name or phone..." value={c.search} onChange={(e) => c.setSearch(e.target.value)} aria-label="Search customers" />
        </label>
        <form className="cu-credit" onSubmit={(e) => { e.preventDefault(); c.saveDefaultCredit() }} title="Credit limit for customers without their own. 0 = no limit.">
          <span>Default credit limit</span>
          <input type="number" min="0" step="1" inputMode="decimal" value={c.creditInput} onChange={(e) => c.setCreditInput(e.target.value)} aria-label="Default credit limit" aria-invalid={!c.creditValid} />
          <button type="submit" className="btn btn-primary btn-xs" disabled={!c.creditChanged || c.creditSaving}>{c.creditSaving ? '…' : 'Set'}</button>
        </form>
        <button type="button" className="btn btn-primary btn-sm" onClick={c.openAdd}><AdminIcon d={I.addUser} size={18} /> Add customer</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={c.exportExcel} disabled={!c.rows.length}><AdminIcon d={I.file} size={16} /> Excel</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={c.exportPdf} disabled={!c.rows.length}><AdminIcon d={I.download} size={16} /> PDF</button>
      </section>

      <section className="adm-card cu-stats">
        <div><span><AdminIcon d={I.users} size={16} /> Total customers</span><strong>{c.stats.total}</strong></div>
        <div><span className="is-green"><AdminIcon d={I.addUser} size={16} /> New this month</span><strong>{c.stats.new_this_month}</strong></div>
      </section>

      <section className="adm-card cu-list">
        <header className="cu-list-head">
          <h2>Customer List</h2>
          <span className="adm-muted">{c.rows.length} result{c.rows.length === 1 ? '' : 's'}</span>
        </header>
        {c.rows.length === 0 ? (
          <p className="cu-empty adm-muted">{c.total ? 'No customers match your search.' : 'No customers yet. Add one, or type a name and phone on a station card during a session.'}</p>
        ) : (
          <div className="cu-table-wrap">
            <table className="cu-table">
              <thead>
                <tr>
                  <SortHead c={c} k="name">Customer</SortHead>
                  <th>Phone</th>
                  <SortHead c={c} k="created_at">Reg.</SortHead>
                  <SortHead c={c} k="visits">Visits</SortHead>
                  <SortHead c={c} k="credits">Credits</SortHead>
                  <SortHead c={c} k="played_seconds">Played</SortHead>
                  <SortHead c={c} k="spent" className="is-num">Spent</SortHead>
                  <SortHead c={c} k="credit">Credit limit</SortHead>
                  <th className="is-num">Actions</th>
                </tr>
              </thead>
              <tbody>
                {c.rows.map((x) => (
                  <tr key={x.id}>
                    <td><span className="cu-avatar" aria-hidden="true">{x.name[0]?.toUpperCase()}</span> {x.name}</td>
                    <td className="cu-phone">{x.phone}</td>
                    <td>{formatShortDate(x.created_at)}</td>
                    <td>{x.visits}</td>
                    <td><strong>{x.credits}</strong></td>
                    <td>{formatClock(x.played_seconds)}</td>
                    <td className="is-num"><strong>{formatMoney(x.spent)}</strong></td>
                    <td>{creditLabel(x, c.defaultCredit)}</td>
                    <td className="is-num"><div className="cu-actions">
                      <button type="button" title="Add credits" aria-label={`Add credits to ${x.name}`} onClick={() => c.openCredits(x)}><AdminIcon d={I.star} size={16} /></button>
                      <button type="button" title="History" aria-label={`History of ${x.name}`} onClick={() => c.openHistory(x)}><AdminIcon d={I.history} size={16} /></button>
                      <button type="button" title="Edit" aria-label={`Edit ${x.name}`} onClick={() => c.openEdit(x)}><AdminIcon d={I.edit} size={16} /></button>
                      <button type="button" title="Delete" aria-label={`Delete ${x.name}`} className="is-danger" onClick={() => c.remove(x)}><AdminIcon d={I.trash} size={16} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {c.form && <CustomerForm c={c} />}
      {c.credits && <CreditsForm c={c} />}
      {c.history && <History c={c} />}
    </div>
  )
}
