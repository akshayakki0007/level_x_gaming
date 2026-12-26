import { CONSOLES, PRICE_TABS, RACING, WEEKLY_OFFER } from '../../models/pricing.js'
import { PHONE_HREF } from '../../models/site.js'
import { Eyebrow } from '../components/Eyebrow.jsx'
import { Icon } from '../components/Icon.jsx'

function ConsolePanel({ console: c }) {
  return (
    <div className="price-panel">
      <div className="card price-hero">
        <div>
          <div className="price-badges"><span className="badge">{c.badge}</span><span className="badge-text">{c.badgeText}</span></div>
          <h3>{c.title}</h3>
          <p className="muted small">{c.specs}</p>
        </div>
        <a href={PHONE_HREF} className="btn btn-primary btn-lg"><Icon name="ticket" /> {c.book}</a>
      </div>
      <div className="card rate-table-wrap">
        <table className="rate-table">
          <thead>
            <tr><th>Time</th>{c.rates.cols.map((col) => <th key={col}>{col}</th>)}</tr>
          </thead>
          <tbody>
            {c.rates.rows.map(([time, prices]) => (
              <tr key={time}>
                <th scope="row">{time}</th>
                {prices.map((p, i) => (
                  <td key={i} data-label={c.rates.cols[i]} className={i === 0 ? 'hl' : i === prices.length - 1 ? 'gold' : ''}>₹{p}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function RacingPanel() {
  return (
    <div className="price-panel price-panel-1">
      <div className="card rig-card">
        <div className="rig-top"><span className="badge">{RACING.badge}</span><Icon name="wheel" className="icon hl" /></div>
        <h3>{RACING.title}</h3>
        <p className="muted small">{RACING.specs}</p>
        <p className="rig-price"><span className="big-price">₹{RACING.price}</span> <span className="small muted">/ hour</span></p>
        <ul className="ticks">
          {RACING.features.map((f) => <li key={f}><Icon name="check" /> {f}</li>)}
        </ul>
        <a href={PHONE_HREF} className="btn btn-primary btn-lg btn-wide"><Icon name="ticket" /> Book Racing Simulator</a>
      </div>
    </div>
  )
}

function WeeklyOffer() {
  return (
    <div className="card rig-card weekly-card">
      <div className="weekly-intro">
        <div className="rig-top"><span className="badge">Weekly Offers</span><Icon name="percent" className="icon hl" /></div>
        <h3>Weekday Gaming Deals</h3>
        <p className="muted small">Make your weekdays more exciting with special gaming offers every Monday to Friday afternoon.</p>
      </div>
      <div className="weekly-deal">
        <ul className="specials">
          <li>
            <div><strong>{WEEKLY_OFFER.title}</strong><small>{WEEKLY_OFFER.sub}</small></div>
            <span className="special-price gold">{WEEKLY_OFFER.price}</span>
          </li>
        </ul>
        <a href={PHONE_HREF} className="btn btn-primary btn-lg btn-wide"><Icon name="ticket" /> Book Gaming Session</a>
      </div>
    </div>
  )
}

export function Pricing({ tab, setTab }) {
  return (
    <section id="pricing" className="section">
      <div className="container">
        <Eyebrow>Pricing</Eyebrow>
        <h2 className="title-lg">Simple pricing. Serious fun.</h2>
        <p className="muted mw">Choose your gaming experience, pick your session length and enjoy gaming at affordable hourly rates.</p>
        <div className="price-tabs" role="tablist">
          {PRICE_TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
              <Icon name={t.icon} /> {t.label}
            </button>
          ))}
        </div>
        {CONSOLES[tab] ? <ConsolePanel key={tab} console={CONSOLES[tab]} /> : <RacingPanel key="g29" />}
        <WeeklyOffer />
      </div>
    </section>
  )
}
