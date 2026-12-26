import { useRateCardController } from '../../controllers/admin/useRateCardController.js'

export function RateCardView() {
  const r = useRateCardController()

  if (r.loading) return <section className="adm-card adm-muted">Loading resources…</section>
  if (r.loadError) return <p className="adm-error" role="alert">{r.loadError}</p>

  return (
    <div className="rc">
      <div className="rc-head">
        <div>
          <h2>Resources</h2>
          <p className="adm-muted">Add the gaming stations your cafe has. Each machine gets its own name, like PS5-1.</p>
        </div>
        {!r.formOpen && (
          <button type="button" className="btn btn-primary btn-sm" onClick={r.openForm}>+ Add Resource</button>
        )}
      </div>

      {r.formOpen && (
        <form className="adm-card rc-form" onSubmit={r.add} noValidate>
          <label className="adm-field">
            <span>Type</span>
            <select value={r.typeId} onChange={(e) => r.setTypeId(e.target.value)}>
              {r.types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <label className="adm-field">
            <span>How many</span>
            <input
              type="number" min="1" max={r.maxPerAdd} step="1" inputMode="numeric"
              value={r.quantity} onChange={(e) => r.setQuantity(e.target.value)}
              aria-invalid={!r.qtyValid}
            />
          </label>
          <div className="rc-form-actions">
            <button type="submit" className="btn btn-primary btn-sm" disabled={!r.canAdd}>{r.saving ? 'Adding…' : 'Add'}</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={r.closeForm} disabled={r.saving}>Cancel</button>
          </div>
          {!r.qtyValid && <p className="rc-hint">Enter a whole number from 1 to {r.maxPerAdd}.</p>}
          {r.error && <p className="adm-error rc-form-error" role="alert">{r.error}</p>}
        </form>
      )}

      <section className="adm-card">
        <div className="rc-list-head">
          <h3>Added Resources</h3>
          <span className="rc-badge">{r.total} TOTAL</span>
        </div>
        {r.groups.length === 0 ? (
          <p className="adm-muted">No resources yet. Click “+ Add Resource” to add your first station.</p>
        ) : (
          <ul className="rc-groups">
            {r.groups.map(({ type, items }) => (
              <li key={type.id} className="rc-group">
                <strong>{type.name} <span className="adm-muted">({items.length})</span></strong>
                <div className="rc-chips">
                  {items.map((res) => (
                    <span key={res.id} className="rc-chip">
                      {res.name}
                      <button
                        type="button" aria-label={`Delete ${res.name}`}
                        onClick={() => r.remove(res)} disabled={r.deletingId === res.id}
                      >×</button>
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
