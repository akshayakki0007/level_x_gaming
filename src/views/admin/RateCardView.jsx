// View: Rate Card — tick the game types the shop offers, then set each one's prices.
import { useState } from 'react'
import { useRateCardController } from '../../controllers/admin/useRateCardController.js'
import { AdminIcon } from './AdminIcon.jsx'

const I = {
  list: 'M4 6h16M4 12h10M4 18h7',
  search: 'M21 21l-4.3-4.3M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z',
  stack: 'M4 11h16v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM6 11V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4M4 15h16',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6',
  chevron: 'M6 9l6 6 6-6',
  plus: 'M12 5v14M5 12h14',
  x: 'M18 6 6 18M6 6l12 12',
}

const playerLabel = (n) => `${n} ${n === 1 ? 'Player' : 'Players'}`

function Available({ rc }) {
  return (
    <section className="adm-card rc-panel">
      <header className="rc-head">
        <span className="rc-head-icon"><AdminIcon d={I.list} /></span>
        <h2>Available Game Types</h2>
        <span className="rc-badge">{rc.activeCount} Active</span>
        <label className="rc-search">
          <AdminIcon d={I.search} size={16} />
          <input type="search" placeholder="Find game types..." value={rc.query} onChange={(e) => rc.setQuery(e.target.value)} aria-label="Find game types" />
        </label>
      </header>
      <div className="rc-types">
        {rc.filtered.map((t) => (
          <label key={t.id} className={`rc-type${t.is_active ? ' is-on' : ''}${rc.isBusy(t.id) ? ' is-busy' : ''}`}>
            <input type="checkbox" checked={t.is_active} disabled={rc.isBusy(t.id)} onChange={() => rc.toggle(t.id)} />
            <span>{t.name}</span>
          </label>
        ))}
        {!rc.filtered.length && <p className="adm-muted rc-empty">No game types match “{rc.query}”.</p>}
      </div>
      {rc.toggleError && <p className="adm-error rc-msg" role="alert">{rc.toggleError}</p>}
    </section>
  )
}

function FixedPrices({ c }) {
  return (
    <div className="rc-fixed">
      {c.players.map((n) => (
        <label key={n} className="rc-field">
          <span>{playerLabel(n)}</span>
          <span className="rc-money">
            <em>₹</em>
            <input type="number" min="0" step="any" inputMode="decimal" placeholder="—" value={c.fixed[n] ?? ''} onChange={(e) => c.setFixed(n, e.target.value)} />
          </span>
        </label>
      ))}
    </div>
  )
}

function CustomPrices({ c }) {
  const rows = c.draft.rows
  return (
    <div className="rc-custom">
      <div className="rc-table-wrap">
        <table className="rc-table">
          <thead>
            <tr>
              <th>Duration (min)</th>
              {c.players.map((n) => <th key={n}>{playerLabel(n)}</th>)}
              <th aria-label="Remove" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td>
                  <input type="number" min="1" max="1440" aria-label="Duration in minutes" value={r.duration_min} onChange={(e) => c.setDuration(r.key, e.target.value === '' ? '' : Number(e.target.value))} />
                </td>
                {c.players.map((n) => (
                  <td key={n}>
                    <span className="rc-money">
                      <em>₹</em>
                      <input type="number" min="0" step="any" inputMode="decimal" placeholder="—" aria-label={`${r.duration_min} min, ${playerLabel(n)}`} value={r.prices[n] ?? ''} onChange={(e) => c.setCell(r.key, n, e.target.value)} />
                    </span>
                  </td>
                ))}
                <td>
                  <button type="button" className="rc-icon-btn" aria-label={`Remove ${r.duration_min} min`} onClick={() => c.removeRow(r.key)}>
                    <AdminIcon d={I.x} size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && <p className="adm-muted rc-empty">No price packages yet.</p>}
      <button type="button" className="btn btn-ghost btn-sm rc-add" onClick={c.addRow}>
        <AdminIcon d={I.plus} size={16} /> Add duration
      </button>
    </div>
  )
}

function GameTypeCard({ c }) {
  const [open, setOpen] = useState(true)
  const d = c.draft
  const fixed = d.pricing_mode === 'fixed'
  const panelId = `rc-prices-${c.type.id}`

  return (
    <article className="rc-card">
      <div className="rc-card-top">
        <div className="rc-mode" role="radiogroup" aria-label="Pricing type">
          {[['fixed', 'Fixed Pricing'], ['custom', 'Custom Pricing']].map(([value, label]) => (
            <label key={value} className={d.pricing_mode === value ? 'is-on' : ''}>
              <input type="radio" name={`mode-${c.type.id}`} value={value} checked={d.pricing_mode === value} onChange={() => c.edit({ pricing_mode: value })} />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <button type="button" className="rc-icon-btn" aria-label={`Remove ${c.type.name}`} title="Remove from rate card" disabled={c.toggling} onClick={c.remove}>
          <AdminIcon d={I.trash} size={16} />
        </button>
      </div>

      <div className="rc-fields">
        <label className="rc-field rc-grow">
          <span>Game Type Name</span>
          <input type="text" maxLength={60} value={d.name} onChange={(e) => c.edit({ name: e.target.value })} />
        </label>
        <label className="rc-field">
          <span>Billing Interval (min)</span>
          <input type="number" min="1" max="1440" value={d.billing_interval_min} onChange={(e) => c.edit({ billing_interval_min: e.target.value === '' ? '' : Number(e.target.value) })} />
        </label>
        <label className="rc-field">
          <span>Max Players</span>
          <input type="number" min="1" max="10" value={d.max_players} onChange={(e) => c.edit({ max_players: e.target.value === '' ? '' : Number(e.target.value) })} />
        </label>
      </div>

      <button type="button" className={`rc-toggle${open ? ' is-open' : ''}`} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((o) => !o)}>
        <AdminIcon d={I.chevron} size={16} />
        <span>
          <strong>{fixed ? 'Fixed Pricing · Prices & Settings' : 'Custom Pricing · Price Packages'}</strong>
          <small>{fixed ? `The same rate for every ${d.billing_interval_min || '—'} min played. Most shops use this.` : 'Set a price for each play time and number of players.'}</small>
        </span>
      </button>
      <div id={panelId} className="rc-prices" hidden={!open}>
        {fixed ? <FixedPrices c={c} /> : <CustomPrices c={c} />}
      </div>

      <footer className="rc-card-foot">
        {c.error ? <p className="adm-error" role="alert">{c.error}</p>
          : <span className={`rc-state${c.saved && !c.dirty ? ' is-saved' : ''}`} aria-live="polite">{c.dirty ? 'Unsaved changes' : c.saved ? 'Saved' : ''}</span>}
        <button type="button" className="btn btn-primary btn-sm" disabled={!c.dirty || c.saving} onClick={c.save}>
          {c.saving ? 'Saving…' : 'Save'}
        </button>
      </footer>
    </article>
  )
}

export function RateCardView({ onNavigate }) {
  const rc = useRateCardController()

  if (rc.loading) return <section className="adm-card adm-muted">Loading rate card…</section>
  if (rc.loadError) {
    return (
      <section className="adm-card rc-load-error">
        <p className="adm-error" role="alert">{rc.loadError}</p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={rc.reload}>Try again</button>
      </section>
    )
  }

  return (
    <div className="rc">
      <Available rc={rc} />
      <section className="adm-card rc-panel">
        <header className="rc-head">
          <span className="rc-head-icon"><AdminIcon d={I.stack} /></span>
          <h2>Added Game Types</h2>
          <span className="rc-badge">{rc.cards.length} Configured</span>
          <button type="button" className="btn btn-ghost btn-sm rc-head-btn" onClick={() => onNavigate('resources')}>
            <AdminIcon d={I.stack} size={16} /> Manage Resources
          </button>
        </header>
        <div className="rc-cards">
          {rc.cards.map((c) => <GameTypeCard key={c.type.id} c={c} />)}
          {!rc.cards.length && <p className="adm-muted rc-empty">Tick a game type above to set its prices.</p>}
        </div>
      </section>
    </div>
  )
}
