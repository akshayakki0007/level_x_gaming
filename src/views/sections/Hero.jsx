import { navClick } from '../../controllers/scrollController.js'
import { SHOW_HERO_BADGE } from '../../models/features.js'
import { PHONE_HREF } from '../../models/site.js'
import { Icon } from '../components/Icon.jsx'

export function Hero() {
  return (
    <section id="home" className="hero">
      <div className="hero-bg" aria-hidden="true">
        <img src="/images/hero-controller.jpg" alt="" />
        <div className="hero-glow" />
        <div className="hero-fade" />
      </div>
      <div className="container hero-in">
        {SHOW_HERO_BADGE && <div className="hero-badge" aria-hidden="true"><Icon name="bolt" /></div>}
        <h1>
          <span className="eyebrow">Gaming cafe in Jail Road, Nashik</span>
          <span className="hero-line">Level up</span>
          <span className="hero-line hl">your game.</span>
        </h1>
        <div className="row">
          <a href="#experiences" className="btn btn-primary btn-lg" onClick={navClick('experiences')}>
            Explore Experiences <Icon name="arrow" />
          </a>
          <a href={PHONE_HREF} className="btn btn-ghost btn-lg">
            <Icon name="ticket" /> Book a Session
          </a>
        </div>
      </div>
    </section>
  )
}
