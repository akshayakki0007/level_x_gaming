// View: public Live Session View at /live/{code}. A customer scans the station's QR code and sees
// their timer, players, rate, accessories and cost so far. Same maths as the Dashboard station card.
import { useEffect } from 'react'
import { useLiveSessionController } from '../../controllers/live/useLiveSessionController.js'
import {
  formatClock, formatMoney, formatTime, intervalLabel, playedSeconds, sessionCost,
} from '../../models/admin/stationSession.js'
import '../../styles/live.css'

const REFRESH = 'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15'

function Icon({ d, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

const STATUS = { running: 'Active', paused: 'Paused', idle: 'Free' }

function SessionCard({ station, s, now }) {
  const cost = sessionCost(s, now)
  const state = s ? s.status : 'idle'
  return (
    <article className={`lvp-card is-${state}`}>
      <h2><span className="lvp-dot" aria-hidden="true" />{station.name} - {station.type}</h2>
      {s ? (
        <p className="lvp-start">Started {formatTime(s.started_at)}{s.status === 'paused' && ' · Paused'}{s.is_happy_hour && ' · Happy hour'}</p>
      ) : (
        <p className="lvp-start">No session running on this station right now.</p>
      )}

      <div className="lvp-timer" role="timer" aria-live="off" aria-label="Time played">{formatClock(playedSeconds(s, now))}</div>

      {s && (
        <dl className="lvp-rows">
          <div>
            <dt>Players</dt>
            <dd><b>{s.players}P</b> · {s.rate === null ? 'price not set' : formatMoney(s.rate) + intervalLabel(s.interval_min)}</dd>
          </div>
          <div>
            <dt>Accessories</dt>
            <dd>
              {s.accessories.length ? (
                <ul>{s.accessories.map((a) => (
                  <li key={a.id}>{a.qty} × {a.name} <small>{formatMoney(a.price)}{a.billing === 'per_interval' ? intervalLabel(s.interval_min) : ' once'}</small></li>
                ))}</ul>
              ) : <span className="lvp-none">None</span>}
            </dd>
          </div>
        </dl>
      )}

      <footer className="lvp-cost">
        <span>Cost so far</span>
        <strong>{formatMoney(cost.total)}</strong>
      </footer>
    </article>
  )
}

export default function LiveSessionPage({ token }) {
  const v = useLiveSessionController(token)
  const d = v.data
  const state = d?.session ? d.session.status : 'idle'

  useEffect(() => {
    document.title = d ? `${d.station.name} · ${d.shop}` : 'Live session'
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex, nofollow'
    document.head.appendChild(robots)
    return () => robots.remove()
  }, [d])

  return (
    <div className="lvp">
      <div className="lvp-wrap">
        <header className="lvp-top">
          <img src="/brand/logo-mark.svg" alt="" width="40" height="40" />
          <div className="lvp-shop">
            <strong>{d?.shop ?? 'Live session'}</strong>
            {d && <small>{d.station.name}</small>}
          </div>
          {d && <span className={`lvp-status is-${state}`}>{STATUS[state]}</span>}
          <button type="button" className="lvp-refresh" onClick={v.refresh} disabled={v.refreshing} aria-label="Refresh">
            <span className={v.refreshing ? 'is-spinning' : ''}><Icon d={REFRESH} /></span>
          </button>
        </header>

        {v.loading && <p className="lvp-msg">Loading your session…</p>}
        {v.error?.fatal && <p className="lvp-msg is-error" role="alert">{v.error.message}</p>}
        {d && <SessionCard station={d.station} s={d.session} now={v.now} />}
        {d && <p className="lvp-foot">{v.error ? v.error.message : 'Updates automatically'}</p>}
      </div>
    </div>
  )
}
