import { PHONE_HREF } from '../../models/site.js'
import { Icon } from '../components/Icon.jsx'

export function Cta() {
  return (
    <section className="cta-wrap">
      <div className="container">
        <div className="cta">
          <img src="/images/welcome.jpg" alt="" aria-hidden="true" />
          <div className="cta-fade" />
          <div className="cta-copy">
            <h2>Ready to<br /><span className="hl">game?</span></h2>
            <p>Your next gaming adventure starts here. Bring your squad, choose your favourite game and experience the excitement of Level X Esport Arena.</p>
            <a href={PHONE_HREF} className="btn btn-primary btn-lg">Book Your Gaming Session <Icon name="arrow" /></a>
          </div>
        </div>
      </div>
    </section>
  )
}
