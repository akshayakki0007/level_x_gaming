import { FAQ } from '../../models/content.js'
import { Eyebrow } from '../components/Eyebrow.jsx'

export function Faq() {
  return (
    <section id="faq" className="section">
      <div className="container">
        <Eyebrow>Good to know</Eyebrow>
        <div className="faq-grid">
          {FAQ.map(([q, a]) => (
            <div key={q}>
              <h3>{q}</h3>
              <p>{a}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
