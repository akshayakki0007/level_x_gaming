import { useDashboardController } from '../../controllers/admin/useDashboardController.js'
import { AdminBrand } from './AdminBrand.jsx'
import { AdminIcon } from './AdminIcon.jsx'

const EXTERNAL = 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3'
const BURGER = 'M3 6h18M3 12h18M3 18h18'

function Overview({ user, apiOnline }) {
  return (
    <>
      <section className="adm-card adm-welcome">
        <h2>Welcome back, {user.name || 'Admin'} 👋</h2>
        <p className="adm-muted">This is the LEVEL X admin panel. Content tools will appear in the menu as they are added.</p>
      </section>
      <div className="adm-grid">
        <div className="adm-card adm-stat">
          <span className="adm-muted">API status</span>
          <strong className={apiOnline === false ? 'is-bad' : apiOnline ? 'is-good' : ''}>
            {apiOnline === null ? 'Checking…' : apiOnline ? 'Connected' : 'Offline'}
          </strong>
        </div>
        <div className="adm-card adm-stat">
          <span className="adm-muted">Signed in as</span>
          <strong>{user.email}</strong>
        </div>
        <div className="adm-card adm-stat">
          <span className="adm-muted">Session</span>
          <strong>Expires in 12 hours</strong>
        </div>
      </div>
    </>
  )
}

function ComingSoon({ section }) {
  return (
    <section className="adm-card adm-soon">
      <AdminIcon d={section.icon} size={40} />
      <h2>{section.label} is coming soon</h2>
      <p className="adm-muted">This section isn’t built yet.</p>
    </section>
  )
}

export function DashboardView({ user, onLogout }) {
  const d = useDashboardController()
  return (
    <div className={`adm-shell${d.menuOpen ? ' is-open' : ''}`}>
      <aside className="adm-side">
        <AdminBrand />
        <nav className="adm-nav" aria-label="Admin">
          {d.sections.map((s) => (
            <button key={s.key} type="button" className={`adm-nav-item${d.active === s.key ? ' is-active' : ''}`} onClick={() => d.select(s.key)}>
              <AdminIcon d={s.icon} /> <span>{s.label}</span> {s.soon && <em>Soon</em>}
            </button>
          ))}
        </nav>
        <a href="/" className="adm-nav-item adm-view-site" target="_blank" rel="noreferrer">
          <AdminIcon d={EXTERNAL} /> <span>View website</span>
        </a>
      </aside>
      <div className="adm-scrim" onClick={d.closeMenu} />

      <div className="adm-main">
        <header className="adm-top">
          <button type="button" className="adm-burger" aria-label="Open menu" onClick={d.openMenu}>
            <AdminIcon d={BURGER} size={20} />
          </button>
          <h1>{d.section.label}</h1>
          <div className="adm-user">
            <span className="adm-avatar" aria-hidden="true">{user.name?.[0] || 'A'}</span>
            <span className="adm-user-name">{user.name}<small>{user.email}</small></span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onLogout}>Log out</button>
          </div>
        </header>

        <main className="adm-content">
          {d.active === 'dashboard' ? <Overview user={user} apiOnline={d.apiOnline} /> : <ComingSoon section={d.section} />}
        </main>
      </div>
    </div>
  )
}
