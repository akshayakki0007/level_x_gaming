// Controller: cookie popup and privacy window.
import { useEffect, useState } from 'react'
import { getCookieChoice, saveCookieChoice } from '../models/cookieConsent.js'

export function useCookieConsentController() {
  const [show, setShow] = useState(false)
  const [privacyOpen, setPrivacyOpen] = useState(false)

  // Show the popup shortly after load, unless the visitor already chose.
  useEffect(() => {
    if (getCookieChoice()) return
    const t = setTimeout(() => setShow(true), 800)
    return () => clearTimeout(t)
  }, [])

  // Esc closes the privacy window.
  useEffect(() => {
    if (!privacyOpen) return
    const onKey = (e) => { if (e.key === 'Escape') setPrivacyOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [privacyOpen])

  const choose = (value) => {
    saveCookieChoice(value)
    setShow(false)
  }

  return {
    show, privacyOpen, choose,
    openPrivacy: () => setPrivacyOpen(true),
    closePrivacy: () => setPrivacyOpen(false),
  }
}
