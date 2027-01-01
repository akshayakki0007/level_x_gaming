// Model: the admin sidebar menu. An entry with `children` is a group that opens and closes.
// Set soon: false once a section is built. A sub-item with `dot` (grey, purple or red) shows a coloured dot in place of an icon.

const ICONS = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  shop: 'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM9 8h6a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z',
  sliders: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  chip: 'M7 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM9 9h6v6H9zM9 1v4M15 1v4M9 19v4M15 19v4M1 9h4M1 15h4M19 9h4M19 15h4',
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  gift: 'M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z',
  scan: 'M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10',
  pad: 'M6 11h4M8 9v4M15 12h.01M18 10h.01M17.3 5H6.7a4 4 0 0 0-4 3.6L2 15a3 3 0 0 0 5.4 2l1.5-2h6.2l1.5 2a3 3 0 0 0 5.4-2l-.7-6.4A4 4 0 0 0 17.3 5z',
  clock: 'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z',
  calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  chart: 'M3 21h18M6 17V10M11 17V4M16 17v-5M21 17V8',
  comeback: 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
}

export const ADMIN_MENU = [
  { key: 'dashboard', label: 'Dashboard', icon: ICONS.home },
  { key: 'customers', label: 'Customer Details', icon: ICONS.users },
  { key: 'winback', label: 'Win Back', icon: ICONS.comeback },
  {
    key: 'shop-setup', label: 'Shop Setup', icon: ICONS.shop,
    children: [
      { key: 'rate-card', label: 'Rate Card', icon: ICONS.sliders },
      { key: 'resources', label: 'Manage Resources', icon: ICONS.chip },
      { key: 'snacks', label: 'Manage Snacks', icon: ICONS.gift },
      { key: 'live-sessions', label: 'Live Session View', icon: ICONS.scan },
    ],
  },
  {
    key: 'reports', label: 'Reports', icon: ICONS.chart,
    children: [
      { key: 'system-usage', label: 'System Usage', dot: 'grey' },
      { key: 'daily-revenue', label: 'Daily Revenue', dot: 'grey' },
      { key: 'monthly-revenue', label: 'Monthly Revenue', dot: 'grey' },
      { key: 'snacks-report', label: 'Snacks Report', dot: 'grey', soon: true },
      { key: 'expenses', label: 'Expenses', dot: 'red' },
    ],
  },
  { key: 'games', label: 'Game List', icon: ICONS.pad },
  { key: 'offers', label: 'Offers & Hours', icon: ICONS.clock, soon: true },
  { key: 'bookings', label: 'Bookings', icon: ICONS.calendar, soon: true },
]

export const CHEVRON_UP = 'M18 15l-6-6-6 6'

// Every page you can open (groups are not pages), with the group it sits in.
export const ADMIN_PAGES = ADMIN_MENU.flatMap((item) =>
  item.children ? item.children.map((c) => ({ ...c, group: item.key })) : [item],
)

export const findPage = (key) => ADMIN_PAGES.find((p) => p.key === key) || ADMIN_PAGES[0]

// The open page lives in the address, so a refresh or a shared link reopens it: /admin is the Dashboard, /admin/expenses Expenses.
export const pathFor = (key) => (key === ADMIN_PAGES[0].key ? '/admin' : `/admin/${key}`)

/** '/admin/expenses' → 'expenses'; an unknown or missing page → the Dashboard. */
export function pageFromPath(pathname) {
  const key = pathname.replace(/^\/admin\/?/, '').replace(/\/+$/, '')
  return findPage(key).key
}
