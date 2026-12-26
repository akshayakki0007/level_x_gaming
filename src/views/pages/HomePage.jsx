// View: the public website. Wires the controllers to the section views.
import { useState } from 'react'
import { useRevealOnScroll } from '../../controllers/useRevealOnScroll.js'
import { useSmoothScroll } from '../../controllers/scrollController.js'
import { SHOW_ABOUT, SHOW_COMBOS, SHOW_FAQ, SHOW_MENU } from '../../models/features.js'
import { DEFAULT_PRICE_TAB } from '../../models/pricing.js'
import { BackToTop } from '../layout/BackToTop.jsx'
import { CookieConsent } from '../layout/CookieConsent.jsx'
import { Footer } from '../layout/Footer.jsx'
import { Header } from '../layout/Header.jsx'
import { About } from '../sections/About.jsx'
import { Cta } from '../sections/Cta.jsx'
import { Experiences } from '../sections/Experiences.jsx'
import { Faq } from '../sections/Faq.jsx'
import { Games } from '../sections/Games.jsx'
import { Hero } from '../sections/Hero.jsx'
import { Location } from '../sections/Location.jsx'
import { Lounge } from '../sections/Lounge.jsx'
import { Menu } from '../sections/Menu.jsx'
import { Offers } from '../sections/Offers.jsx'
import { Pricing } from '../sections/Pricing.jsx'
import { Why } from '../sections/Why.jsx'

export default function HomePage() {
  // Shared between Experiences ("Check pricing") and Pricing (the tabs).
  const [priceTab, setPriceTab] = useState(DEFAULT_PRICE_TAB)
  useSmoothScroll()
  useRevealOnScroll()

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
