import { useHeaderController } from '../../controllers/useHeaderController.js'
import { navClick } from '../../controllers/scrollController.js'
import { NAV } from '../../models/navigation.js'
import { INSTAGRAM, PHONE, PHONE_HREF } from '../../models/site.js'
import { Icon } from '../components/Icon.jsx'
import { Logo } from '../components/Logo.jsx'

export function Header() {
  const h = useHeaderController()
  return (
    <header className={`header ${h.scrolled ? 'scrolled' : ''}`}>
      <div className="scroll-progress" ref={h.barRef} aria-hidden="true"><span /></div>
      <div className="container header-in">
        <Logo />
        <nav ref={h.navRef} className={`nav ${h.open ? 'open' : ''} ${h.hover ? 'hovering' : ''}`} aria-label="Primary" onMouseLeave={() => h.setHover(null)}>
          <span className="nav-ink" ref={h.inkRef} aria-hidden="true" />
          {NAV.map((n) => (
            <a
              key={n.id}
              href={`#${n.id}`}
              data-id={n.id}
              className={h.active === n.id ? 'active' : ''}
              onMouseEnter={() => h.setHover(n.id)}
              onFocus={() => h.setHover(n.id)}
              onBlur={() => h.setHover(null)}
              onClick={navClick(n.id, h.closeMenu)}
            >
              {n.label}
            </a>
          ))}
          <a href={PHONE_HREF} className="btn btn-primary nav-mobile-cta">Book a Session</a>
        </nav>
        <div className="header-actions">
          <div className="header-icons">
            <a href={INSTAGRAM} className="header-icon header-insta" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram"><Icon name="insta" /></a>
            <a href={PHONE_HREF} className="header-icon" aria-label={`Call ${PHONE}`} title={`Call ${PHONE}`}><Icon name="phone" /></a>
          </div>
          <a href={PHONE_HREF} className="btn btn-primary btn-sm header-book">Book<span className="hide-xs">&nbsp;a Session</span></a>
          <button className={`burger ${h.open ? 'open' : ''}`} aria-label="Menu" aria-expanded={h.open} onClick={h.toggleMenu}>
            <span /><span /><span />
          </button>
        </div>
      </div>
    </header>
  )
}
