// Controller: scroll animations. Headings and text rise into view; card grids bring their cards in one after another.
import { useEffect } from 'react'

const TARGETS = '.section .container > *, .cta'
const STAGGER = '.grid, .why-grid, .faq-grid, .price-tabs, .price-panel, .row'

export function useRevealOnScroll() {
  useEffect(() => {
    const els = document.querySelectorAll(TARGETS)
    const timers = []
    const show = (el) => {
      if (el.classList.contains('in')) return
      el.classList.add('in')
      obs.unobserve(el)
      if (el.classList.contains('stagger')) {
        // Once every card is in, drop the stagger delays so hover effects respond instantly.
        timers.push(setTimeout(() => el.classList.remove('stagger'), 900 + el.children.length * 90))
      }
    }
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) show(e.target) }),
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    )
    // A fast jump (menu link, scrollbar drag) can skip right past a section without it ever
    // touching the screen; reveal everything above the fold so nothing is left invisible.
    let raf = 0
    const sweep = () => {
      raf = 0
      document.querySelectorAll('.reveal:not(.in)').forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.92) show(el)
      })
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(sweep) }
    window.addEventListener('scroll', onScroll, { passive: true })
    els.forEach((el) => {
      el.classList.add('reveal')
      if (el.matches(STAGGER)) {
        el.classList.add('stagger')
        ;[...el.children].forEach((c, i) => c.style.setProperty('--i', i))
      }
      obs.observe(el)
    })
    return () => { obs.disconnect(); window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); timers.forEach(clearTimeout) }
  }, [])
}
