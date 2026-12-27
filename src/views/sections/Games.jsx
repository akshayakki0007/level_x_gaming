import { useGamesController } from '../../controllers/useGamesController.js'
import { platformsText, totalTitles } from '../../models/games.js'
import { Eyebrow } from '../components/Eyebrow.jsx'
import { Icon } from '../components/Icon.jsx'

export function Games() {
  const { platforms, openId, platform, shown, query, setQuery, toggle } = useGamesController()
  return (
    <section id="games" className="section">
      <div className="container">
        <Eyebrow>Game list</Eyebrow>
        <h2 className="title-lg">Find your next game</h2>
        <p className="muted mw">Explore our collection of {totalTitles(platforms)} games across {platformsText(platforms)}. Choose your platform, discover available titles and find your next favourite game.</p>
        <div className="grid grid-3 platforms">
          {platforms.map((p) => (
            <button key={p.id} className={`card platform ${openId === p.id ? 'open' : ''}`} aria-expanded={openId === p.id} onClick={() => toggle(p.id)}>
              <span className="platform-icon"><Icon name={p.icon} /></span>
              <span className="platform-name">
                <strong>{p.name}</strong>
                <small>{p.games.length} games installed</small>
              </span>
              <span className="pill">{p.tag}</span>
              <Icon name="chevron" className="icon platform-chev" />
            </button>
          ))}
        </div>
        {!platform ? (
          <div className="catalog-empty"><Icon name="search" /> Pick a console above to see and search its games</div>
        ) : (
          <div className="card catalog" key={platform.id}>
            <div className="catalog-head">
              <strong>{platform.name} <span className="muted">· {shown.length} of {platform.games.length}</span></strong>
              <label className="search">
                <Icon name="search" />
                <input type="search" placeholder={`Search ${platform.tag} games`} value={query} onChange={(e) => setQuery(e.target.value)} />
              </label>
            </div>
            {shown.length ? (
              <ul className="catalog-list">
                {shown.map(([name, genre]) => (
                  <li key={name}><strong>{name}</strong><span>{genre}</span></li>
                ))}
              </ul>
            ) : (
              <p className="muted catalog-none">No games match "{query}".</p>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
