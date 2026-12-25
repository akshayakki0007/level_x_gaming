import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

const PHONE = '+91 87935 75629'
const PHONE_HREF = 'tel:+918793575629'
// Opening hours shown in Location and the footer. Replace with exact times, e.g. 'Open every day, 10 AM – 9 PM'
const HOURS = 'Open every day, 12 PM – 10 PM'
const EMAIL = 'akshaykgangurde@gmail.com'
const ADDRESS = 'Jail Road, Nashik, Maharashtra'
// Replace with the cafe's Instagram profile link, e.g. https://www.instagram.com/levelx.nashik/
const INSTAGRAM = 'https://www.instagram.com/'
const MAPS = 'https://www.google.com/maps/search/?api=1&query=Jail+Road+Nashik+Maharashtra'

// Set to true to show the Combo deals section (and its menu links) again.
const SHOW_COMBOS = false
// Set to true to show the food & drinks Menu section ("Fuel the game") and its links again.
const SHOW_MENU = false
// Set to true to show the About section ("The Level X Standard") and its links again.
const SHOW_ABOUT = false
// Set to true to show the "Good to know" FAQ section again.
const SHOW_FAQ = false
const SHOW_HERO_BADGE = false // lightning-bolt box above the hero eyebrow

const NAV = [
  { label: 'Home', id: 'home' },
  { label: 'Experiences', id: 'experiences' },
  ...(SHOW_COMBOS ? [{ label: 'Combos', id: 'offers' }] : []),
  { label: 'Games', id: 'games' },
  { label: 'Pricing', id: 'pricing' },
  { label: 'The Lounge', id: 'lounge' },
  ...(SHOW_ABOUT ? [{ label: 'About', id: 'about' }] : []),
  ...(SHOW_MENU ? [{ label: 'Menu', id: 'menu' }] : []),
  { label: 'Location', id: 'location' },
]

const I = {
  pc: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></>,
  pad: <><path d="M6 11h4M8 9v4M15 12h.01M18 10h.01" /><path d="M17.3 5H6.7a4 4 0 0 0-4 3.6L2 15a3 3 0 0 0 5.3 2.2L9 15h6l1.7 2.2A3 3 0 0 0 22 15l-.7-6.4A4 4 0 0 0 17.3 5z" /></>,
  squad: <><circle cx="9" cy="7" r="4" /><path d="M2 21v-1a6 6 0 0 1 12 0v1M16 3.1a4 4 0 0 1 0 7.8M22 21v-1a6 6 0 0 0-4-5.6" /></>,
  trophy: <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.7V17c0 .6-.5 1-1 1.2C7.8 18.8 7 20.2 7 22M14 14.7V17c0 .6.5 1 1 1.2 1.2.6 2 2 2 3.8M18 2H6v7a6 6 0 0 0 12 0z" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  pin: <><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></>,
  insta: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
  tv: <><rect x="2" y="4" width="20" height="13" rx="2" /><path d="M8 21h8M12 17v4" /></>,
  phone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />,
  food: <path d="M3 2v7c0 1.1.9 2 2 2h2a2 2 0 0 0 2-2V2M6 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7" />,
  bolt: <path d="M13 2 3 14h9l-1 8 10-12h-9z" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  up: <path d="M12 19V5M6 11l6-6 6 6" />,
  play: <path d="M7 4v16l13-8z" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  chevron: <path d="m6 9 6 6 6-6" />,
  wheel: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2.5" /><path d="M3.5 10.5h6M14.5 10.5h6M12 14.5v6.5" /></>,
  ticket: <path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4zM10 8v8" />,
  percent: <path d="M19 5 5 19M6.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM17.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />,
  check: <path d="m5 12 5 5L20 7" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
}

function Icon({ name, className = 'icon' }) {
  return <svg className={className} viewBox="0 0 24 24" aria-hidden="true">{I[name]}</svg>
}

const EXPERIENCES = [
  { title: 'PlayStation 4', text: 'Enjoy favourite PlayStation games with smooth gameplay and an exciting multiplayer experience.', price: 'From ₹100 / hour', img: '/images/contact.jpg', tab: 'ps4' },
  { title: 'PlayStation 5', text: 'Experience next-generation gaming with stunning graphics, responsive gameplay and immersive entertainment.', price: 'From ₹150 / hour', img: '/images/intro.jpg', tab: 'ps5' },
  { title: 'Racing Simulators', text: 'Get behind the wheel with Logitech G29 steering wheels, responsive pedals and immersive driving simulations.', price: 'From ₹120 / hour', img: '/images/mission.jpg', tab: 'g29' },
  { title: 'Gaming Tournaments', text: 'Challenge friends, compete with other players and show off your skills in exciting gaming competitions.', price: 'Coming soon', img: '/images/about.jpg', link: 'instagram' },
]

const COMBOS = [
  { label: 'Gamer fuel', title: '₹279', text: '1 hour on a PC, a burger and a soft drink.', icon: 'pc' },
  { label: 'Squad feast', title: '₹899', text: '5 burgers, 2 large fries and 5 drinks for the whole squad.', icon: 'squad' },
  { label: 'Late night grind', title: '₹449', text: '3 hours on a PC, cheese Maggi and a cold coffee.', icon: 'clock' },
  { label: 'Tournament seat', title: 'FROM ₹99', text: 'Weekend cups with prizes. Watch Instagram for dates.', icon: 'trophy' },
]

const PLATFORMS = [
  {
    id: 'ps4', name: 'PlayStation 4', tag: 'PS4', icon: 'pad',
    games: [
      ['FIFA 23', 'Football'], ['GTA V', 'Open world'], ['Mortal Kombat 11', 'Fighting'], ['Red Dead Redemption 2', 'Open world'],
      ['The Last of Us Part II', 'Action adventure'], ['Uncharted 4', 'Action adventure'], ['God of War (2018)', 'Action adventure'],
      ['Marvel\'s Spider-Man', 'Action adventure'], ['Tekken 7', 'Fighting'], ['WWE 2K22', 'Wrestling'], ['Need for Speed Heat', 'Racing'],
      ['Crash Bandicoot N. Sane Trilogy', 'Platformer'], ['Minecraft', 'Sandbox'], ['Overcooked! 2', 'Party co-op'],
    ],
  },
  {
    id: 'ps5', name: 'PlayStation 5', tag: 'PS5', icon: 'pad',
    games: [
      ['EA Sports FC 25', 'Football'], ['WWE 2K25', 'Wrestling'], ['God of War Ragnarök', 'Action adventure'], ['Street Fighter 6', 'Fighting'],
      ['Resident Evil 4', 'Survival horror'], ['Mortal Kombat 11', 'Fighting'], ['GTA V', 'Open world'], ['Marvel\'s Spider-Man 2', 'Action adventure'],
      ['Tekken 8', 'Fighting'], ['Call of Duty: Black Ops 6', 'Shooter'], ['NBA 2K25', 'Basketball'], ['Ghost of Tsushima', 'Action adventure'],
      ['It Takes Two', 'Co-op adventure'], ['Elden Ring', 'Action RPG'],
    ],
  },
  {
    id: 'g29', name: 'Racing Simulators', tag: 'G29', icon: 'wheel',
    games: [
      ['Gran Turismo 7', 'Sim racing'], ['F1 24', 'Formula 1'], ['Assetto Corsa Competizione', 'GT racing'], ['EA Sports WRC', 'Rally'],
      ['DiRT Rally 2.0', 'Rally'], ['Need for Speed Unbound', 'Street racing'], ['The Crew Motorfest', 'Open world racing'],
    ],
  },
]
const TOTAL_TITLES = new Set(PLATFORMS.flatMap((p) => p.games.map((g) => g[0]))).size

const WHY = [
  { icon: 'pad', text: 'Ultimate Gaming Performance', desc: 'Powerful consoles and smooth gameplay for an exceptional gaming experience.' },
  { icon: 'tv', text: 'Immersive 4K Gaming Displays', desc: 'Stunning visuals, vibrant colours and incredible detail on large screens.' },
  { icon: 'wheel', text: 'Racing steering wheel and pedal set', desc: 'Feel every turn and experience the thrill of virtual racing.' },
  { icon: 'food', text: 'Food and drinks available', desc: 'Take a break between games and enjoy refreshments with friends.' },
]

const LOUNGE = [
  { label: 'PS4 Gaming Zone', img: '/images/vision-2.jpg', text: 'Enjoy multiplayer classics and your favourite PlayStation games.' },
  { label: 'PS5 Gaming Zone', img: '/images/vision-1.jpg', text: 'Experience next-generation gaming and premium entertainment.' },
  { label: 'Racing Zone', img: '/images/mission.jpg', text: 'Get behind the wheel and experience the excitement of virtual racing.' },
]

const MENU = {
  Snacks: [
    ['Classic Salted Fries', 'Crispy, lightly salted', 89],
    ['Peri Peri Fries', 'Tossed in spicy peri peri', 109],
    ['Cheese Maggi', 'Loaded with melted cheese', 99],
    ['Veg Grilled Sandwich', 'Triple-layer with chutney', 119],
    ['Chicken Nuggets (6 pc)', 'With mayo dip', 149],
    ['Nachos with Salsa', 'Cheese sauce and jalapeños', 139],
  ],
  Meals: [
    ['Veg Burger', 'Crispy patty, lettuce, house sauce', 129],
    ['Chicken Burger', 'Grilled chicken, cheese slice', 169],
    ['Paneer Tikka Wrap', 'Smoky paneer, onions, mint mayo', 149],
    ['Chicken Wrap', 'Spicy chicken, slaw, chipotle', 169],
    ['Margherita Pizza (7")', 'Mozzarella and basil', 199],
  ],
  Drinks: [
    ['Cold Coffee', 'Thick, with ice cream', 119],
    ['Virgin Mojito', 'Mint, lime, soda', 99],
    ['Blue Lagoon', 'Blue curaçao syrup, lemonade', 109],
    ['Energy Drink', 'Chilled can', 125],
    ['Soft Drinks', 'Coke, Sprite, Fanta', 49],
    ['Masala Chai', 'Fresh, cutting glass', 39],
  ],
}

const PS5_RATES = {
  cols: ['1 Controller', '2 Controllers', '3 Controllers', '4 Controllers'],
  rows: [
    ['1 Hour', [150, 250, 400, 500]],
    ['3 Hours', [450, 800, 1200, 1500]],
    ['5 Hours', [750, 1300, 1800, 2500]],
  ],
}

// Weekly offer shown at the bottom of the Pricing section.
const WEEKLY_OFFER = {
  title: 'Monday – Friday (12 PM – 5 PM)',
  sub: 'PS4, PS5 & Racing Simulators',
  price: '50% off',
}

// PS4 Zone: every PS5 rate minus ₹50 per hour (1 hr −₹50, 3 hrs −₹150, 5 hrs −₹250).
const PS4_DISCOUNT_PER_HOUR = 50
const PS4_RATES = {
  cols: PS5_RATES.cols,
  rows: PS5_RATES.rows.map(([time, prices]) => [time, prices.map((p) => p - PS4_DISCOUNT_PER_HOUR * parseInt(time))]),
}
const CONSOLES = {
  ps5: {
    rates: PS5_RATES, badge: '3 Stations', badgeText: '4K on PlayStation 5', title: 'PlayStation 5 Console Pricing',
    specs: '4K HDR Displays • DualSense Wireless Controllers • Multiplayer Party & Co-Op', book: 'Book PS5',
  },
  ps4: {
    rates: PS4_RATES, badge: 'PS4 Gaming Zone', badgeText: '₹50/hr less than PS5', title: 'PlayStation 4 Console Pricing',
    specs: 'Full HD Displays • DualShock 4 Controllers • All-Time Favourite Games', book: 'Book PS4',
  },
}
const PRICE_TABS = [
  { id: 'ps4', label: 'PS4', icon: 'pad' },
  { id: 'ps5', label: 'PS5', icon: 'pad' },
  { id: 'g29', label: 'Racing Simulators', icon: 'wheel' },
]

const FAQ = [
  ['How much does it cost per hour?', 'Gaming PCs start at ₹120 an hour, PlayStation 5 at ₹150 an hour, and the five-seat squad room at ₹500 an hour.'],
  ['Do I need a membership?', 'No. Walk in solo or with your squad and pay by the hour.'],
  ['Can I eat while I play?', 'Yes. Snacks, meals and drinks are served right to your station, so you never leave the match.'],
  ['How do I book?', `Walk in any day during opening hours. To hold a station, call ${PHONE}.`],
]

// Smooth-scroll engine (Lenis). Set up in App; stays null when the visitor prefers reduced motion.
let lenis = null
const scrollToTarget = (target) => {
  // Lenis already honours the page's scroll-padding-top (room for the fixed header), so no extra offset.
  if (lenis) lenis.scrollTo(target, { duration: 1.4 })
  else if (typeof target === 'number') window.scrollTo({ top: target, behavior: 'smooth' })
  else target.scrollIntoView({ behavior: 'smooth' })
}
const go = (id) => { const el = document.getElementById(id); if (el) scrollToTarget(el) }
const navClick = (id, after) => (e) => { e.preventDefault(); after?.(); go(id) }

function Logo() {
  return (
    <a href="#home" className="logo" onClick={navClick('home')}>
      <img className="logo-mark" src="/brand/logo-mark.svg" alt="" width="40" height="40" />
      <span className="logo-text"><span className="logo-word">LEVEL<span className="logo-x">X</span></span><small>ESPORT ARENA</small></span>
    </a>
  )
}

function Eyebrow({ children }) {
  return <h2 className="eyebrow">/ {children}</h2>
}

function Header() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState('home')
  const barRef = useRef(null)
  const navRef = useRef(null)
  const inkRef = useRef(null)
  const [hover, setHover] = useState(null)

  // Sliding underline: sits under the hovered menu item, or under the current section when nothing is hovered.
  useLayoutEffect(() => {
    const place = () => {
      const ink = inkRef.current
      const link = navRef.current?.querySelector(`a[data-id="${hover || active}"]`)
      if (!ink) return
      if (!link) { ink.style.opacity = 0; return }
      ink.style.width = `${link.offsetWidth}px`
      ink.style.transform = `translateX(${link.offsetLeft}px)`
      ink.style.top = `${link.offsetTop + link.offsetHeight}px`
      ink.style.opacity = 1
    }
    place()
    window.addEventListener('resize', place)
    document.fonts?.ready.then(place)
    return () => window.removeEventListener('resize', place)
  }, [hover, active])

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20)
      // Scroll progress line: grows from 0 to full width as you scroll to the bottom of the page.
      const max = document.documentElement.scrollHeight - window.innerHeight
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      if (barRef.current) barRef.current.style.setProperty('--progress', p)
      let cur = 'home'
      for (const n of NAV) {
        const el = document.getElementById(n.id)
        if (el && el.getBoundingClientRect().top < 140) cur = n.id
      }
      setActive(cur)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll) }
  }, [])

  return (
    <header className={`header ${scrolled ? 'scrolled' : ''}`}>
      <div className="scroll-progress" ref={barRef} aria-hidden="true"><span /></div>
      <div className="container header-in">
        <Logo />
        <nav ref={navRef} className={`nav ${open ? 'open' : ''} ${hover ? 'hovering' : ''}`} aria-label="Primary" onMouseLeave={() => setHover(null)}>
          <span className="nav-ink" ref={inkRef} aria-hidden="true" />
          {NAV.map((n) => (
            <a
              key={n.id}
              href={`#${n.id}`}
              data-id={n.id}
              className={active === n.id ? 'active' : ''}
              onMouseEnter={() => setHover(n.id)}
              onFocus={() => setHover(n.id)}
              onBlur={() => setHover(null)}
              onClick={navClick(n.id, () => setOpen(false))}
            >
              {n.label}
            </a>
          ))}
          <a href={PHONE_HREF} className="btn btn-primary nav-mobile-cta">Book a Session</a>
        </nav>
        <div className="header-actions">
          <div className="header-icons">
            <a href={INSTAGRAM} className="header-icon header-insta" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram"><Icon name="insta" /></a>
            <a href={PHONE_HREF} className="header-icon" aria-label={`Call ${PHONE}`} title={`Call ${PHONE}`}><Icon name="phone" /></a>
          </div>
          <a href={PHONE_HREF} className="btn btn-primary btn-sm header-book">Book<span className="hide-xs">&nbsp;a Session</span></a>
          <button className={`burger ${open ? 'open' : ''}`} aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span /><span /><span />
          </button>
        </div>
      </div>
    </header>
  )
}

function Hero() {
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

function Experiences({ onCheckPricing }) {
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

function Offers() {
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

function Games() {
  const [open, setOpen] = useState(null)
  const [q, setQ] = useState('')
  const platform = PLATFORMS.find((p) => p.id === open)
  const shown = platform ? platform.games.filter(([n, g]) => `${n} ${g}`.toLowerCase().includes(q.trim().toLowerCase())) : []
  const toggle = (id) => { setOpen(open === id ? null : id); setQ('') }
  return (
    <section id="games" className="section">
      <div className="container">
        <Eyebrow>Game list</Eyebrow>
        <h2 className="title-lg">Find your next game</h2>
        <p className="muted mw">Explore our collection of {TOTAL_TITLES} games across PlayStation 4, PlayStation 5 and racing simulators. Choose your platform, discover available titles and find your next favourite game.</p>
        <div className="grid grid-3 platforms">
          {PLATFORMS.map((p) => (
            <button key={p.id} className={`card platform ${open === p.id ? 'open' : ''}`} aria-expanded={open === p.id} onClick={() => toggle(p.id)}>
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
                <input type="search" placeholder={`Search ${platform.tag} games`} value={q} onChange={(e) => setQ(e.target.value)} />
              </label>
            </div>
            {shown.length ? (
              <ul className="catalog-list">
                {shown.map(([name, genre]) => (
                  <li key={name}><strong>{name}</strong><span>{genre}</span></li>
                ))}
              </ul>
            ) : (
              <p className="muted catalog-none">No games match "{q}".</p>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

function Pricing({ tab, setTab }) {
  return (
    <section id="pricing" className="section">
      <div className="container">
        <Eyebrow>Pricing</Eyebrow>
        <h2 className="title-lg">Simple pricing. Serious fun.</h2>
        <p className="muted mw">Choose your gaming experience, pick your session length and enjoy gaming at affordable hourly rates.</p>
        <div className="price-tabs" role="tablist">
          {PRICE_TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
              <Icon name={t.icon} /> {t.label}
            </button>
          ))}
        </div>
        {CONSOLES[tab] ? (() => {
          const c = CONSOLES[tab]
          return (
          <div className="price-panel" key={tab}>
            <div className="card price-hero">
              <div>
                <div className="price-badges"><span className="badge">{c.badge}</span><span className="badge-text">{c.badgeText}</span></div>
                <h3>{c.title}</h3>
                <p className="muted small">{c.specs}</p>
              </div>
              <a href={PHONE_HREF} className="btn btn-primary btn-lg"><Icon name="ticket" /> {c.book}</a>
            </div>
            <div className="card rate-table-wrap">
              <table className="rate-table">
                <thead>
                  <tr><th>Time</th>{c.rates.cols.map((col) => <th key={col}>{col}</th>)}</tr>
                </thead>
                <tbody>
                  {c.rates.rows.map(([time, prices]) => (
                    <tr key={time}>
                      <th scope="row">{time}</th>
                      {prices.map((p, i) => (
                        <td key={i} data-label={c.rates.cols[i]} className={i === 0 ? 'hl' : i === prices.length - 1 ? 'gold' : ''}>₹{p}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          )
        })() : (
          <div className="price-panel price-panel-1" key="g29">
            <div className="card rig-card">
              <div className="rig-top"><span className="badge">2 Rigs Available</span><Icon name="wheel" className="icon hl" /></div>
              <h3>Logitech Racing Simulators</h3>
              <p className="muted small">Dual-motor force feedback wheel, responsive floor pedals, and racing bucket cockpit.</p>
              <p className="rig-price"><span className="big-price">₹120</span> <span className="small muted">/ hour</span></p>
              <ul className="ticks">
                <li><Icon name="check" /> Compatible with Gran Turismo 7, F1 24, Assetto Corsa Competizione</li>
                <li><Icon name="check" /> Realistic paddle shifters &amp; 900-degree rotation</li>
              </ul>
              <a href={PHONE_HREF} className="btn btn-primary btn-lg btn-wide"><Icon name="ticket" /> Book Racing Simulator</a>
            </div>
          </div>
        )}
        <div className="card rig-card weekly-card">
          <div className="weekly-intro">
            <div className="rig-top"><span className="badge">Weekly Offers</span><Icon name="percent" className="icon hl" /></div>
            <h3>Weekday Gaming Deals</h3>
            <p className="muted small">Make your weekdays more exciting with special gaming offers every Monday to Friday afternoon.</p>
          </div>
          <div className="weekly-deal">
            <ul className="specials">
              <li>
                <div><strong>{WEEKLY_OFFER.title}</strong><small>{WEEKLY_OFFER.sub}</small></div>
                <span className="special-price gold">{WEEKLY_OFFER.price}</span>
              </li>
            </ul>
            <a href={PHONE_HREF} className="btn btn-primary btn-lg btn-wide"><Icon name="ticket" /> Book Gaming Session</a>
          </div>
        </div>
      </div>
    </section>
  )
}

function Why() {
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

function Lounge() {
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

function Menu() {
  const cats = Object.keys(MENU)
  const [cat, setCat] = useState(cats[0])
  return (
    <section id="menu" className="section">
      <div className="container">
        <div className="section-head">
          <Eyebrow>Fuel the game</Eyebrow>
          <div className="tabs" role="tablist">
            {cats.map((c) => (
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

function About() {
  return (
    <section id="about" className="section about">
      <div className="container">
        <span className="about-eyebrow">// The Level X Standard</span>
        <h2 className="about-title">
          <span>The first luxury</span>
          <span className="hl">cafe on Jail Road,</span>
          <span className="hl">Nashik.</span>
        </h2>
        <p className="about-lead">
          Nashik deserved a proper esports arena, not a few consoles squeezed into a corner. So we built one, with PS4 and PS5
          zones, G29 racing simulators and food served to your seat.
        </p>
      </div>
    </section>
  )
}

function Faq() {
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

function Location() {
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

function Cta() {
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

function BackToTop() {
  const [show, setShow] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    const onScroll = () => {
      setShow(window.scrollY > 600)
      // The ring around the button fills with your scroll progress.
      const max = document.documentElement.scrollHeight - window.innerHeight
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0
      ref.current?.style.setProperty('--progress', p)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll) }
  }, [])
  return (
    <button
      ref={ref}
      className={`to-top ${show ? 'show' : ''}`}
      aria-label="Back to top"
      title="Back to top"
      tabIndex={show ? 0 : -1}
      onClick={() => scrollToTarget(0)}
    >
      <Icon name="up" />
    </button>
  )
}

function Footer() {
  const links = [['Experiences', 'experiences'], ['Game List', 'games'], ['Pricing', 'pricing'], ...(SHOW_COMBOS ? [['Combos', 'offers']] : []), ['The Lounge', 'lounge'], ...(SHOW_ABOUT ? [['About', 'about']] : []), ...(SHOW_MENU ? [['Menu', 'menu']] : []), ['Location', 'location']]
  return (
    <footer className="footer">
      <div className="container footer-main">
        <div className="footer-brand">
          <a href="#home" className="footer-emblem" onClick={navClick('home')} aria-label="Level X Esport Arena, back to top">
            <img src="/brand/logo-emblem.webp" alt="Level X Esport Arena logo" width="540" height="462" loading="lazy" />
          </a>
          <p className="footer-slogan">Where Gaming Meets Greatness.</p>
          <p className="footer-tagline">Your gaming destination in Nashik for PlayStation gaming, racing simulators and multiplayer entertainment.</p>
          <div className="footer-social">
            <a href={INSTAGRAM} className="header-icon" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram"><Icon name="insta" /></a>
            <a href={PHONE_HREF} className="header-icon" aria-label={`Call ${PHONE}`} title={`Call ${PHONE}`}><Icon name="phone" /></a>
            <a href={`mailto:${EMAIL}`} className="header-icon" aria-label="Email us" title="Email us"><Icon name="mail" /></a>
            <a href={MAPS} className="header-icon" target="_blank" rel="noreferrer" aria-label="Open in Google Maps" title="Google Maps"><Icon name="pin" /></a>
          </div>
        </div>

        <nav className="footer-col" aria-label="Footer">
          <h4>Explore</h4>
          <ul className="footer-links">
            {links.map(([l, id]) => <li key={id}><a href={`#${id}`} onClick={navClick(id)}>{l}</a></li>)}
          </ul>
        </nav>

        <div className="footer-col">
          <h4>Visit us</h4>
          <ul className="footer-info">
            <li><Icon name="pin" /><span>{ADDRESS}</span></li>
            <li><Icon name="clock" /><span>{HOURS}</span></li>
            <li><Icon name="arrow" /><a href={MAPS} target="_blank" rel="noreferrer">Get directions</a></li>
          </ul>
        </div>

        <div className="footer-col">
          <h4>Contact</h4>
          <ul className="footer-info">
            <li><Icon name="phone" /><a href={PHONE_HREF}>{PHONE}</a></li>
            <li><Icon name="mail" /><a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
          </ul>
          <a href={PHONE_HREF} className="btn btn-primary footer-cta"><Icon name="ticket" /> Book a Session</a>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-in">
          <span>© {new Date().getFullYear()} Level X Esport Arena · Jail Road, Nashik</span>
        </div>
      </div>
    </footer>
  )
}

// Cookie consent popup. The choice is kept in this browser ('all', 'declined' or 'necessary').
// The site sets no tracking cookies today; read getCookieChoice() before adding analytics later.
const COOKIE_KEY = 'levelx-cookie-choice'
function getCookieChoice() {
  try { return localStorage.getItem(COOKIE_KEY) } catch { return null }
}

function CookieConsent() {
  const [show, setShow] = useState(false)
  const [privacy, setPrivacy] = useState(false)
  useEffect(() => {
    if (getCookieChoice()) return
    const t = setTimeout(() => setShow(true), 800)
    return () => clearTimeout(t)
  }, [])
  useEffect(() => {
    if (!privacy) return
    const onKey = (e) => { if (e.key === 'Escape') setPrivacy(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [privacy])
  const choose = (value) => {
    try { localStorage.setItem(COOKIE_KEY, value) } catch { /* private mode: just close */ }
    setShow(false)
  }
  return (
    <>
      {show && (
        <div className="cookie" role="dialog" aria-live="polite" aria-label="Cookie consent">
          <p>We use cookies to run the site. <button type="button" className="cookie-link" onClick={() => setPrivacy(true)}>Privacy</button></p>
          <div className="cookie-btns">
            <button type="button" className="cookie-btn cookie-accept" onClick={() => choose('all')}>Accept</button>
            <button type="button" className="cookie-btn cookie-decline" onClick={() => choose('declined')}>Decline</button>
          </div>
          <button type="button" className="cookie-necessary" onClick={() => choose('necessary')}>Allow necessary only</button>
        </div>
      )}
      {privacy && (
        <div className="privacy-backdrop" onClick={() => setPrivacy(false)}>
          <div className="privacy" role="dialog" aria-modal="true" aria-labelledby="privacy-title" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="privacy-close" aria-label="Close" onClick={() => setPrivacy(false)}>×</button>
            <h3 id="privacy-title">Privacy</h3>
            <p>This website only keeps what it needs to work, such as your cookie choice, which is saved in your own browser.</p>
            <p>We don&apos;t use advertising or tracking cookies, and we don&apos;t sell or share your information.</p>
            <p>Questions? Email us at <a href={`mailto:${EMAIL}`}>{EMAIL}</a> or call <a href={PHONE_HREF}>{PHONE}</a>.</p>
          </div>
        </div>
      )}
    </>
  )
}

export default function App() {
  const [priceTab, setPriceTab] = useState('ps4')

  // Smooth, gliding wheel scrolling with a little momentum.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true, anchors: true })
    let id = requestAnimationFrame(function raf(time) { lenis?.raf(time); id = requestAnimationFrame(raf) })
    return () => { cancelAnimationFrame(id); lenis?.destroy(); lenis = null }
  }, [])
  useEffect(() => {
    // Scroll animations: headings and text rise into view; card grids bring their cards in one after another.
    const STAGGER = '.grid, .why-grid, .faq-grid, .price-tabs, .price-panel, .row'
    const els = document.querySelectorAll('.section .container > *, .cta')
    const timers = []
    const show = (el) => {
      if (el.classList.contains('in')) return
      el.classList.add('in')
      obs.unobserve(el)
      if (el.classList.contains('stagger')) {
        // Once every card is in, drop the stagger delays so hover effects respond instantly.
        timers.push(setTimeout(() => el.classList.remove('stagger'), 900 + el.children.length * 90))
      }
    }
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) show(e.target) }),
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    )
    // A fast jump (menu link, scrollbar drag) can skip right past a section without it ever
    // touching the screen; reveal everything above the fold so nothing is left invisible.
    let raf = 0
    const sweep = () => {
      raf = 0
      document.querySelectorAll('.reveal:not(.in)').forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.92) show(el)
      })
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(sweep) }
    window.addEventListener('scroll', onScroll, { passive: true })
    els.forEach((el) => {
      el.classList.add('reveal')
      if (el.matches(STAGGER)) {
        el.classList.add('stagger')
        ;[...el.children].forEach((c, i) => c.style.setProperty('--i', i))
      }
      obs.observe(el)
    })
    return () => { obs.disconnect(); window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); timers.forEach(clearTimeout) }
  }, [])

  return (
    <>
      <div className="bg-grid" aria-hidden="true" />
      <Header />
      <main>
        <Hero />
        <Experiences onCheckPricing={setPriceTab} />
        <Games />
        <Pricing tab={priceTab} setTab={setPriceTab} />
        {SHOW_COMBOS && <Offers />}
        <Why />
        <Lounge />
        {SHOW_ABOUT && <About />}
        {SHOW_MENU && <Menu />}
        {SHOW_FAQ && <Faq />}
        <Location />
        <Cta />
      </main>
      <Footer />
      <BackToTop />
      <CookieConsent />
    </>
  )
}
