// Model: the visitor's cookie choice, kept in their own browser ('all', 'declined' or 'necessary').
// The site sets no tracking cookies today; check getCookieChoice() before adding analytics later.

const COOKIE_KEY = 'levelx-cookie-choice'

export function getCookieChoice() {
  try { return localStorage.getItem(COOKIE_KEY) } catch { return null }
}

export function saveCookieChoice(value) {
  try { localStorage.setItem(COOKIE_KEY, value) } catch { /* private mode: nothing saved */ }
}
