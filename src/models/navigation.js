// Model: links in the header menu and the footer.
import { SHOW_ABOUT, SHOW_COMBOS, SHOW_MENU } from './features.js'

export const NAV = [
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

export const FOOTER_LINKS = [
  { label: 'Experiences', id: 'experiences' },
  { label: 'Game List', id: 'games' },
  { label: 'Pricing', id: 'pricing' },
  ...(SHOW_COMBOS ? [{ label: 'Combos', id: 'offers' }] : []),
  { label: 'The Lounge', id: 'lounge' },
  ...(SHOW_ABOUT ? [{ label: 'About', id: 'about' }] : []),
  ...(SHOW_MENU ? [{ label: 'Menu', id: 'menu' }] : []),
  { label: 'Location', id: 'location' },
]
