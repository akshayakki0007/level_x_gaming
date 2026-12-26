import { useState } from 'react'
import { MENU } from '../../models/menu.js'
import { Eyebrow } from '../components/Eyebrow.jsx'

const CATEGORIES = Object.keys(MENU)

export function Menu() {
  const [cat, setCat] = useState(CATEGORIES[0])
  return (
    <section id="menu" className="section">
      <div className="container">
        <div className="section-head">
          <Eyebrow>Fuel the game</Eyebrow>
          <div className="tabs" role="tablist">
            {CATEGORIES.map((c) => (
              <button key={c} role="tab" aria-selected={c === cat} className={c === cat ? 'active' : ''} onClick={() => setCat(c)}>{c}</button>
            ))}
          </div>
        </div>
        <ul className="menu-grid" key={cat}>
          {MENU[cat].map(([name, desc, price]) => (
            <li className="card menu-item" key={name}>
              <div>
                <strong>{name}</strong>
                <small>{desc}</small>
              </div>
              <span className="pill">₹{price}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
