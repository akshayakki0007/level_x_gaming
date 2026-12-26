// Controller: the floating back-to-top button. Its ring fills with your scroll progress.
import { useRef, useState } from 'react'
import { scrollProgress, scrollToTarget, useScrollListener } from './scrollController.js'

export function useBackToTop() {
  const [show, setShow] = useState(false)
  const ref = useRef(null)
  useScrollListener(() => {
    setShow(window.scrollY > 600)
    ref.current?.style.setProperty('--progress', scrollProgress())
  })
  return { show, ref, toTop: () => scrollToTarget(0) }
}
