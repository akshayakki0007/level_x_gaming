// View: draws the confirm / message dialog asked for through models/admin/dialogs.js.
// Native <dialog>: focus stays inside, Esc cancels. The safe button (Cancel) gets focus first for dangerous actions.
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { answer, getDialog, subscribe } from '../../models/admin/dialogs.js'
import { AdminIcon } from './AdminIcon.jsx'

const ICONS = {
  danger: 'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6',
  warning: 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01',
  primary: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9 12l2 2 4-4',
  error: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM15 9l-6 6M9 9l6 6',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01',
}

function Dialog({ d }) {
  const ref = useRef(null)
  const cancelRef = useRef(null)
  const okRef = useRef(null)
  const isConfirm = d.kind === 'confirm'

  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
    // Dangerous actions focus Cancel, so a stray Enter doesn't delete anything.
    ;(isConfirm && d.tone === 'danger' ? cancelRef : okRef).current?.focus()
    return () => { if (el?.open) el.close() }
  }, [d, isConfirm])

  return (
    <dialog ref={ref} className={`adm-confirm is-${d.tone}`} aria-labelledby="adm-confirm-title" aria-describedby="adm-confirm-msg"
      onCancel={(e) => { e.preventDefault(); answer(false) }}
      onClick={(e) => { if (e.target === ref.current) answer(false) }}>
      <div className="adm-confirm-box">
        <span className="adm-confirm-icon" aria-hidden="true"><AdminIcon d={ICONS[d.tone] ?? ICONS.info} size={26} /></span>
        <h2 id="adm-confirm-title">{d.title}</h2>
        {d.message && <p id="adm-confirm-msg">{d.message}</p>}
        {d.details.length > 0 && (
          <dl className="adm-confirm-details">
            {d.details.map((row) => (
              <div key={row.label} className={row.strong ? 'is-strong' : ''}><dt>{row.label}</dt><dd>{row.value}</dd></div>
            ))}
          </dl>
        )}
        <div className="adm-confirm-actions">
          {isConfirm && <button ref={cancelRef} type="button" className="btn btn-ghost" onClick={() => answer(false)}>{d.cancelLabel}</button>}
          <button ref={okRef} type="button" className={`btn adm-confirm-ok is-${d.tone}`} onClick={() => answer(true)}>{d.confirmLabel}</button>
        </div>
      </div>
    </dialog>
  )
}

export function DialogHost() {
  const d = useSyncExternalStore(subscribe, getDialog)
  // A new key per dialog, so each one opens fresh.
  return d ? <Dialog key={`${d.kind}:${d.title}:${d.message}`} d={d} /> : null
}
