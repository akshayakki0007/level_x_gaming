import { useRateCardController } from '../../controllers/admin/useRateCardController.js'
import { AdminIcon } from './AdminIcon.jsx'

const SPARKLE = 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8zM5 2l.6 1.4L7 4l-1.4.6L5 6l-.6-1.4L3 4l1.4-.6z'
const TRASH = 'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6'
const CHEVRON_DOWN = 'M6 9l6 6 6-6'

function Card({ c, r }) {
  const { type, draft, errors, status } = c
  const id = type.id
  const bodyId = `rc-prices-${id}`
  const interval = /^\d+$/.test(draft.interval) ? draft.interval : type.billing_interval_min
  return (
    <article className="rc2">
      <div className="rc2-mode" role="radiogroup" aria-label="Pricing type">
        <label className="is-on"><input type="radio" checked readOnly /> Fixed Pricing</label>
      </div>
      <div className="adm-card rc2-card">
        <button type="button" className="rc2-trash" title="Clear prices" aria-label={`Clear prices for ${type.name}`} onClick={() => r.clearPrices(id)} disabled={status.saving}>
          <AdminIcon d={TRASH} size={16} />
        </button>

        <div className="rc2-ai">
          <span><AdminIcon d={SPARKLE} size={16} /> Pricing help with AI assistance</span>
          <button type="button" className="rs-btn" disabled title="Coming soon">Tell me your prices <em>Soon</em></button>
        </div>

        <div className="rc2-fields">
          <label className="adm-field">
            <span className="rc2-label">Game Type Name</span>
            <input value={draft.name} maxLength={100} onChange={(e) => r.change(id, 'name', e.target.value)} aria-invalid={!!errors.name} />
            {errors.name && <small className="rc2-err">{errors.name}</small>}
          </label>
          <label className="adm-field rc2-interval">
            <span className="rc2-label">Billing Interval (min)</span>
            <input type="number" min="1" max="1440" step="1" inputMode="numeric" value={draft.interval} onChange={(e) => r.change(id, 'interval', e.target.value)} aria-invalid={!!errors.interval} />
            {errors.interval && <small className="rc2-err">{errors.interval}</small>}
          </label>
        </div>

        <p className="rc2-stations">
          Stations ({type.resources.length}): {type.resources.map((s) => <span key={s.id} className="rs-badge">{s.name}</span>)}
        </p>

        <div className={`rc2-section${c.open ? ' is-open' : ''}`}>
          <button type="button" className="rc2-section-head" aria-expanded={c.open} aria-controls={bodyId} onClick={() => r.toggle(id)}>
            <span className="rc2-chev"><AdminIcon d={CHEVRON_DOWN} size={16} /></span>
            <span>
              <strong>Fixed Pricing · Prices &amp; Settings</strong>
              <small>The same rate for every {interval} min played. Most shops use this.</small>
            </span>
          </button>
          <div id={bodyId} className="rc2-section-body" hidden={!c.open}>
            <label className="adm-field rc2-max">
              <span className="rc2-label">Max players</span>
              <input type="number" min="1" max={r.maxPlayers} step="1" inputMode="numeric" value={draft.maxPlayers} onChange={(e) => r.change(id, 'maxPlayers', e.target.value)} aria-invalid={!!errors.maxPlayers} />
              {errors.maxPlayers && <small className="rc2-err">{errors.maxPlayers}</small>}
            </label>
            <div className="rc2-prices">
              {c.shownPrices.map((p, i) => (
                <label key={i} className="adm-field">
                  <span className="rc2-label">{i + 1} player{i ? 's' : ''} · {interval} min</span>
                  <span className="rc2-money">
                    <b>₹</b>
                    <input inputMode="decimal" placeholder="—" value={p} onChange={(e) => r.changePrice(id, i, e.target.value)} aria-invalid={!!errors.prices?.[i]} />
                  </span>
                  {errors.prices?.[i] && <small className="rc2-err">{errors.prices[i]}</small>}
                </label>
              ))}
            </div>
            <p className="adm-muted rc2-note">Leave a box empty if that many players can’t book this game type.</p>
          </div>
        </div>

        {status.error && <p className="adm-error" role="alert">{status.error}</p>}
        <div className="rc2-actions">
          {status.done && !c.dirty && <span className="rc2-saved">✓ Saved</span>}
          {c.dirty && <button type="button" className="btn btn-ghost btn-sm" onClick={() => r.reset(id)} disabled={status.saving}>Undo changes</button>}
          <button type="button" className="btn btn-primary btn-sm" onClick={() => r.save(id)} disabled={!c.dirty || status.saving}>
            {status.saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </article>
  )
}

export function RateCardView({ onOpenResources }) {
  const r = useRateCardController()

  if (r.loading) return <section className="adm-card adm-muted">Loading rate card…</section>
  if (r.loadError) return <p className="adm-error" role="alert">{r.loadError}</p>

  if (r.cards.length === 0) {
    return (
      <section className="adm-card adm-soon">
        <h2>No game types to price yet</h2>
        <p className="adm-muted">Add a station in Manage Resources and its game type will appear here.</p>
        <button type="button" className="btn btn-primary btn-sm" onClick={onOpenResources}>Go to Manage Resources</button>
      </section>
    )
  }

  return (
    <div className="rc2-list">
      <p className="adm-muted">Game types come from your stations in <button type="button" className="rs-link" onClick={onOpenResources}>Manage Resources</button>. Set one price per billing interval for each number of players.</p>
      {r.cards.map((c) => <Card key={c.type.id} c={c} r={r} />)}
    </div>
  )
}
