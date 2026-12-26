import { useState } from 'react'
import { LOUNGE } from '../../models/content.js'
import { Eyebrow } from '../components/Eyebrow.jsx'
import { Icon } from '../components/Icon.jsx'

export function Lounge() {
  // Which zone card is expanded on touch screens (view-only state).
  const [openIdx, setOpenIdx] = useState(null)
  return (
    <section id="lounge" className="section">
      <div className="container">
        <Eyebrow>Explore the lounge</Eyebrow>
        <h2 className="title-md">Find your play zone.</h2>
        <p className="muted mw lounge-intro">Choose your arena. Challenge your friends. Create unforgettable gaming moments.</p>
        <div className="grid grid-3 lounge-grid">
          {LOUNGE.map((l, i) => (
            <article className={`card lounge ${openIdx === i ? 'open' : ''}`} key={l.label}>
              <div className="lounge-img"><img src={l.img} alt={l.label} loading="lazy" /></div>
              <button className="lounge-bar" aria-expanded={openIdx === i} onClick={() => setOpenIdx(openIdx === i ? null : i)}>
                <strong>{l.label}</strong>
                <Icon name="chevron" />
              </button>
              <p className="lounge-text">{l.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
