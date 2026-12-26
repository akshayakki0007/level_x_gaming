// Model: prices for each console and the weekly offer.

export const PS5_RATES = {
  cols: ['1 Controller', '2 Controllers', '3 Controllers', '4 Controllers'],
  rows: [
    ['1 Hour', [150, 250, 400, 500]],
    ['3 Hours', [450, 800, 1200, 1500]],
    ['5 Hours', [750, 1300, 1800, 2500]],
  ],
}

// PS4 Zone: every PS5 rate minus ₹50 per hour (1 hr −₹50, 3 hrs −₹150, 5 hrs −₹250).
export const PS4_DISCOUNT_PER_HOUR = 50
export const PS4_RATES = {
  cols: PS5_RATES.cols,
  rows: PS5_RATES.rows.map(([time, prices]) => [time, prices.map((p) => p - PS4_DISCOUNT_PER_HOUR * parseInt(time))]),
}

export const CONSOLES = {
  ps5: {
    rates: PS5_RATES, badge: '3 Stations', badgeText: '4K on PlayStation 5', title: 'PlayStation 5 Console Pricing',
    specs: '4K HDR Displays • DualSense Wireless Controllers • Multiplayer Party & Co-Op', book: 'Book PS5',
  },
  ps4: {
    rates: PS4_RATES, badge: 'PS4 Gaming Zone', badgeText: '₹50/hr less than PS5', title: 'PlayStation 4 Console Pricing',
    specs: 'Full HD Displays • DualShock 4 Controllers • All-Time Favourite Games', book: 'Book PS4',
  },
}

export const RACING = {
  badge: '2 Rigs Available',
  title: 'Logitech Racing Simulators',
  specs: 'Dual-motor force feedback wheel, responsive floor pedals, and racing bucket cockpit.',
  price: 120,
  features: ['Compatible with Gran Turismo 7, F1 24, Assetto Corsa Competizione', 'Realistic paddle shifters & 900-degree rotation'],
}

export const PRICE_TABS = [
  { id: 'ps4', label: 'PS4', icon: 'pad' },
  { id: 'ps5', label: 'PS5', icon: 'pad' },
  { id: 'g29', label: 'Racing Simulators', icon: 'wheel' },
]
export const DEFAULT_PRICE_TAB = 'ps4'

// Weekly offer shown at the bottom of the Pricing section.
export const WEEKLY_OFFER = {
  title: 'Monday – Friday (12 PM – 5 PM)',
  sub: 'PS4, PS5 & Racing Simulators',
  price: '50% off',
}
