// View: the invoice as printed (shop, number, customer, lines, discount, total). Used by the Billing popup and Daily Revenue.
import { formatClock, formatMoney, formatSignedMoney } from '../../models/admin/stationSession.js'
import { billedTo, creditLines, reductionLines, timeRange } from '../../models/admin/billing.js'

export function InvoicePaper({ inv }) {
  const reductions = reductionLines(inv)
  const credits = creditLines(inv)
  return (
    <article className="iv-paper">
      <header className="iv-head">
        <span className="iv-logo" aria-hidden="true">{inv.shop_name?.[0] ?? 'L'}</span>
        <h3>{inv.shop_name}</h3>
        <span className="iv-tag">Bill of supply</span>
      </header>
      <div className="iv-meta">
        <div><b>{inv.number}</b>{!inv.paid && <em> (draft)</em>}{billedTo(inv) && <p>Billed to: <b>{inv.customer_name}</b>{inv.customer_phone && ` (${inv.customer_phone})`}</p>}</div>
        <div className="is-right"><span>{inv.date}</span><p>Time: {inv.time}</p></div>
      </div>
      <div className="iv-cut" />
      <div className="iv-cols"><span>Description</span><span>Amount</span></div>
      {inv.items.map((it) => (
        <div key={it.session_id} className="iv-item">
          <b>{it.station}</b>
          <small>{[it.type_name, it.game, timeRange(it.started_at, it.ended_at).replace(' - ', ' – '), `${formatClock(it.played_seconds)} played`].filter(Boolean).join(' · ')}</small>
          {it.lines.map((l) => <div key={l.label} className="iv-row"><span>{l.label}</span><span>{formatMoney(l.amount)}</span></div>)}
        </div>
      ))}
      {reductions.length > 0 && (
        <>
          <div className="iv-cut" />
          <div className="iv-row"><span>Subtotal</span><span>{formatMoney(inv.subtotal)}</span></div>
          {reductions.map((l) => <div key={l.label} className="iv-row"><span>{l.label}</span><span>{formatSignedMoney(l.amount)}</span></div>)}
        </>
      )}
      <div className="iv-cut" />
      <div className="iv-total"><span>Total:</span>{inv.paid && <em className="iv-stamp">Paid</em>}<strong>{formatMoney(inv.total)}</strong></div>
      {credits.length > 0 && (
        <>
          <div className="iv-cut" />
          {credits.map((l) => <div key={l.label} className="iv-row"><span>{l.label}</span><b>{l.value}</b></div>)}
        </>
      )}
    </article>
  )
}
