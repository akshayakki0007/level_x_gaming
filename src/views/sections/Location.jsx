import { ADDRESS, HOURS, MAPS, PHONE, PHONE_HREF } from '../../models/site.js'
import { Eyebrow } from '../components/Eyebrow.jsx'
import { Icon } from '../components/Icon.jsx'

export function Location() {
  return (
    <section id="location" className="section">
      <div className="container loc">
        <div>
          <Eyebrow>Find us. Play with us.</Eyebrow>
          <h2 className="title-xl">Jail Road,<br />Nashik</h2>
          <p className="muted">Visit Level X Esport Arena and enjoy gaming, racing and entertainment with your friends.</p>
          <p className="loc-meta"><span><Icon name="pin" /> {ADDRESS}</span><span><Icon name="clock" /> {HOURS}</span></p>
        </div>
        <div className="row">
          <a href={MAPS} target="_blank" rel="noreferrer" className="btn btn-primary btn-lg"><Icon name="pin" /> Get Directions</a>
          <a href={PHONE_HREF} className="btn btn-ghost btn-lg" aria-label={`Call us on ${PHONE}`}><Icon name="phone" /> Call Us</a>
        </div>
      </div>
    </section>
  )
}
