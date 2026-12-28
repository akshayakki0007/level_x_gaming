// View: Dashboard "Edit timer" — the pencil on a station's timer and the HH : MM : SS popup.
import { useState } from 'react'
import { joinHms, playedSeconds, splitHms } from '../../models/admin/stationSession.js'
import { AdminIcon } from './AdminIcon.jsx'
import { Modal } from './Modal.jsx'

const PENCIL = 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'

export function EditTimerButton({ st, c }) {
  if (!st.session) return null
  return (
    <button type="button" className="et-edit" aria-label={`Edit timer on ${st.name}`} title="Edit timer"
      disabled={c.isBusy(st)} onClick={() => c.openTimerEdit(st)}>
      <AdminIcon d={PENCIL} size={14} />
    </button>
  )
}

const BOXES = [['h', 'HH', 23], ['m', 'MM', 59], ['s', 'SS', 59]]

function EditTimerForm({ st, c }) {
  // The time played when the popup opened; staff change it from there.
  const [hms, setHms] = useState(() => splitHms(playedSeconds(st.session, c.now)))
  const seconds = joinHms(hms)
  const busy = c.isBusy(st)
  const submit = (e) => {
    e.preventDefault()
    if (seconds !== null && !busy) c.saveTimer(st, seconds)
  }
  return (
    <Modal title={`Edit timer — ${st.name}`} onClose={c.closeTimerEdit}
      footer={<>
        <button type="button" className="btn btn-ghost btn-sm" onClick={c.closeTimerEdit}>Cancel</button>
        <button type="submit" form="et-form" className="btn btn-primary btn-sm" disabled={seconds === null || busy}>{busy ? 'Saving…' : 'Update timer'}</button>
      </>}>
      <form id="et-form" className="adm-modal-body et-form" onSubmit={submit} noValidate>
        <p className="adm-muted">Set the elapsed time for this session.</p>
        <div className="et-boxes">
          {BOXES.map(([key, label, max], i) => (
            <span key={key} className="et-box-wrap">
              {i > 0 && <b aria-hidden="true">:</b>}
              <label className="et-box">
                <small>{label}</small>
                <input type="number" min="0" max={max} step="1" inputMode="numeric" value={hms[key]} autoFocus={i === 0}
                  aria-label={{ h: 'Hours', m: 'Minutes', s: 'Seconds' }[key]}
                  onChange={(e) => setHms((v) => ({ ...v, [key]: e.target.value }))}
                  onBlur={(e) => { if (/^\d$/.test(e.target.value)) setHms((v) => ({ ...v, [key]: `0${e.target.value}` })) }} />
              </label>
            </span>
          ))}
        </div>
        {seconds === null && <p className="cu-err">Hours 0–23, minutes and seconds 0–59.</p>}
        {c.errorOf(st) && <p className="adm-error" role="alert">{c.errorOf(st)}</p>}
      </form>
    </Modal>
  )
}

export function EditTimerDialog({ c }) {
  const st = c.timerEditOf()
  return st ? <EditTimerForm key={st.session.id} st={st} c={c} /> : null
}
