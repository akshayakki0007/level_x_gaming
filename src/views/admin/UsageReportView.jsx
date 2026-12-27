// View: Reports → System Usage — period picker, four figures and the session log (station, game type, start, end, duration, status).
import { useUsageReportController } from '../../controllers/admin/useUsageReportController.js'
import { fmtAvg, fmtClock, fmtHours, fmtPeak, fmtTime, periodLabel, statusLabel } from '../../models/admin/usageReport.js'
import { AdminIcon } from './AdminIcon.jsx'

const I = {
  left: 'M15 18l-6-6 6-6',
  right: 'M9 18l6-6-6-6',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15',
  download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
  clock: 'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z',
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  timer: 'M10 2h4M12 14l3-3M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16z',
  bolt: 'M13 2 3 14h9l-1 8 10-12h-9z',
  station: 'M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 20h8M12 16v4M10 8l4 2-4 2z',
  pad: 'M6 11h4M8 9v4M15 12h.01M18 10h.01M17.3 5H6.7a4 4 0 0 0-4 3.6L2 15a3 3 0 0 0 5.4 2l1.5-2h6.2l1.5 2a3 3 0 0 0 5.4-2l-.7-6.4A4 4 0 0 0 17.3 5z',
}

const MODES = [['date', 'Date'], ['month', 'Month'], ['range', 'Range']]

function PeriodPicker({ r }) {
  if (r.mode === 'range') {
    return (
      <div className="ur-range">
        <input type="date" value={r.range.from} max={r.range.to || undefined} onChange={(e) => r.setRangeFrom(e.target.value)} aria-label="From date" />
        <span className="adm-muted">to</span>
        <input type="date" value={r.range.to} min={r.range.from || undefined} onChange={(e) => r.setRangeTo(e.target.value)} aria-label="To date" />
      </div>
    )
  }
  const unit = r.mode === 'month' ? 'month' : 'day'
  return (
    <div className="ur-step">
      <button type="button" className="ur-arrow" onClick={r.prev} aria-label={`Previous ${unit}`}><AdminIcon d={I.left} size={18} /></button>
      {r.mode === 'month'
        ? <input type="month" value={r.day.slice(0, 7)} onChange={(e) => r.setMonth(e.target.value)} aria-label="Month" />
        : <input type="date" value={r.day} onChange={(e) => r.setDay(e.target.value)} aria-label="Date" />}
      <button type="button" className="ur-arrow" onClick={r.next} aria-label={`Next ${unit}`}><AdminIcon d={I.right} size={18} /></button>
    </div>
  )
}

export function UsageReportView() {
  const r = useUsageReportController()
  const s = r.data?.summary
  const rows = r.data?.rows ?? []

  return (
    <div className="ur">
      <section className="adm-card ur-bar">
        <PeriodPicker r={r} />
        <button type="button" className="btn btn-ghost btn-xs ur-today" onClick={r.today}>Today</button>
        <div className="ur-modes" role="group" aria-label="Report period">
          {MODES.map(([k, label]) => (
            <button key={k} type="button" className={r.mode === k ? 'is-on' : ''} aria-pressed={r.mode === k} onClick={() => r.setMode(k)}>{label}</button>
          ))}
        </div>
        <div className="ur-tools">
          <button type="button" className="btn btn-ghost btn-sm" onClick={r.refresh} disabled={r.loading}>
            <AdminIcon d={I.refresh} size={16} /> {r.loading ? 'Loading…' : 'Refresh'}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={r.exportCsv} disabled={!rows.length}>
            <AdminIcon d={I.download} size={16} /> Export
          </button>
        </div>
      </section>

      {r.error && <p className="adm-error" role="alert">{r.error}</p>}

      <section className="adm-card ur-stats" aria-busy={r.loading}>
        <div><span><AdminIcon d={I.clock} size={15} /> Total playtime</span><strong>{s ? fmtHours(s.played_seconds) : '—'}</strong></div>
        <div><span className="is-green"><AdminIcon d={I.users} size={15} /> Total sessions</span><strong>{s ? s.sessions : '—'} {r.data && <small>of {r.data.stations} station{r.data.stations === 1 ? '' : 's'}</small>}</strong></div>
        <div><span className="is-gold"><AdminIcon d={I.timer} size={15} /> Avg duration</span><strong>{s ? fmtAvg(s.avg_seconds) : '—'} {s?.avg_seconds > 0 && <small>per session</small>}</strong></div>
        <div><span className="is-red"><AdminIcon d={I.bolt} size={15} /> Peak hour</span><strong>{s ? fmtPeak(s.peak) : '—'} {s?.peak && <small>{(s.peak.seconds / 3600).toFixed(2)} hrs used</small>}</strong></div>
      </section>

      <section className="adm-card cu-list">
        <header className="cu-list-head">
          <h2>Session log <small className="adm-muted">{periodLabel(r.period)}</small></h2>
          <span className="adm-muted">{rows.length} record{rows.length === 1 ? '' : 's'}</span>
        </header>
        {!r.data && r.loading ? (
          <p className="cu-empty adm-muted">Loading sessions…</p>
        ) : rows.length === 0 ? (
          <p className="cu-empty adm-muted">No sessions in this period.</p>
        ) : (
          <div className="cu-table-wrap">
            <table className="cu-table ur-table">
              <thead>
                <tr>
                  {r.mode !== 'date' && <th>Date</th>}
                  <th>Station</th><th>Game Type</th><th>Start Time</th><th>End Time</th><th>Duration</th><th className="is-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    {r.mode !== 'date' && <td className="adm-muted">{periodLabel({ from: row.started_at.slice(0, 10), to: row.started_at.slice(0, 10) })}</td>}
                    <td><span className="ur-station"><i><AdminIcon d={I.station} size={14} /></i>{row.station}</span></td>
                    <td><span className="ur-type"><AdminIcon d={I.pad} size={14} /> {row.game_type}</span></td>
                    <td>{fmtTime(row.started_at)}</td>
                    <td>{fmtTime(row.ended_at)}</td>
                    <td className="ur-dur">{fmtClock(row.played_seconds)}</td>
                    <td className="is-center"><span className={`ur-status is-${row.status}`}>{statusLabel(row.status)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
