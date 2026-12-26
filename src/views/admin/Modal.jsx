// View: modal dialog (native <dialog>: focus stays inside, Esc closes).
import { useEffect, useRef } from 'react'
import { AdminIcon } from './AdminIcon.jsx'

const X = 'M18 6 6 18M6 6l12 12'

export function Modal({ title, icon, onClose, children, footer, wide = false }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => { if (d?.open) d.close() }
  }, [])
  return (
    <dialog ref={ref} className={`adm-modal${wide ? ' is-wide' : ''}`} aria-labelledby="adm-modal-title"
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => { if (e.target === ref.current) onClose() }}>
      <div className="adm-modal-box">
        <header className="adm-modal-head">
          {icon && <AdminIcon d={icon} size={20} />}
          <h2 id="adm-modal-title">{title}</h2>
          <button type="button" className="adm-modal-x" aria-label="Close" onClick={onClose}><AdminIcon d={X} size={18} /></button>
        </header>
        {children}
        {footer && <footer className="adm-modal-foot">{footer}</footer>}
      </div>
    </dialog>
  )
}
