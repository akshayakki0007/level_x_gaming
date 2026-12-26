import { useRateCardController } from '../../controllers/admin/useRateCardController.js'
import { BILLING, DAYS, MAX_PLAYERS } from '../../models/admin/rateCardForm.js'
import { AdminIcon } from './AdminIcon.jsx'

const TRASH = 'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6'
const CHEVRON_DOWN = 'M6 9l6 6 6-6'
const PLUS = 'M12 5v14M5 12h14'
const X = 'M18 6 6 18M6 6l12 12'
const LOCK = 'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM7 11V7a5 5 0 0 1 10 0v4'
const ICON = {
  day: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  accessories: 'M6 11h4M8 9v4M15 12h.01M18 10h.01M17.3 5H6.7a4 4 0 0 0-4 3.6L2 15a3 3 0 0 0 5.4 2l1.5-2h6.2l1.5 2a3 3 0 0 0 5.4-2l-.7-6.4A4 4 0 0 0 17.3 5z',
  happy: 'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z',
}
const playersLabel = (n) => `${n} Player${n > 1 ? 's' : ''}`

function Money({ value, onChange, error, label }) {
  return (
    <span className={`rc2-money${error ? ' is-bad' : ''}`} title={error || undefined}>
      <b>₹</b>
      <input inputMode="decimal" placeholder="—" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!error} />
    </span>
  )
}

/** Days down the side, one column per player. Used by Day Pricing and Happy Hours. */
function PriceGrid({ c, days, grid, errors, onCell, onRemovePlayer }) {
  const cols = Array.from({ length: c.draft.players }, (_, i) => i)
  return (
    <div className="rc2-grid-wrap">
      <table className="rc2-grid">
        <thead>
          <tr>
            <th>Day</th>
            {cols.map((i) => (
              <th key={i}>
                {playersLabel(i + 1)}
                {onRemovePlayer && i === cols.length - 1 && cols.length > 1 && (
                  <button type="button" className="rc2-col-x" aria-label={`Remove ${playersLabel(i + 1)}`} onClick={onRemovePlayer}><AdminIcon d={X} size={12} /></button>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.n} className={d.weekend ? 'is-weekend' : undefined}>
              <th scope="row">{d.short}</th>
              {cols.map((i) => (
                <td key={i}>
                  <Money label={`${d.short}, ${playersLabel(i + 1)}`} value={grid[d.n][i]} error={errors?.[`${d.n}-${i}`]} onChange={(v) => onCell(d.n, i, v)} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DayTab({ c, r, interval }) {
  const id = c.type.id
  return (
    <div className="rc2-pane">
      <div className="rc2-pane-head">
        <div>
          <h4>Day-wise Pricing</h4>
          <p className="adm-muted">Set pricing per {interval} min interval for each day</p>
        </div>
        <button type="button" className="rc2-add" onClick={() => r.addPlayer(id)} disabled={c.draft.players >= MAX_PLAYERS}>
          <AdminIcon d={PLUS} size={16} /> Add Player
        </button>
      </div>
      <p className="rc2-count">{c.draft.players} player{c.draft.players > 1 ? 's' : ''} configured</p>
      <button type="button" className="rc2-chip-btn" onClick={() => r.copyMonday(id)}>Copy Mon → All</button>
      <PriceGrid c={c} days={DAYS} grid={c.draft.prices} errors={c.errors.prices}
        onCell={(day, i, v) => r.setPrice(id, day, i, v)} onRemovePlayer={() => r.removePlayer(id)} />
    </div>
  )
}

function AccessoriesTab({ c, r }) {
  const id = c.type.id
  const list = c.draft.accessories
  return (
    <div className="rc2-pane">
      <div className="rc2-pane-head">
        <div>
          <h4>Accessories</h4>
          <p className="adm-muted">Add extra items like controllers or VR headsets</p>
        </div>
        <button type="button" className="rc2-add is-teal" onClick={() => r.addAccessory(id)}><AdminIcon d={PLUS} size={16} /> Add Accessory</button>
      </div>
      {list.length === 0 ? (
        <p className="rc2-empty">No accessories yet. Click “Add Accessory” to add one.</p>
      ) : (
        <div className="rc2-acc">
          <div className="rc2-acc-head"><span>Accessory Name</span><span>Billing</span><span>Price</span><span /></div>
          {list.map((a) => {
            const e = c.errors.accessories?.[a.key] || {}
            return (
              <div key={a.key} className="rc2-acc-row">
                <input aria-label="Accessory name" placeholder="e.g. Controller" maxLength={100} value={a.name} aria-invalid={!!e.name} title={e.name}
                  onChange={(ev) => r.updateAccessory(id, a.key, { name: ev.target.value })} />
                <select aria-label="Billing" value={a.billing} onChange={(ev) => r.updateAccessory(id, a.key, { billing: ev.target.value })}>
                  {BILLING.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                </select>
                <Money label="Accessory price" value={a.price} error={e.price} onChange={(v) => r.updateAccessory(id, a.key, { price: v })} />
                <button type="button" className="rc2-icon-btn" aria-label={`Remove ${a.name || 'accessory'}`} onClick={() => r.removeAccessory(id, a.key)}><AdminIcon d={TRASH} size={16} /></button>
              </div>
            )
          })}
          <p className="adm-muted rc2-note">Fixed Price is charged once per session. Per Interval is charged every billing interval.</p>
        </div>
      )}
    </div>
  )
}

function HappyTab({ c, r }) {
  const id = c.type.id
  const h = c.draft.happy
  const e = c.errors.happy || {}
  const days = DAYS.filter((d) => h.days.includes(d.n))
  return (
    <div className={`rc2-pane${h.enabled ? '' : ' is-off'}`}>
      <div className="rc2-pane-head">
        <div>
          <h4>Happy Hours Pricing</h4>
          <p className="adm-muted">Configure special pricing for specific hours &amp; days</p>
        </div>
        <label className="rc2-switch">
          <input type="checkbox" role="switch" checked={h.enabled} onChange={(ev) => r.setHappy(id, { enabled: ev.target.checked })} />
          <span aria-hidden="true" /> <b>{h.enabled ? 'ON' : 'OFF'}</b>
        </label>
      </div>
      <div className="rc2-time">
        <label><span>From</span><input type="time" value={h.start} onChange={(ev) => r.setHappy(id, { start: ev.target.value })} aria-invalid={!!e.time} /></label>
        <span aria-hidden="true">→</span>
        <label><span>To</span><input type="time" value={h.end} onChange={(ev) => r.setHappy(id, { end: ev.target.value })} aria-invalid={!!e.time} /></label>
      </div>
      {e.time && <small className="rc2-err">{e.time}</small>}
      <div>
        <p className="rc2-count">Select days</p>
        <div className="rc2-days">
          {DAYS.map((d) => (
            <button key={d.n} type="button" className={h.days.includes(d.n) ? 'is-on' : ''} aria-pressed={h.days.includes(d.n)} onClick={() => r.toggleHappyDay(id, d.n)}>{d.short}</button>
          ))}
        </div>
        {e.days && <small className="rc2-err">{e.days}</small>}
      </div>
      {days.length === 0 ? (
        <p className="rc2-empty">Select days above to configure happy hour pricing</p>
      ) : (
        <PriceGrid c={c} days={days} grid={h.prices} errors={e.prices} onCell={(day, i, v) => r.setHappyPrice(id, day, i, v)} />
      )}
      {!h.enabled && <p className="adm-muted rc2-note">Happy hours are OFF. Your settings are kept for when you turn them on.</p>}
    </div>
  )
}

const TABS = [
  { key: 'day', label: 'Day Pricing' },
  { key: 'accessories', label: 'Accessories', dot: (c) => c.draft.accessories.length > 0, dotClass: 'is-teal' },
  { key: 'happy', label: 'Happy Hours', dot: (c) => c.draft.happy.enabled, dotClass: 'is-green' },
]

function Card({ c, r }) {
  const { type, draft, errors, status } = c
  const id = type.id
  const bodyId = `rc-prices-${id}`
  const interval = /^\d+$/.test(draft.interval) && Number(draft.interval) > 0 ? draft.interval : type.billing_interval_min
  const tabErr = { day: !!errors.prices, accessories: !!errors.accessories, happy: !!errors.happy }
  // While a station of this type is in a session the card is view-only: tabs still switch, nothing else changes.
  const live = type.live_stations ?? []
  const locked = live.length > 0
  return (
    <article className={`adm-card rc2-card${locked ? ' is-locked' : ''}`}>
      {!locked && (
        <button type="button" className="rc2-trash" title="Clear prices" aria-label={`Clear prices for ${type.name}`} onClick={() => r.clearPrices(id)} disabled={status.saving}>
          <AdminIcon d={TRASH} size={16} />
        </button>
      )}
      {locked && (
        <p className="rc2-locked" role="status">
          <AdminIcon d={LOCK} size={16} />
          <span><strong>View only</strong> — {live.join(', ')} {live.length > 1 ? 'have' : 'has'} a session running. Finish or reset it on the Dashboard to change these prices.</span>
        </p>
      )}

      <div className="rc2-fields">
        <div className="adm-field">
          <span className="rc2-label">Game Type Name</span>
          <p className="rc2-name">{type.name}</p>
        </div>
        <label className="adm-field rc2-interval">
          <span className="rc2-label">Billing Interval (min)</span>
          <input type="number" min="1" max="1440" step="1" inputMode="numeric" value={draft.interval} onChange={(e) => r.setInterval(id, e.target.value)} aria-invalid={!!errors.interval} disabled={locked} />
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
        <div id={bodyId} className="rc2-tabs-box" hidden={!c.open}>
          <div className="rc2-tabs" role="tablist">
            {TABS.map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={c.tab === t.key} className={c.tab === t.key ? 'is-on' : ''} onClick={() => r.setTab(id, t.key)}>
                <AdminIcon d={ICON[t.key]} size={16} /> {t.label}
                {t.dot?.(c) && <i className={`rc2-dot ${t.dotClass}`} aria-hidden="true" />}
                {tabErr[t.key] && <i className="rc2-dot is-red" title="Has errors" />}
              </button>
            ))}
          </div>
          <fieldset className="rc2-lock" disabled={locked}>
            {c.tab === 'day' && <DayTab c={c} r={r} interval={interval} />}
            {c.tab === 'accessories' && <AccessoriesTab c={c} r={r} />}
            {c.tab === 'happy' && <HappyTab c={c} r={r} />}
          </fieldset>
        </div>
      </div>

      {status.error && <p className="adm-error" role="alert">{status.error}</p>}
      {!locked && <div className="rc2-actions">
        {status.done && !c.dirty && <span className="rc2-saved">✓ Saved</span>}
        {c.dirty && <button type="button" className="btn btn-ghost btn-sm" onClick={() => r.reset(id)} disabled={status.saving}>Undo changes</button>}
        <button type="button" className="btn btn-primary btn-sm" onClick={() => r.save(id)} disabled={!c.dirty || status.saving}>
          {status.saving ? 'Saving…' : 'Save'}
        </button>
      </div>}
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
      <p className="adm-muted">Game types come from your stations in <button type="button" className="rs-link" onClick={onOpenResources}>Manage Resources</button>.</p>
      {r.cards.map((c) => <Card key={c.type.id} c={c} r={r} />)}
    </div>
  )
}
