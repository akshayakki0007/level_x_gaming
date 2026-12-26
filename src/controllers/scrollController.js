// Controller: smooth scrolling (Lenis) and in-page navigation.
import { useEffect } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

// Stays null when the visitor prefers reduced motion; then the browser's own smooth scroll is used.
let lenis = null

export function scrollToTarget(target) {
  // Lenis already honours the page's scroll-padding-top (room for the fixed header), so no extra offset.
  if (lenis) lenis.scrollTo(target, { duration: 1.4 })
  else if (typeof target === 'number') window.scrollTo({ top: target, behavior: 'smooth' })
  else target.scrollIntoView({ behavior: 'smooth' })
}

export function goToSection(id) {
  const el = document.getElementById(id)
  if (el) scrollToTarget(el)
}

// Click handler for links like <a href="#pricing">: scrolls smoothly, then runs `after` if given.
export const navClick = (id, after) => (e) => {
  e.preventDefault()
  after?.()
  goToSection(id)
}

// Smooth, gliding wheel scrolling with a little momentum.
export function useSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true, anchors: true })
    let id = requestAnimationFrame(function raf(time) { lenis?.raf(time); id = requestAnimationFrame(raf) })
    return () => { cancelAnimationFrame(id); lenis?.destroy(); lenis = null }
  }, [])
}

// 0 at the top of the page, 1 at the bottom.
export function scrollProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight
  return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
}

// Calls `fn` on every scroll and resize, and once straight away.
export function useScrollListener(fn) {
  useEffect(() => {
    fn()
    window.addEventListener('scroll', fn, { passive: true })
    window.addEventListener('resize', fn)
    return () => { window.removeEventListener('scroll', fn); window.removeEventListener('resize', fn) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}
