// Controller: admin shell — current page, open menu groups and the mobile menu.
import { useState } from 'react'
import { ADMIN_MENU, findPage } from '../../models/admin/sections.js'

export function useDashboardController() {
  const [active, setActive] = useState('dashboard')
  const [openGroups, setOpenGroups] = useState({ 'shop-setup': true })
  const [menuOpen, setMenuOpen] = useState(false)

  const page = findPage(active)

  return {
    menu: ADMIN_MENU,
    page,
    active,
    select: (key) => { setActive(key); setMenuOpen(false) },
    isGroupOpen: (key) => !!openGroups[key],
    isGroupActive: (key) => page.group === key,
    toggleGroup: (key) => setOpenGroups((g) => ({ ...g, [key]: !g[key] })),
    menuOpen,
    openMenu: () => setMenuOpen(true),
    closeMenu: () => setMenuOpen(false),
  }
}
