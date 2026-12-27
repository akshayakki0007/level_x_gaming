// Controller: admin shell — current page (kept in the address: /admin/{page}), open menu groups and the mobile menu.
import { useEffect, useState } from 'react'
import { ADMIN_MENU, findPage, pageFromPath, pathFor } from '../../models/admin/sections.js'

export function useDashboardController() {
  const [active, setActive] = useState(() => pageFromPath(window.location.pathname))
  // Shop Setup starts open, and so does the group of the page opened from the address.
  const [openGroups, setOpenGroups] = useState(() => {
    const { group } = findPage(active)
    return { 'shop-setup': true, ...(group ? { [group]: true } : {}) }
  })
  const [menuOpen, setMenuOpen] = useState(false)

  // Browser Back / Forward move between pages.
  useEffect(() => {
    const onPop = () => setActive(pageFromPath(window.location.pathname))
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const page = findPage(active)

  function select(key) {
    setMenuOpen(false)
    if (key === active) return
    window.history.pushState(null, '', pathFor(key))
    setActive(key)
  }

  return {
    menu: ADMIN_MENU,
    page,
    active,
    select,
    isGroupOpen: (key) => !!openGroups[key],
    isGroupActive: (key) => page.group === key,
    toggleGroup: (key) => setOpenGroups((g) => ({ ...g, [key]: !g[key] })),
    menuOpen,
    openMenu: () => setMenuOpen(true),
    closeMenu: () => setMenuOpen(false),
  }
}
