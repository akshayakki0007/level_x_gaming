// Model: text and images for the content sections.
import { PHONE } from './site.js'

export const EXPERIENCES = [
  { title: 'PlayStation 4', text: 'Enjoy favourite PlayStation games with smooth gameplay and an exciting multiplayer experience.', price: 'From ₹100 / hour', img: '/images/contact.jpg', tab: 'ps4' },
  { title: 'PlayStation 5', text: 'Experience next-generation gaming with stunning graphics, responsive gameplay and immersive entertainment.', price: 'From ₹150 / hour', img: '/images/intro.jpg', tab: 'ps5' },
  { title: 'Racing Simulators', text: 'Get behind the wheel with Logitech G29 steering wheels, responsive pedals and immersive driving simulations.', price: 'From ₹120 / hour', img: '/images/mission.jpg', tab: 'g29' },
  { title: 'Gaming Tournaments', text: 'Challenge friends, compete with other players and show off your skills in exciting gaming competitions.', price: 'Coming soon', img: '/images/about.jpg', link: 'instagram' },
]

export const COMBOS = [
  { label: 'Gamer fuel', title: '₹279', text: '1 hour on a PC, a burger and a soft drink.', icon: 'pc' },
  { label: 'Squad feast', title: '₹899', text: '5 burgers, 2 large fries and 5 drinks for the whole squad.', icon: 'squad' },
  { label: 'Late night grind', title: '₹449', text: '3 hours on a PC, cheese Maggi and a cold coffee.', icon: 'clock' },
  { label: 'Tournament seat', title: 'FROM ₹99', text: 'Weekend cups with prizes. Watch Instagram for dates.', icon: 'trophy' },
]

export const WHY = [
  { icon: 'pad', text: 'Ultimate Gaming Performance', desc: 'Powerful consoles and smooth gameplay for an exceptional gaming experience.' },
  { icon: 'tv', text: 'Immersive 4K Gaming Displays', desc: 'Stunning visuals, vibrant colours and incredible detail on large screens.' },
  { icon: 'wheel', text: 'Racing steering wheel and pedal set', desc: 'Feel every turn and experience the thrill of virtual racing.' },
  { icon: 'food', text: 'Food and drinks available', desc: 'Take a break between games and enjoy refreshments with friends.' },
]

export const LOUNGE = [
  { label: 'PS4 Gaming Zone', img: '/images/vision-2.jpg', text: 'Enjoy multiplayer classics and your favourite PlayStation games.' },
  { label: 'PS5 Gaming Zone', img: '/images/vision-1.jpg', text: 'Experience next-generation gaming and premium entertainment.' },
  { label: 'Racing Zone', img: '/images/mission.jpg', text: 'Get behind the wheel and experience the excitement of virtual racing.' },
]

export const FAQ = [
  ['How much does it cost per hour?', 'Gaming PCs start at ₹120 an hour, PlayStation 5 at ₹150 an hour, and the five-seat squad room at ₹500 an hour.'],
  ['Do I need a membership?', 'No. Walk in solo or with your squad and pay by the hour.'],
  ['Can I eat while I play?', 'Yes. Snacks, meals and drinks are served right to your station, so you never leave the match.'],
  ['How do I book?', `Walk in any day during opening hours. To hold a station, call ${PHONE}.`],
]
