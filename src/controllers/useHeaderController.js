// Controller: header state — mobile menu, scrolled look, scroll progress line,
// the current section, and the sliding underline under the menu.
import { useLayoutEffect, useRef, useState } from 'react'
import { NAV } from '../models/navigation.js'
import { scrollProgress, useScrollListener } from './scrollController.js'

export function useHeaderController() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState('home')
  const [hover, setHover] = useState(null)
  const barRef = useRef(null)
  const navRef = useRef(null)
  const inkRef = useRef(null)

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

  useScrollListener(() => {
    setScrolled(window.scrollY > 20)
    barRef.current?.style.setProperty('--progress', scrollProgress())
    let cur = 'home'
    for (const n of NAV) {
      const el = document.getElementById(n.id)
      if (el && el.getBoundingClientRect().top < 140) cur = n.id
    }
    setActive(cur)
  })

  return {
    open, scrolled, active, hover, barRef, navRef, inkRef,
    toggleMenu: () => setOpen((o) => !o),
    closeMenu: () => setOpen(false),
    setHover,
  }
}
