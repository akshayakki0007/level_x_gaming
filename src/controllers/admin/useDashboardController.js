// Controller: admin dashboard — current page, open menu groups, mobile menu and API status.
import { useEffect, useState } from 'react'
import { checkApiHealth } from '../../models/admin/authModel.js'
import { ADMIN_MENU, findPage } from '../../models/admin/sections.js'

export function useDashboardController() {
  const [active, setActive] = useState('dashboard')
  const [openGroups, setOpenGroups] = useState({ 'shop-setup': true })
  const [menuOpen, setMenuOpen] = useState(false)
  const [apiOnline, setApiOnline] = useState(null) // null = still checking

  useEffect(() => { checkApiHealth().then(setApiOnline) }, [])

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
    apiOnline,
  }
}
