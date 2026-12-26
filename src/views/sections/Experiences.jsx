import { navClick } from '../../controllers/scrollController.js'
import { EXPERIENCES } from '../../models/content.js'
import { INSTAGRAM } from '../../models/site.js'
import { Eyebrow } from '../components/Eyebrow.jsx'
import { Icon } from '../components/Icon.jsx'

export function Experiences({ onCheckPricing }) {
  return (
    <section id="experiences" className="section">
      <div className="container">
        <Eyebrow>Experiences at Level X</Eyebrow>
        <div className="grid grid-4 exp-grid">
          {EXPERIENCES.map((x) => (
            <article className="card exp-card" key={x.title}>
              <div className="exp-img"><img src={x.img} alt={x.title} loading="lazy" /></div>
              <div className="exp-body">
                <h3>{x.title}</h3>
                <p>{x.text}</p>
                <span className="exp-price">{x.price}</span>
                {x.link === 'instagram' ? (
                  <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-block">
                    <Icon name="insta" /> See dates on Instagram
                  </a>
                ) : (
                  <a href="#pricing" className="btn btn-primary btn-block" onClick={navClick('pricing', () => onCheckPricing(x.tab))}>
                    Check pricing <Icon name="arrow" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
