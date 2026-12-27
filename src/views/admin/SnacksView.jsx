// View: Shop Setup → Manage Snacks — the Add / Edit Item card (name, sale price, optional purchase price) above the item list.
import { useEffect, useRef } from 'react'
import { useSnacksController } from '../../controllers/admin/useSnacksController.js'
import { profitText, unitProfit } from '../../models/admin/snacks.js'
import { formatMoney } from '../../models/admin/stationSession.js'
import { AdminIcon } from './AdminIcon.jsx'

const I = {
  x: 'M18 6 6 18M6 6l12 12',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  cart: 'M9 22a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM20 22a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  trash: 'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6',
}

function ItemForm({ s }) {
  const nameRef = useRef(null)
  const v = s.values
  const err = s.errors
  useEffect(() => { nameRef.current?.focus() }, [s.editing])
  return (
    <section className="adm-card sn-form">
      <header className="sn-form-head">
        <h2>{s.editing ? `Edit ${s.editing.name}` : 'Add New Item'}</h2>
        <button type="button" className="adm-modal-x" aria-label="Close" onClick={s.close}><AdminIcon d={I.x} size={18} /></button>
      </header>
      <form className="sn-form-body" onSubmit={s.save} noValidate>
        <div className="sn-fields">
          <label className="adm-field">
            <span>Item Name <em>*</em></span>
            <input ref={nameRef} value={v.name} maxLength={80} placeholder="e.g., Coca Cola, Maggi..." aria-invalid={!!err.name} onChange={(e) => s.setField('name', e.target.value)} />
            {err.name && <small className="cu-err">{err.name}</small>}
          </label>
          <label className="adm-field">
            <span>Sale price (₹) <em>*</em></span>
            <input type="number" min="0" step="0.01" inputMode="decimal" value={v.sale} placeholder="0.00" aria-invalid={!!err.sale} onChange={(e) => s.setField('sale', e.target.value)} />
            {err.sale && <small className="cu-err">{err.sale}</small>}
          </label>
          <label className="adm-field">
            <span>Purchase price (₹) <i className="adm-muted">optional</i></span>
            <input type="number" min="0" step="0.01" inputMode="decimal" value={v.purchase} placeholder="Cost per unit" aria-invalid={!!err.purchase} onChange={(e) => s.setField('purchase', e.target.value)} />
            {err.purchase ? <small className="cu-err">{err.purchase}</small> : <small className="sn-hint">Shows profit in Reports → Snacks</small>}
          </label>
        </div>
        {s.formError && <p className="adm-error" role="alert">{s.formError}</p>}
        <div className="sn-form-foot">
          <button type="button" className="btn btn-ghost btn-sm" onClick={s.close} disabled={s.saving}>Cancel</button>
          <button type="submit" className="btn btn-primary btn-sm" disabled={s.saving}>{s.saving ? 'Saving…' : s.editing ? 'Save changes' : 'Add Item'}</button>
        </div>
      </form>
    </section>
  )
}

export function SnacksView() {
  const s = useSnacksController()
  const count = s.snacks?.length ?? 0

  return (
    <div className="ur sn">
      {s.open ? <ItemForm s={s} /> : (
        <div className="sn-top"><button type="button" className="btn btn-primary btn-sm" onClick={s.openAdd}><AdminIcon d={I.plus} size={16} /> Add Item</button></div>
      )}

      {s.error && <p className="adm-error" role="alert">{s.error}</p>}

      <section className="adm-card cu-list">
        <header className="cu-list-head sn-head">
          <label className="cu-search rv-search sn-search">
            <AdminIcon d={I.search} size={16} />
            <input type="search" placeholder="Search items by name" value={s.search} onChange={(e) => s.setSearch(e.target.value)} aria-label="Search items" />
          </label>
          {count > 0 && <span className="adm-muted">{s.rows.length} item{s.rows.length === 1 ? '' : 's'}</span>}
        </header>
        {!s.snacks ? (
          <p className="cu-empty adm-muted">{s.error ? 'Could not load items.' : 'Loading items…'}</p>
        ) : s.rows.length === 0 ? (
          count ? <p className="cu-empty adm-muted">No items match your search.</p> : (
            <div className="ex-empty">
              <i><AdminIcon d={I.cart} size={24} /></i>
              <strong>No items yet</strong>
              <p className="adm-muted">Add your first snack or drink above.</p>
            </div>
          )
        ) : (
          <div className="cu-table-wrap">
            <table className="cu-table sn-table">
              <thead>
                <tr><th>Item Name</th><th className="is-num">Sale Price</th><th className="is-num">Purchase Price</th><th className="is-num">Profit / Unit</th><th className="is-num">Actions</th></tr>
              </thead>
              <tbody>
                {s.rows.map((item) => {
                  const p = unitProfit(item)
                  return (
                    <tr key={item.id} className={s.editing?.id === item.id ? 'is-picked' : ''}>
                      <td className="ex-title">{item.name}</td>
                      <td className="is-num"><span className="rv-total">{formatMoney(item.sale_price)}</span></td>
                      <td className="is-num adm-muted">{item.purchase_price == null ? '—' : formatMoney(item.purchase_price)}</td>
                      <td className={`is-num${p && p.amount < 0 ? ' is-red' : p ? ' is-green' : ' adm-muted'}`}>{profitText(item)}</td>
                      <td className="is-num">
                        <div className="cu-actions">
                          <button type="button" title="Edit" aria-label={`Edit ${item.name}`} onClick={() => s.edit(item)}><AdminIcon d={I.edit} size={16} /></button>
                          <button type="button" className="is-danger" title="Delete" aria-label={`Delete ${item.name}`} onClick={() => s.remove(item)}><AdminIcon d={I.trash} size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
