// Controller: admin dashboard — current section, mobile menu and API status.
import { useEffect, useState } from 'react'
import { checkApiHealth } from '../../models/admin/authModel.js'
import { ADMIN_SECTIONS } from '../../models/admin/sections.js'

export function useDashboardController() {
  const [active, setActive] = useState('dashboard')
  const [menuOpen, setMenuOpen] = useState(false)
  const [apiOnline, setApiOnline] = useState(null) // null = still checking

  useEffect(() => { checkApiHealth().then(setApiOnline) }, [])

  return {
    sections: ADMIN_SECTIONS,
    section: ADMIN_SECTIONS.find((s) => s.key === active),
    active,
    select: (key) => { setActive(key); setMenuOpen(false) },
    menuOpen,
    openMenu: () => setMenuOpen(true),
    closeMenu: () => setMenuOpen(false),
    apiOnline,
  }
}
