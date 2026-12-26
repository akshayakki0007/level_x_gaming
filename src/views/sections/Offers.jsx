import { COMBOS } from '../../models/content.js'
import { PHONE_HREF } from '../../models/site.js'
import { Eyebrow } from '../components/Eyebrow.jsx'
import { Icon } from '../components/Icon.jsx'

export function Offers() {
  return (
    <section id="offers" className="section">
      <div className="container">
        <div className="section-head">
          <Eyebrow>Combo deals</Eyebrow>
          <a href={PHONE_HREF} className="link-accent">Book a session</a>
        </div>
        <div className="grid grid-2">
          {COMBOS.map((c) => (
            <article className="card offer" key={c.label}>
              <div className="offer-top">
                <span className="offer-label">{c.label}</span>
                <Icon name={c.icon} />
              </div>
              <h3>{c.title}</h3>
              <p>{c.text}</p>
            </article>
          ))}
        </div>
        <p className="note">Combos are available every day, all day.</p>
      </div>
    </section>
  )
}
