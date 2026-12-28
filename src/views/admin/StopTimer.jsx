// View: Dashboard stop timer — the switch above a station card and the popup that sets or adds minutes.
import { useState } from 'react'
import { STOP_PRESETS, formatLeft } from '../../models/admin/stationSession.js'
import { Modal } from './Modal.jsx'

const CLOCK = 'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z'

export function StopTimerSwitch({ st, c }) {
  const s = st.session
  const on = s?.stop_after_min != null
  const left = c.leftOf(st)
  return (
    <div className={`stp-bar${s ? '' : ' is-off'}`}>
      {on && left !== null && (
        <button type="button" className="stp-left" onClick={() => c.openAddTime(st)} title="Add time">{formatLeft(left)} left</button>
      )}
      <label className="rc2-switch" title={s ? '' : 'Start a session first'}>
        <small>Stop timer</small>
        <input type="checkbox" role="switch" checked={on} disabled={!s || c.isBusy(st)} aria-label={`Stop timer on ${st.name}`}
          onChange={() => (on ? c.clearStopLimit(st) : c.openStop(st))} />
        <span />
      </label>
    </div>
  )
}

function StopTimerForm({ d, c }) {
  const { st, mode } = d
  const [minutes, setMinutes] = useState('') // a preset or what's typed in Custom minutes
  const value = Number(minutes)
  const valid = Number.isInteger(value) && value >= 1 && value <= 1440
  const busy = c.isBusy(st)
  const add = mode === 'add'
  const submit = (e) => {
    e.preventDefault()
    if (!valid || busy) return
    if (add) c.addTime(st, value)
    else c.setStopLimit(st, value)
  }
  return (
    <Modal title={add ? 'Add time' : 'Stop timer'} icon={CLOCK} onClose={c.closeStop}
      footer={<>
        <button type="button" className="btn btn-ghost btn-sm" onClick={c.closeStop}>Cancel</button>
        <button type="submit" form="stp-form" className="btn btn-primary btn-sm" disabled={!valid || busy}>{busy ? 'Saving…' : add ? 'Add' : 'Set'}</button>
      </>}>
      <form id="stp-form" className="adm-modal-body stp-form" onSubmit={submit} noValidate>
        <p className="adm-muted">{add ? `Minutes to add to ${st.name}.` : 'Select or enter minutes. Timer will stop and announce when reached.'}</p>
        <div className="stp-presets" role="group" aria-label="Minutes">
          {STOP_PRESETS.map((m) => (
            <button key={m} type="button" className={value === m ? 'is-on' : ''} aria-pressed={value === m} onClick={() => setMinutes(String(m))}>{m} min</button>
          ))}
        </div>
        <label className="adm-field">
          <span>Custom minutes</span>
          <input type="number" min="1" max="1440" step="1" inputMode="numeric" placeholder="e.g. 45" value={minutes}
            onChange={(e) => setMinutes(e.target.value)} aria-invalid={minutes !== '' && !valid} />
          {minutes !== '' && !valid && <small className="cu-err">Enter whole minutes from 1 to 1440.</small>}
        </label>
        {c.errorOf(st) && <p className="adm-error" role="alert">{c.errorOf(st)}</p>}
      </form>
    </Modal>
  )
}

export function StopTimerDialog({ c }) {
  const d = c.stopDialog
  return d ? <StopTimerForm key={`${d.st.id}-${d.mode}`} d={d} c={c} /> : null
}

/** Banner inside the card: amber in the last minute, red with Add time / Done when time is up. */
export function StopTimerBanner({ st, c }) {
  const state = c.stopStateOf(st)
  if (state === 'warning') return <p className="stp-banner is-warn" role="status">Session ending in {formatLeft(c.leftOf(st))}</p>
  if (state !== 'up') return null
  return (
    <div className="stp-banner is-up" role="alert">
      <strong>Time up</strong>
      <span>
        <button type="button" className="btn btn-sm stp-add" disabled={c.isBusy(st)} onClick={() => c.openAddTime(st)}>Add time</button>
        <button type="button" className="btn btn-sm stp-done" disabled={c.isBusy(st)} onClick={() => c.finish(st)}>Done</button>
      </span>
    </div>
  )
}
