// View: Dashboard — one card per station with its live timer, controls, players, accessories, snacks and cost,
// and the Billing panel beside them.
import { useState } from 'react'
import { useCustomerBox } from '../../controllers/admin/useCustomerBox.js'
import { useGameBox } from '../../controllers/admin/useGameBox.js'
import { useBillingController } from '../../controllers/admin/useBillingController.js'
import { useStationsController } from '../../controllers/admin/useStationsController.js'
import {
  accessoryQty, formatClock, formatMoney, formatTime, groupByType, intervalLabel, playedSeconds, rateFor, sessionCost,
} from '../../models/admin/stationSession.js'
import { AdminIcon } from './AdminIcon.jsx'
import { BillingPanel } from './BillingPanel.jsx'
import { StopTimerBanner, StopTimerDialog, StopTimerSwitch } from './StopTimer.jsx'
import { EditTimerButton, EditTimerDialog } from './EditTimer.jsx'

const USERS = 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75'
const PAD = 'M6 11h4M8 9v4M15 12h.01M18 10h.01M17.3 5H6.7a4 4 0 0 0-4 3.6L2 15a3 3 0 0 0 5.4 2l1.5-2h6.2l1.5 2a3 3 0 0 0 5.4-2l-.7-6.4A4 4 0 0 0 17.3 5z'
const SNACK = 'M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4zM6 1v3M10 1v3M14 1v3'
const DISC = 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'
const CARET = 'M6 9l6 6 6-6'
const USER = 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'

function Section({ icon, title, extra, children }) {
  return (
    <details className="st-sec" open>
      <summary>
        <AdminIcon d={icon} size={16} /> <span>{title}</span>{extra && <em>{extra}</em>}
        <span className="st-caret"><AdminIcon d={CARET} size={14} /></span>
      </summary>
      <div className="st-sec-body">{children}</div>
    </details>
  )
}

function PlayersPicker({ st, c, players }) {
  const max = st.type.max_players
  return (
    <select className="st-select" aria-label={`Players on ${st.name}`} value={players} onChange={(e) => c.setPlayers(st, Number(e.target.value))}>
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => {
        const price = rateFor(st.type.rates, n)
        return <option key={n} value={n}>{n} Player{n > 1 ? 's' : ''} selected{price === null ? ' (no price set)' : ''}</option>
      })}
    </select>
  )
}

function Accessories({ st, c }) {
  if (!st.type.accessories.length) return <p className="st-empty">No accessories configured</p>
  return (
    <ul className="st-acc">
      {st.type.accessories.map((a) => {
        const qty = accessoryQty(st.session, a.id)
        return (
          <li key={a.id} className={qty ? 'is-on' : ''}>
            <span className="st-acc-name">{a.name}<small>{formatMoney(a.price)}{a.billing === 'per_interval' ? intervalLabel(st.type.billing_interval_min) : ' once'}</small></span>
            <span className="st-qty">
              <button type="button" aria-label={`One less ${a.name}`} disabled={!qty} onClick={() => c.setAccessoryQty(st, a, qty - 1)}>−</button>
              <b>{qty}</b>
              <button type="button" aria-label={`One more ${a.name}`} disabled={qty >= 20} onClick={() => c.setAccessoryQty(st, a, qty + 1)}>+</button>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function GameBox({ st, c }) {
  const g = useGameBox(st.session, st.type.games ?? [], (name) => c.saveGame(st, name))
  return (
    <div className="st-cust-body st-game">
      <div className="st-cust-name">
        <input value={g.value} maxLength={100} placeholder="Game being played (optional)" aria-label={`Game on ${st.name}`} autoComplete="off"
          onChange={(e) => g.setValue(e.target.value)} onBlur={() => { g.blur(); g.closeSuggestions() }} />
        {g.suggestions.length > 0 && (
          <ul className="st-suggest" role="listbox" aria-label="Matching games">
            {g.suggestions.map((name) => (
              <li key={name} role="option" aria-selected="false">
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => g.pick(name)}>{name}</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function CustomerBox({ st, c }) {
  const s = st.session
  const b = useCustomerBox(s, (fields) => c.saveCustomer(st, fields))
  const id = `st-cust-${st.id}`
  const title = [s.customer_name, s.customer_phone].filter(Boolean).join(' · ') || 'Enter Customer Details (Optional)'
  return (
    <div className={`st-cust${b.open ? ' is-open' : ''}`}>
      <button type="button" className="st-cust-head" aria-expanded={b.open} aria-controls={id} onClick={b.toggle}>
        <span className="st-caret"><AdminIcon d={CARET} size={14} /></span>
        <AdminIcon d={USER} size={14} /> <span>{title}</span>
      </button>
      <div id={id} className="st-cust-body" hidden={!b.open}>
        <div className="st-cust-name">
          <input value={b.name} maxLength={100} placeholder="Customer name" aria-label={`Customer name on ${st.name}`} autoComplete="off"
            onChange={(e) => b.setName(e.target.value)} onBlur={() => { b.blurName(); b.closeSuggestions() }} />
          {b.suggestions.length > 0 && (
            <ul className="st-suggest" role="listbox" aria-label="Matching customers">
              {b.suggestions.map((x) => (
                <li key={x.id} role="option" aria-selected="false">
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => b.pick(x)}>{x.name} <small>{x.phone}</small></button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <input value={b.phone} inputMode="numeric" placeholder="10-digit mobile number" aria-label={`Customer mobile on ${st.name}`} autoComplete="off"
          aria-invalid={b.phoneInvalid} onChange={(e) => b.setPhone(e.target.value)} onBlur={b.blurPhone} />
        {b.phoneInvalid && <small className="st-error">Enter a 10-digit mobile number.</small>}
        <input value={b.note} maxLength={500} placeholder="Add note" aria-label={`Note for ${st.name}`} onChange={(e) => b.setNote(e.target.value)} onBlur={b.blurNote} />
      </div>
    </div>
  )
}

function StationCard({ st, c }) {
  const s = st.session
  const busy = c.isBusy(st)
  const open = c.isOpen(st)
  const players = c.playersOf(st)
  const rate = s ? s.rate : rateFor(st.type.rates, players)
  const cost = sessionCost(s, c.now)
  const state = s ? s.status : 'idle'
  const detailsId = `st-details-${st.id}`

  return (
    <div className="st-cell">
    <StopTimerSwitch st={st} c={c} />
    <article className={`st-card is-${state}`}>
      <header className="st-head">
        <span className="st-dot" aria-hidden="true" />
        <div>
          <h3>{st.name} - {st.type.name}</h3>
          {s && <small>Start: {formatTime(s.started_at)}{s.status === 'paused' && ' · Paused'}{s.is_happy_hour && ' · Happy hour'}</small>}
        </div>
      </header>

      <div className="st-timer-wrap">
        <div className="st-timer" role="timer" aria-label={`${st.name} time played`}>{formatClock(playedSeconds(s, c.now))}</div>
        <EditTimerButton st={st} c={c} />
      </div>

      <StopTimerBanner st={st} c={c} />

      <div className="st-controls">
        <button type="button" className="st-btn st-start" disabled={!!s || busy} onClick={() => c.start(st)}>Start</button>
        {s?.status === 'paused'
          ? <button type="button" className="st-btn st-pause" disabled={busy} onClick={() => c.resume(st)}>Resume</button>
          : <button type="button" className="st-btn st-pause" disabled={!s || busy} onClick={() => c.pause(st)}>Pause</button>}
        <button type="button" className="st-btn st-done" disabled={!s || busy} onClick={() => c.finish(st)}>Done</button>
        <button type="button" className="st-btn st-reset" disabled={!s || busy} onClick={() => c.reset(st)}>Reset</button>
      </div>

      <button type="button" className="st-toggle" aria-expanded={open} aria-controls={detailsId} onClick={() => c.toggleOpen(st)}>
        <AdminIcon d={USERS} size={14} /> <span>{players}P</span>
        <em>• {open ? 'Hide' : 'Details'}</em>
      </button>

      <div id={detailsId} className="st-details" hidden={!open}>
        <Section icon={USERS} title="Players" extra={`${players}P - ${rate === null ? 'no price set' : formatMoney(rate) + intervalLabel(st.type.billing_interval_min)}`}>
          <PlayersPicker st={st} c={c} players={players} />
        </Section>
        {s && (
          <>
            <Section icon={PAD} title="Accessories"><Accessories st={st} c={c} /></Section>
            <Section icon={SNACK} title="Snacks"><p className="st-empty"><i>No active snacks</i></p></Section>
            <Section icon={DISC} title="Game" extra={s.game_name}><GameBox key={`g${s.id}`} st={st} c={c} /></Section>
          </>
        )}
      </div>

      {c.errorOf(st) && <p className="st-error" role="alert">{c.errorOf(st)}</p>}

      <footer className="st-cost">
        <span>Cost:</span>
        <strong>{formatMoney(cost.total)}</strong>
      </footer>
    </article>
    {s && <CustomerBox key={s.id} st={st} c={c} />}
    </div>
  )
}

export function StationsView({ onOpenResources }) {
  const [finished, setFinished] = useState(0) // bumps when a session ends, so Billing reloads
  const c = useStationsController({ onFinished: () => setFinished((n) => n + 1) })
  const b = useBillingController({ onStationsChanged: c.reload, refreshKey: finished })

  if (c.loading) return <p className="adm-muted">Loading stations…</p>
  if (c.loadError && !c.stations.length) {
    return (
      <section className="adm-card">
        <p className="adm-error" role="alert">{c.loadError}</p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={c.reload}>Try again</button>
      </section>
    )
  }
  if (!c.stations.length) {
    return (
      <section className="adm-card adm-soon">
        <h2>No stations yet</h2>
        <p className="adm-muted">Add your PS5s, PS4s and simulators in{' '}
          <button type="button" className="rs-link" onClick={onOpenResources}>Manage Resources</button>, then start sessions here.</p>
      </section>
    )
  }
  return (
    <div className="st-layout">
      <div className="st-main">
        {c.loadError && <p className="adm-error" role="alert">{c.loadError} Timers may be out of date.</p>}
        {groupByType(c.stations).map((g) => (
          <section key={g.type.id} className="st-group" aria-labelledby={`st-group-${g.type.id}`}>
            <h2 className="st-group-head" id={`st-group-${g.type.id}`}>
              {g.type.name}
              <small>{g.stations.length} station{g.stations.length > 1 ? 's' : ''} · {g.active} in use</small>
            </h2>
            <div className="st-grid">
              {g.stations.map((st) => <StationCard key={st.id} st={st} c={c} />)}
            </div>
          </section>
        ))}
      </div>
      <BillingPanel b={b} />
      <StopTimerDialog c={c} />
      <EditTimerDialog c={c} />
    </div>
  )
}
