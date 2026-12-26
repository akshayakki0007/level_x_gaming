import { WHY } from '../../models/content.js'
import { Eyebrow } from '../components/Eyebrow.jsx'
import { Icon } from '../components/Icon.jsx'

export function Why() {
  return (
    <section className="section why">
      <div className="container">
        <Eyebrow>Why visit Level X?</Eyebrow>
        <ul className="why-grid">
          {WHY.map((w) => (
            <li key={w.text}><Icon name={w.icon} /><strong>{w.text}</strong><p>{w.desc}</p></li>
          ))}
        </ul>
      </div>
    </section>
  )
}
