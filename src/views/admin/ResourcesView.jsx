import { useResourcesController } from '../../controllers/admin/useResourcesController.js'
import { STATUS_LABEL } from '../../models/admin/resourcesModel.js'
import { CHEVRON_UP } from '../../models/admin/sections.js'
import { AdminIcon } from './AdminIcon.jsx'

const INFO = 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01'
const CHEVRON_DOWN = 'M6 9l6 6 6-6'

function TypeSelect({ types, value, onChange, id }) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
    </select>
  )
}

function AddForm({ r, onOpenRateCard }) {
  return (
    <section className={`adm-card rs-add${r.formOpen ? ' is-open' : ''}`}>
      <button type="button" className="rs-add-head" aria-expanded={r.formOpen} aria-controls="rs-add-body" onClick={r.toggleForm}>
        <span>Add New Resource (Manual Setup)</span>
        <span className="rs-add-chevron"><AdminIcon d={CHEVRON_UP} size={18} /></span>
      </button>
      <form id="rs-add-body" className="rs-add-body" hidden={!r.formOpen} onSubmit={r.add} noValidate>
        <div className="rs-add-fields">
          <label className="adm-field">
            <span>Resource Name <b className="rs-req">*</b></span>
            <input value={r.name} onChange={(e) => r.setName(e.target.value)} placeholder="e.g., Seat 1, VIP Station" maxLength={50} />
          </label>
          <label className="adm-field">
            <span>Game Type <b className="rs-req">*</b></span>
            <TypeSelect types={r.types} value={r.typeId} onChange={r.setTypeId} />
          </label>
          <label className="adm-field rs-qty">
            <span>How many</span>
            <input
              type="number" min="1" max={r.maxPerAdd} step="1" inputMode="numeric"
              value={r.quantity} onChange={(e) => r.setQuantity(e.target.value)} aria-invalid={!r.qtyValid}
            />
          </label>
        </div>
        {Number(r.quantity) > 1 && r.qtyValid && r.name.trim() && (
          <p className="rs-hint">Creates {r.name.trim()} 1 … {r.name.trim()} {r.quantity} (skipping names already used).</p>
        )}
        {!r.qtyValid && <p className="rs-hint is-bad">How many must be a whole number from 1 to {r.maxPerAdd}.</p>}
        <p className="rs-info">
          <AdminIcon d={INFO} size={16} /> Missing a game type?{' '}
          <button type="button" className="rs-link" onClick={onOpenRateCard}>Enable more in Rate Card</button>
        </p>
        {r.error && <p className="adm-error" role="alert">{r.error}</p>}
        <div className="rs-actions">
          <button type="submit" className="btn btn-primary btn-sm" disabled={!r.canAdd}>{r.saving ? 'Adding…' : 'Add Resource'}</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={r.cancelForm} disabled={r.saving}>Cancel</button>
        </div>
      </form>
    </section>
  )
}

function EditRow({ r }) {
  const e = r.editing
  return (
    <form className="rs-edit" onSubmit={r.saveEdit} noValidate>
      <input aria-label="Resource name" value={e.name} maxLength={50} autoFocus onChange={(ev) => r.changeEdit({ name: ev.target.value })} />
      <TypeSelect types={r.types} value={e.typeId} onChange={(v) => r.changeEdit({ typeId: v })} />
      <button type="submit" className="btn btn-primary btn-sm" disabled={!e.name.trim() || e.saving}>{e.saving ? 'Saving…' : 'Save'}</button>
      <button type="button" className="btn btn-ghost btn-sm" onClick={r.cancelEdit} disabled={e.saving}>Cancel</button>
      {e.error && <p className="rs-hint is-bad">{e.error}</p>}
    </form>
  )
}

function Row({ r, res, index, last }) {
  const type = r.typeOf(res.game_type_id)
  const busy = r.busyIds.has(res.id)
  const editing = r.editing?.id === res.id
  const cls = ['rs-row', r.drag.from === index && 'is-dragging', r.drag.overIndex === index && r.drag.from !== index && 'is-over'].filter(Boolean).join(' ')
  return (
    <li className={cls} onDragOver={(e) => r.drag.over(index, e)} onDrop={(e) => r.drag.drop(index, e)}>
      <div className="rs-pos">
        <button type="button" aria-label={`Move ${res.name} up`} disabled={index === 0} onClick={() => r.move(index, index - 1)}><AdminIcon d={CHEVRON_UP} size={14} /></button>
        <span>{index + 1}</span>
        <button type="button" aria-label={`Move ${res.name} down`} disabled={last} onClick={() => r.move(index, index + 1)}><AdminIcon d={CHEVRON_DOWN} size={14} /></button>
      </div>
      <span
        className="rs-handle" draggable={!editing} title="Drag to reorder" aria-hidden="true"
        onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(res.id)); r.drag.start(index) }}
        onDragEnd={r.drag.end}
      >⠿</span>
      <input type="checkbox" aria-label={`Select ${res.name}`} checked={r.selected.has(res.id)} onChange={() => r.toggleSelect(res.id)} />
      {editing ? <EditRow r={r} /> : (
        <>
          <div className="rs-main">
            <strong>{res.name}</strong>
            <span className={`rs-badge rs-badge-${type?.slug ?? 'x'}`}>{type?.name ?? 'Unknown'}</span>
            <span className={`rs-status is-${res.status}`}>● {STATUS_LABEL[res.status] ?? res.status}</span>
            <code className="rs-id">ID: {res.id}</code>
          </div>
          <div className="rs-row-actions">
            <button type="button" className="rs-btn" onClick={() => r.startEdit(res)} disabled={busy}>Edit</button>
            <button type="button" className="rs-btn is-danger" onClick={() => r.remove(res)} disabled={busy}>Delete</button>
          </div>
        </>
      )}
    </li>
  )
}

export function ResourcesView({ onOpenRateCard }) {
  const r = useResourcesController()

  if (r.loading) return <section className="adm-card adm-muted">Loading resources…</section>
  if (r.loadError) return <p className="adm-error" role="alert">{r.loadError}</p>

  return (
    <div className="rs">
      <AddForm r={r} onOpenRateCard={onOpenRateCard} />

      <section className="rs-list">
        <div className="rs-list-head">
          <h2>All Resources <span className="adm-muted">({r.resources.length})</span></h2>
          {r.resources.length > 0 && (
            <label className="rs-selectall">
              <input type="checkbox" checked={r.allSelected} onChange={r.toggleSelectAll} /> Select all
            </label>
          )}
          {r.selected.size > 0 && (
            <button type="button" className="rs-btn is-danger rs-bulk" onClick={r.removeSelected}>Delete selected ({r.selected.size})</button>
          )}
        </div>
        {r.resources.length === 0 ? (
          <p className="adm-card adm-muted">No resources yet. Add your first station above.</p>
        ) : (
          <>
            <p className="adm-muted rs-tip">Drag a station by the ⠿ handle to reorder it, or use the arrows. This order is used on the Dashboard and the public view.</p>
            <ol className="rs-rows">
              {r.resources.map((res, i) => <Row key={res.id} r={r} res={res} index={i} last={i === r.resources.length - 1} />)}
            </ol>
          </>
        )}
      </section>
    </div>
  )
}
