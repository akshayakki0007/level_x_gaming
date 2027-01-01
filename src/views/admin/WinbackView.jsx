// View: Win Back — customers who haven't visited for a while, a WhatsApp button per customer, results and settings.
import { useWinbackController } from '../../controllers/admin/useWinbackController.js'
import { formatShortDate } from '../../models/admin/customers.js'
import { formatMoney } from '../../models/admin/stationSession.js'
import { DAY_CHOICES, PLACEHOLDERS, daysLabel, messageFor, offerLabel } from '../../models/admin/winback.js'
import { AdminIcon } from './AdminIcon.jsx'
import { Modal } from './Modal.jsx'

const I = {
  chat: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  send: 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
  back: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  star: 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1z',
  rupee: 'M6 3h12M6 8h12M6 13l8.5 8M6 13h3a5 5 0 0 0 0-10',
}

function SettingsForm({ w }) {
  const f = w.form
  const v = f.values
  const e = f.errors
  const sample = { name: 'Ravi Kumar', days_away: Number(v.after_days) || 14 }
  const preview = messageFor(sample, { message: v.message, bonus: v.bonus || '?', valid_days: Number(v.valid_days) || 0 }, w.data.shop_name)
  return (
    <Modal title="Win Back settings" icon={I.settings} onClose={w.closeSettings} wide
      footer={<>
        <button type="button" className="btn btn-ghost btn-sm" onClick={w.closeSettings} disabled={f.saving}>Cancel</button>
        <button type="submit" form="wb-form" className="btn btn-primary btn-sm" disabled={f.saving}>{f.saving ? 'Saving…' : 'Save settings'}</button>
      </>}>
      <form id="wb-form" className="adm-modal-body" onSubmit={w.saveSettings} noValidate>
        <div className="wb-fields">
          <label className="adm-field">
            <span>Away for at least (days)</span>
            <input inputMode="numeric" value={v.after_days} aria-invalid={!!e.after_days} onChange={(ev) => w.changeSettings({ after_days: ev.target.value })} />
            {e.after_days && <small className="cu-err">{e.after_days}</small>}
          </label>
          <label className="adm-field">
            <span>Bonus credits</span>
            <input inputMode="numeric" value={v.bonus} aria-invalid={!!e.bonus} onChange={(ev) => w.changeSettings({ bonus: ev.target.value })} />
            {e.bonus && <small className="cu-err">{e.bonus}</small>}
          </label>
          <label className="adm-field">
            <span>Offer lasts (days)</span>
            <input inputMode="numeric" value={v.valid_days} aria-invalid={!!e.valid_days} onChange={(ev) => w.changeSettings({ valid_days: ev.target.value })} />
            {e.valid_days && <small className="cu-err">{e.valid_days}</small>}
          </label>
        </div>
        <label className="adm-field">
          <span>WhatsApp message</span>
          <textarea className="wb-message" rows={4} maxLength={700} value={v.message} aria-invalid={!!e.message} onChange={(ev) => w.changeSettings({ message: ev.target.value })} />
          {e.message && <small className="cu-err">{e.message}</small>}
        </label>
        <p className="wb-help adm-muted">
          {PLACEHOLDERS.map(([k, label]) => <span key={k}><code>{k}</code> {label}</span>)}
        </p>
        <p className="wb-help adm-muted">Avoid emoji: WhatsApp links can break them.</p>
        <div className="wb-preview">
          <small>Preview</small>
          <p>{preview}</p>
        </div>
        {f.error && <p className="adm-error" role="alert">{f.error}</p>}
      </form>
    </Modal>
  )
}

function Stats({ s }) {
  const rate = s.sent ? Math.round((s.returned / s.sent) * 100) : 0
  return (
    <section className="adm-card cu-stats wb-stats">
      <div><span><AdminIcon d={I.send} size={16} /> Messaged</span><strong>{s.sent}</strong></div>
      <div><span className="is-green"><AdminIcon d={I.back} size={16} /> Came back</span><strong>{s.returned}{s.sent > 0 && <small> ({rate}%)</small>}</strong></div>
      <div><span><AdminIcon d={I.star} size={16} /> Bonus credits given</span><strong>{s.bonus_given}</strong></div>
      <div><span className="is-green"><AdminIcon d={I.rupee} size={16} /> Bills from comebacks</span><strong>{formatMoney(s.revenue)}</strong></div>
    </section>
  )
}

function Recent({ list }) {
  if (!list.length) return null
  return (
    <section className="adm-card cu-list">
      <header className="cu-list-head"><h2>Recent offers</h2><span className="adm-muted">last {list.length}</span></header>
      <div className="cu-table-wrap">
        <table className="cu-table">
          <thead><tr><th>Sent</th><th>Customer</th><th>Phone</th><th>Away</th><th>Bonus</th><th>Result</th></tr></thead>
          <tbody>
            {list.map((o) => {
              const l = offerLabel(o)
              return (
                <tr key={o.id}>
                  <td>{formatShortDate(o.sent_at)}</td>
                  <td>{o.customer_name ?? 'Deleted customer'}</td>
                  <td className="cu-phone">{o.customer_phone ?? '—'}</td>
                  <td>{daysLabel(o.days_away)}</td>
                  <td>+{o.bonus_credits}</td>
                  <td><span className={`wb-status is-${l.tone}`}>{o.status === 'returned' ? `Came back · ${o.invoice_number ?? ''}` : o.status === 'sent' ? `Waiting · until ${formatShortDate(o.expires_at)}` : 'Expired'}</span></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function WinbackView() {
  const w = useWinbackController()

  if (w.loading) return <section className="adm-card adm-muted">Loading…</section>
  if (w.loadError) return <p className="adm-error" role="alert">{w.loadError}</p>

  const { customers, settings, stats, recent } = w.data
  return (
    <div className="cu wb">
      <section className="adm-card cu-bar wb-bar">
        <div className="wb-days" role="group" aria-label="Away for at least">
          <span>Away for</span>
          {[...new Set([...DAY_CHOICES, settings.after_days])].sort((a, b) => a - b).map((d) => (
            <button key={d} type="button" className={`wb-chip${w.days === d ? ' is-on' : ''}`} aria-pressed={w.days === d} onClick={() => w.setDays(d)}>{d}+ days</button>
          ))}
        </div>
        <p className="wb-offer adm-muted">Offer: <strong>+{settings.bonus} credits</strong> if they pay a bill within {daysLabel(settings.valid_days)}</p>
        <button type="button" className="btn btn-ghost btn-sm" onClick={w.openSettings}><AdminIcon d={I.settings} size={16} /> Message &amp; offer</button>
      </section>

      <Stats s={stats} />
      <p className="wb-note adm-muted">Last 30 days. WhatsApp opens with the message typed in: press Send there. The bonus is added by itself when they come back and pay.</p>

      <section className="adm-card cu-list">
        <header className="cu-list-head">
          <h2>Customers to win back</h2>
          <span className="adm-muted">{customers.length} away {w.days}+ days</span>
        </header>
        {customers.length === 0 ? (
          <p className="cu-empty adm-muted">Nobody has been away {w.days}+ days. Everyone’s still coming in.</p>
        ) : (
          <div className="cu-table-wrap">
            <table className="cu-table">
              <thead>
                <tr><th>Customer</th><th>Phone</th><th>Last visit</th><th>Away</th><th>Visits</th><th className="is-num">Spent</th><th>Credits</th><th>Offer</th><th className="is-num">Action</th></tr>
              </thead>
              <tbody>
                {customers.map((c) => {
                  const l = offerLabel(c.offer)
                  const open = c.offer?.status === 'sent'
                  return (
                    <tr key={c.id}>
                      <td><span className="cu-avatar" aria-hidden="true">{c.name[0]?.toUpperCase()}</span> {c.name}</td>
                      <td className="cu-phone">{c.phone}</td>
                      <td>{formatShortDate(c.last_visit_at)}</td>
                      <td><strong>{daysLabel(c.days_away)}</strong></td>
                      <td>{c.visits}</td>
                      <td className="is-num">{formatMoney(c.spent)}</td>
                      <td>{c.credits}</td>
                      <td><span className={`wb-status is-${l.tone}`}>{l.text}</span></td>
                      <td className="is-num">
                        <button type="button" className={`btn btn-sm ${open ? 'btn-ghost' : 'wb-wa'}`} disabled={w.sending === c.id}
                          title={`Open WhatsApp to ${c.phone} with the offer`} onClick={() => w.send(c)}>
                          <AdminIcon d={I.chat} size={16} /> {w.sending === c.id ? 'Saving…' : open ? 'Send again' : 'WhatsApp'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Recent list={recent} />
      {w.form && <SettingsForm w={w} />}
    </div>
  )
}
