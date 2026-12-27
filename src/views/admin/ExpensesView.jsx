// View: Reports → Expenses — month picker, Add Income / Add Expense, five figures (gross revenue, other income, expenses,
// net profit, margin) and the Expense / Income entry lists with category chips, search, edit and delete.
import { useExpensesController } from '../../controllers/admin/useExpensesController.js'
import { KIND, PAYMENT_TYPES, dateText, marginText, monthLabel, paymentText } from '../../models/admin/expenses.js'
import { MONTHS, yearChoices } from '../../models/admin/revenueReport.js'
import { formatMoney } from '../../models/admin/stationSession.js'
import { AdminIcon } from './AdminIcon.jsx'
import { Modal } from './Modal.jsx'

// formatMoney writes ₹-5.00; a loss reads better as −₹5.00.
const rupees = (n) => (n < 0 ? `−${formatMoney(-n)}` : formatMoney(n))

const I = {
  left: 'M15 18l-6-6 6-6',
  right: 'M9 18l6-6-6-6',
  plus: 'M12 5v14M5 12h14',
  up: 'M23 6l-9.5 9.5-5-5L1 18M17 6h6v6',
  down: 'M23 18l-9.5-9.5-5 5L1 6M17 18h6v-6',
  wallet: 'M20 7H5a2 2 0 0 1 0-4h13v4M3 5v14a2 2 0 0 0 2 2h15V7M16 14h.01',
  bars: 'M6 20v-6M12 20V10M18 20V4',
  receipt: 'M4 2v20l3-2 3 2 3-2 3 2 3-2 3 2V2l-3 2-3-2-3 2-3-2-3 2zM8 8h8M8 12h8M8 16h5',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  trash: 'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6',
}

function Split({ m }) {
  return <p className="ex-split"><span>Cash <b>{m ? rupees(m.cash) : '—'}</b></span><span>Online <b>{m ? rupees(m.online) : '—'}</b></span></p>
}

function EntryForm({ x }) {
  const f = x.form
  const v = f.values
  const err = f.errors
  const k = KIND[f.kind]
  const tone = f.kind === 'income' ? 'is-income' : 'is-expense'
  const title = `${f.id ? 'Edit' : 'Add'} ${k.label}`
  return (
    <Modal title={title} icon={f.kind === 'income' ? I.up : I.down} onClose={x.close}
      footer={<>
        <button type="button" className="btn btn-ghost btn-sm" onClick={x.close} disabled={f.saving}>Cancel</button>
        <button type="submit" form="ex-form" className={`btn btn-sm ex-btn ${tone}`} disabled={f.saving}>{f.saving ? 'Saving…' : f.id ? 'Save changes' : title}</button>
      </>}>
      <form id="ex-form" className={`adm-modal-body ex-form ${tone}`} onSubmit={x.save} noValidate>
        <label className="adm-field">
          <span>Title <em>*</em></span>
          <input autoFocus value={v.title} maxLength={120} placeholder={k.placeholder} aria-invalid={!!err.title} onChange={(e) => x.setField('title', e.target.value)} />
          {err.title && <small className="cu-err">{err.title}</small>}
        </label>
        <div className="adm-field">
          <label htmlFor="ex-cat"><span>Category <em>*</em></span></label>
          <select id="ex-cat" value={v.categoryId} aria-invalid={!!err.category} onChange={(e) => x.setField('categoryId', Number(e.target.value))}>
            {x.categories(f.kind).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {err.category && <small className="cu-err">{err.category}</small>}
          {f.newCat ? (
            <div className="ex-newcat">
              <div className="ex-newcat-row">
                <input autoFocus value={f.newCat.name} maxLength={40} placeholder={k.newCategory} aria-label="New category name"
                  aria-invalid={!!f.newCat.error} onChange={(e) => x.setNewCatName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); x.addCategory() } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); x.cancelNewCat() } }} />
                <button type="button" className={`btn btn-sm ex-btn ${tone}`} onClick={x.addCategory} disabled={f.newCat.saving}>{f.newCat.saving ? 'Adding…' : 'Add'}</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={x.cancelNewCat}>Cancel</button>
              </div>
              {f.newCat.error ? <small className="cu-err">{f.newCat.error}</small> : <small className="adm-muted">Only your shop sees the categories you add.</small>}
            </div>
          ) : (
            <button type="button" className="ex-addcat" onClick={x.openNewCat}><AdminIcon d={I.plus} size={14} /> New category</button>
          )}
        </div>
        <div className="ex-two">
          <label className="adm-field">
            <span>Amount (₹) <em>*</em></span>
            <input type="number" min="0" step="0.01" inputMode="decimal" value={v.amount} placeholder="0.00" aria-invalid={!!err.amount} onChange={(e) => x.setField('amount', e.target.value)} />
            {err.amount && <small className="cu-err">{err.amount}</small>}
          </label>
          <label className="adm-field">
            <span>Date <em>*</em></span>
            <input type="date" value={v.date} aria-invalid={!!err.date} onChange={(e) => x.setField('date', e.target.value)} />
            {err.date && <small className="cu-err">{err.date}</small>}
          </label>
        </div>
        <div className="adm-field">
          <span className="ex-cap">Payment type</span>
          <div className="ex-pay" role="group" aria-label="Payment type">
            {PAYMENT_TYPES.map((p) => (
              <button key={p.value} type="button" className={v.payment === p.value ? 'is-on' : ''} aria-pressed={v.payment === p.value} onClick={() => x.setField('payment', p.value)}>{p.label}</button>
            ))}
          </div>
        </div>
        {v.payment === 'split' && (
          <div className="ex-two">
            <label className="adm-field">
              <span>Cash part (₹)</span>
              <input type="number" min="0" step="0.01" inputMode="decimal" value={v.cash} placeholder="0.00" aria-invalid={!!err.cash} onChange={(e) => x.setField('cash', e.target.value)} />
              {err.cash && <small className="cu-err">{err.cash}</small>}
            </label>
            <label className="adm-field">
              <span>Online part (₹)</span>
              <input type="number" min="0" step="0.01" inputMode="decimal" value={v.online} placeholder="0.00" aria-invalid={!!err.online} onChange={(e) => x.setField('online', e.target.value)} />
              {err.online && <small className="cu-err">{err.online}</small>}
            </label>
          </div>
        )}
        <label className="adm-field">
          <span>Notes <i className="adm-muted">(optional)</i></span>
          <textarea rows={3} value={v.notes} maxLength={500} placeholder="Any additional details..." aria-invalid={!!err.notes} onChange={(e) => x.setField('notes', e.target.value)} />
          {err.notes && <small className="cu-err">{err.notes}</small>}
        </label>
        {f.error && <p className="adm-error" role="alert">{f.error}</p>}
      </form>
    </Modal>
  )
}

export function ExpensesView() {
  const x = useExpensesController()
  const d = x.data
  const money = (m) => (d ? rupees(m.total) : '—')
  const year = +x.month.slice(0, 4)
  const k = KIND[x.tab]

  return (
    <div className="ur">
      <section className="adm-card ur-bar">
        <div className="ur-step">
          <button type="button" className="ur-arrow" onClick={x.prev} aria-label="Previous month"><AdminIcon d={I.left} size={18} /></button>
          <select value={x.month.slice(5, 7)} onChange={(e) => x.setMonthPart(e.target.value)} aria-label="Month">
            {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
          <select value={year} onChange={(e) => x.setYear(e.target.value)} aria-label="Year">
            {yearChoices(new Date().getFullYear(), year).map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
          <button type="button" className="ur-arrow" onClick={x.next} aria-label="Next month"><AdminIcon d={I.right} size={18} /></button>
        </div>
        <div className="ur-tools">
          <button type="button" className="btn btn-ghost btn-sm" onClick={x.refresh} disabled={x.loading} title="Refresh"><AdminIcon d={I.refresh} size={16} /></button>
          <button type="button" className="btn btn-sm ex-btn is-income" onClick={() => x.openAdd('income')} disabled={!d}><AdminIcon d={I.plus} size={16} /> Add Income</button>
          <button type="button" className="btn btn-sm ex-btn is-expense" onClick={() => x.openAdd('expense')} disabled={!d}><AdminIcon d={I.plus} size={16} /> Add Expense</button>
        </div>
      </section>

      {x.error && <p className="adm-error" role="alert">{x.error}</p>}

      <section className="adm-card ur-stats ex-stats" aria-busy={x.loading}>
        <div>
          <span><AdminIcon d={I.up} size={15} /> Gross revenue</span>
          <strong>{d ? money(d.revenue) : '—'}</strong>
          <Split m={d?.revenue} />
        </div>
        <div>
          <span className="is-green"><AdminIcon d={I.up} size={15} /> Other income</span>
          <strong className="is-green">{d ? money(d.income) : '—'} {d && <small>{d.income.count} entr{d.income.count === 1 ? 'y' : 'ies'}</small>}</strong>
          <Split m={d?.income} />
        </div>
        <div>
          <span className="is-red"><AdminIcon d={I.down} size={15} /> Expenses</span>
          <strong className="is-red">{d ? money(d.expenses) : '—'} {d && <small>{d.expenses.count} entr{d.expenses.count === 1 ? 'y' : 'ies'}</small>}</strong>
          <Split m={d?.expenses} />
        </div>
        <div>
          <span className="is-green"><AdminIcon d={I.wallet} size={15} /> Net profit</span>
          <strong className={d && d.net.total < 0 ? 'is-red' : 'is-green'}>{d ? money(d.net) : '—'}</strong>
          <Split m={d?.net} />
        </div>
        <div>
          <span className="is-blue"><AdminIcon d={I.bars} size={15} /> Profit margin</span>
          <strong className={d && d.margin < 0 ? 'is-red' : 'is-blue'}>{d ? marginText(d.margin) : '—'} {d?.margin != null && <small>of revenue retained</small>}</strong>
        </div>
      </section>

      <section className="adm-card cu-list">
        <header className="ex-head">
          <div className="ex-tabs" role="tablist" aria-label="Entries">
            {['expense', 'income'].map((t) => (
              <button key={t} type="button" role="tab" aria-selected={x.tab === t} className={`is-${t}${x.tab === t ? ' is-on' : ''}`} onClick={() => x.setTab(t)}>
                <AdminIcon d={t === 'income' ? I.up : I.down} size={15} /> {KIND[t].entries} <i>{x.counts[t]}</i>
              </button>
            ))}
          </div>
          <label className="cu-search rv-search ex-search">
            <AdminIcon d={I.search} size={16} />
            <input type="search" placeholder={`Search ${x.tab === 'income' ? 'income' : 'expenses'}...`} value={x.search} onChange={(e) => x.setSearch(e.target.value)} aria-label="Search entries" />
          </label>
        </header>
        <div className="ex-chips" role="group" aria-label="Category">
          <button type="button" className={x.chip == null ? 'is-on' : ''} aria-pressed={x.chip == null} onClick={() => x.setChip(null)}>All</button>
          {x.chips.map((c) => (
            <button key={c.id} type="button" className={x.chip === c.id ? 'is-on' : ''} aria-pressed={x.chip === c.id} onClick={() => x.setChip(c.id)}>{c.name} <i>{c.count}</i></button>
          ))}
        </div>
        {!d && x.loading ? (
          <p className="cu-empty adm-muted">Loading…</p>
        ) : x.rows.length === 0 ? (
          x.counts[x.tab] ? <p className="cu-empty adm-muted">No entries match your search.</p> : (
            <div className="ex-empty">
              <i><AdminIcon d={I.receipt} size={22} /></i>
              <strong>No {x.tab === 'income' ? 'income' : 'expenses'} for {monthLabel(x.month)}</strong>
              <p className="adm-muted">Click “Add {k.label}” to record your first entry.</p>
            </div>
          )
        ) : (
          <div className="cu-table-wrap">
            <table className="cu-table ex-table">
              <thead>
                <tr><th>Date</th><th>Title</th><th>Category</th><th>Payment</th><th className="is-num">Amount</th><th className="is-num">Actions</th></tr>
              </thead>
              <tbody>
                {x.rows.map((e) => (
                  <tr key={e.id}>
                    <td className="rv-date">{dateText(e.entry_date)}</td>
                    <td><span className="ex-title">{e.title}</span>{e.notes && <small className="ex-notes">{e.notes}</small>}</td>
                    <td><span className="ex-cat">{e.category}</span></td>
                    <td>
                      <span className={`rv-pay is-${e.payment_type === 'cash' ? 'cash' : 'online'}`}>{paymentText(e)}</span>
                      {e.payment_type === 'split' && <small className="ex-notes">Cash {formatMoney(e.cash_amount)} · Online {formatMoney(e.online_amount)}</small>}
                    </td>
                    <td className={`is-num ex-amt is-${e.kind}`}>{e.kind === 'expense' ? '−' : '+'}{formatMoney(e.amount)}</td>
                    <td className="is-num">
                      <div className="cu-actions">
                        <button type="button" title="Edit" aria-label={`Edit ${e.title}`} onClick={() => x.openEdit(e)}><AdminIcon d={I.edit} size={16} /></button>
                        <button type="button" className="is-danger" title="Delete" aria-label={`Delete ${e.title}`} onClick={() => x.remove(e)}><AdminIcon d={I.trash} size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {x.form && <EntryForm x={x} />}
    </div>
  )
}
