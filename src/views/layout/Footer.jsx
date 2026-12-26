import { navClick } from '../../controllers/scrollController.js'
import { FOOTER_LINKS } from '../../models/navigation.js'
import { ADDRESS, EMAIL, HOURS, INSTAGRAM, MAPS, PHONE, PHONE_HREF } from '../../models/site.js'
import { Icon } from '../components/Icon.jsx'

const YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-main">
        <div className="footer-brand">
          <a href="#home" className="footer-emblem" onClick={navClick('home')} aria-label="Level X Esport Arena, back to top">
            <img src="/brand/logo-emblem.webp" alt="Level X Esport Arena logo" width="540" height="462" loading="lazy" />
          </a>
          <p className="footer-slogan">Where Gaming Meets Greatness.</p>
          <p className="footer-tagline">Your gaming destination in Nashik for PlayStation gaming, racing simulators and multiplayer entertainment.</p>
          <div className="footer-social">
            <a href={INSTAGRAM} className="header-icon" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram"><Icon name="insta" /></a>
            <a href={PHONE_HREF} className="header-icon" aria-label={`Call ${PHONE}`} title={`Call ${PHONE}`}><Icon name="phone" /></a>
            <a href={`mailto:${EMAIL}`} className="header-icon" aria-label="Email us" title="Email us"><Icon name="mail" /></a>
            <a href={MAPS} className="header-icon" target="_blank" rel="noreferrer" aria-label="Open in Google Maps" title="Google Maps"><Icon name="pin" /></a>
          </div>
        </div>

        <nav className="footer-col" aria-label="Footer">
          <h4>Explore</h4>
          <ul className="footer-links">
            {FOOTER_LINKS.map((l) => <li key={l.id}><a href={`#${l.id}`} onClick={navClick(l.id)}>{l.label}</a></li>)}
          </ul>
        </nav>

        <div className="footer-col">
          <h4>Visit us</h4>
          <ul className="footer-info">
            <li><Icon name="pin" /><span>{ADDRESS}</span></li>
            <li><Icon name="clock" /><span>{HOURS}</span></li>
            <li><Icon name="arrow" /><a href={MAPS} target="_blank" rel="noreferrer">Get directions</a></li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Contact</h4>
          <ul className="footer-info">
            <li><Icon name="phone" /><a href={PHONE_HREF}>{PHONE}</a></li>
            <li><Icon name="mail" /><a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
          </ul>
          <a href={PHONE_HREF} className="btn btn-primary footer-cta"><Icon name="ticket" /> Book a Session</a>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-in">
          <span>© {YEAR} Level X Esport Arena · Jail Road, Nashik</span>
        </div>
      </div>
    </footer>
  )
}
