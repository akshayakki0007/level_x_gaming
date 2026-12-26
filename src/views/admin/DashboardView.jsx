import { useDashboardController } from '../../controllers/admin/useDashboardController.js'
import { CHEVRON_UP } from '../../models/admin/sections.js'
import { AdminBrand } from './AdminBrand.jsx'
import { AdminIcon } from './AdminIcon.jsx'
import { RateCardView } from './RateCardView.jsx'
import { ResourcesView } from './ResourcesView.jsx'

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

function NavItem({ item, d, sub = false }) {
  const active = d.active === item.key
  return (
    <button
      type="button"
      className={`adm-nav-item${sub ? ' adm-nav-sub' : ''}${active ? ' is-active' : ''}`}
      aria-current={active ? 'page' : undefined}
      onClick={() => d.select(item.key)}
    >
      <AdminIcon d={item.icon} size={sub ? 16 : 18} /> <span>{item.label}</span> {item.soon && !sub && <em>Soon</em>}
    </button>
  )
}

function NavGroup({ group, d }) {
  const open = d.isGroupOpen(group.key)
  const listId = `adm-group-${group.key}`
  return (
    <div className={`adm-nav-group${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className={`adm-nav-item${d.isGroupActive(group.key) ? ' is-current' : ''}`}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => d.toggleGroup(group.key)}
      >
        <AdminIcon d={group.icon} /> <span>{group.label}</span>
        <span className="adm-chevron"><AdminIcon d={CHEVRON_UP} size={16} /></span>
      </button>
      <div id={listId} className="adm-nav-children" hidden={!open}>
        {group.children.map((c) => <NavItem key={c.key} item={c} d={d} sub />)}
      </div>
    </div>
  )
}

export function DashboardView({ user, onLogout }) {
  const d = useDashboardController()
  return (
    <div className={`adm-shell${d.menuOpen ? ' is-open' : ''}`}>
      <aside className="adm-side">
        <AdminBrand />
        <nav className="adm-nav" aria-label="Admin">
          {d.menu.map((item) => (item.children ? <NavGroup key={item.key} group={item} d={d} /> : <NavItem key={item.key} item={item} d={d} />))}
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
          <h1>{d.page.label}</h1>
          <div className="adm-user">
            <span className="adm-avatar" aria-hidden="true">{user.name?.[0] || 'A'}</span>
            <span className="adm-user-name">{user.name}<small>{user.email}</small></span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onLogout}>Log out</button>
          </div>
        </header>

        <main className="adm-content">
          {d.active === 'dashboard' ? <Overview user={user} apiOnline={d.apiOnline} />
            : d.active === 'rate-card' ? <RateCardView onOpenResources={() => d.select('resources')} />
            : d.active === 'resources' ? <ResourcesView onOpenRateCard={() => d.select('rate-card')} />
            : <ComingSoon section={d.page} />}
        </main>
      </div>
    </div>
  )
}
