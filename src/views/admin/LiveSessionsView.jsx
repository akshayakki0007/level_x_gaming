// View: Live Session View (admin) — one QR code per station. Customers scan it to see their session's timer and cost.
import { useLiveViewController } from '../../controllers/admin/useLiveViewController.js'
import { qrFileName } from '../../models/admin/liveLinks.js'
import { groupByType } from '../../models/admin/stationSession.js'
import { AdminIcon } from './AdminIcon.jsx'

const EXTERNAL = 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3'
const DOWNLOAD = 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3'
const REFRESH = 'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15'
const INFO = 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01'

function QrCard({ st, v }) {
  const src = v.qrOf(st)
  const busy = v.isBusy(st)
  return (
    <article className={`lv-card${st.enabled ? '' : ' is-off'}`}>
      <header className="lv-head">
        <h3>{st.name}{st.in_session && <span className="lv-live" title="A session is running">Live</span>}</h3>
        <label className="lv-switch" title={st.enabled ? 'Switch off this QR code' : 'Switch on this QR code'}>
          <input type="checkbox" checked={st.enabled} disabled={busy} onChange={() => v.toggle(st)} aria-label={`Live view for ${st.name}`} />
          <span aria-hidden="true" />
        </label>
      </header>
      <div className="lv-qr">
        {src ? <img src={src} alt={`QR code for ${st.name}`} width="160" height="160" /> : <span className="adm-muted">Drawing…</span>}
        {!st.enabled && <span className="lv-off-badge">Switched off</span>}
      </div>
      <div className="lv-actions">
        <a className="btn btn-ghost btn-sm" href={v.urlOf(st)} target="_blank" rel="noreferrer"><AdminIcon d={EXTERNAL} size={14} /> Open</a>
        <a className={`btn btn-ghost btn-sm${src ? '' : ' is-disabled'}`} href={src ?? undefined} download={qrFileName(st.name)} aria-disabled={!src}>
          <AdminIcon d={DOWNLOAD} size={14} /> Download
        </a>
      </div>
      <button type="button" className="lv-new" disabled={busy} onClick={() => v.regenerate(st)}>New QR code</button>
      {v.errorOf(st) && <p className="adm-error" role="alert">{v.errorOf(st)}</p>}
    </article>
  )
}

export function LiveSessionsView({ onOpenResources }) {
  const v = useLiveViewController()

  if (v.loading) return <p className="adm-muted">Loading QR codes…</p>
  if (v.error && !v.stations.length) {
    return (
      <section className="adm-card">
        <p className="adm-error" role="alert">{v.error}</p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={v.reload}>Try again</button>
      </section>
    )
  }

  return (
    <div className="lv-page">
      <details className="adm-card lv-help">
        <summary><AdminIcon d={INFO} size={16} /> <span>How it works</span></summary>
        <ol>
          <li>Download each station’s QR code and stick it on or next to that station.</li>
          <li>A customer scans it with their phone camera. No app or login needed.</li>
          <li>They see their live timer, players, rate and cost so far. It updates by itself.</li>
          <li>Switch a QR code off to stop its page working, or make a new one if a printed code was copied.</li>
        </ol>
      </details>

      <section className="adm-card lv-panel">
        <div className="lv-panel-head">
          <div>
            <h2>Station QR codes</h2>
            <p className="adm-muted">One per station. Customer names and phone numbers are never shown.</p>
          </div>
          <span className="adm-muted">{v.stations.length} station{v.stations.length === 1 ? '' : 's'}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={v.reload} aria-label="Reload"><AdminIcon d={REFRESH} size={14} /></button>
        </div>
        {v.error && <p className="adm-error" role="alert">{v.error}</p>}
        {!v.stations.length ? (
          <p className="adm-muted">No stations yet. Add them in{' '}
            <button type="button" className="rs-link" onClick={onOpenResources}>Manage Resources</button> first.</p>
        ) : groupByType(v.stations).map((g) => (
          <div key={g.type.id} className="lv-group">
            <h3 className="st-group-head">{g.type.name}<small>{g.stations.length} station{g.stations.length > 1 ? 's' : ''}</small></h3>
            <div className="lv-grid">{g.stations.map((st) => <QrCard key={st.id} st={st} v={v} />)}</div>
          </div>
        ))}
      </section>
    </div>
  )
}
