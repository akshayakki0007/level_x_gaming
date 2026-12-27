// Controller: the customer details box under a running station card.
// Typed values save when a box loses focus. Typing a name suggests existing customers;
// a known 10-digit number fills in the name.
import { useEffect, useRef, useState } from 'react'
import { cleanPhone, PHONE_RE } from '../../models/admin/customers.js'
import { listCustomers } from '../../models/admin/customersModel.js'

const LOOKUP_DELAY = 250

export function useCustomerBox(session, save) {
  const [open, setOpen] = useState(false) // starts closed; the header shows the name and phone once entered
  const [name, setName] = useState(session.customer_name ?? '')
  const [phone, setPhone] = useState(session.customer_phone ?? '')
  const [note, setNote] = useState(session.note ?? '')
  const [suggestions, setSuggestions] = useState([])
  const [query, setQuery] = useState('') // name being typed, for suggestions
  const timer = useRef(null)

  useEffect(() => {
    clearTimeout(timer.current)
    if (query.trim().length < 2) return undefined
    let live = true
    timer.current = setTimeout(() => {
      listCustomers({ search: query.trim(), limit: 6 })
        .then((d) => { if (live) setSuggestions(d.customers) })
        .catch(() => {})
    }, LOOKUP_DELAY)
    return () => { live = false; clearTimeout(timer.current) }
  }, [query])

  const changed = (field, value) => (session[field] ?? '') !== value.trim()

  const saveFields = (fields) => {
    const body = Object.fromEntries(Object.entries(fields).filter(([k, v]) => changed(k, v)).map(([k, v]) => [k, v.trim() || null]))
    if (Object.keys(body).length) save(body)
  }

  return {
    open, toggle: () => setOpen((o) => !o),
    name, phone, note, suggestions,
    phoneInvalid: phone !== '' && !PHONE_RE.test(phone),
    setName(v) { setName(v); setQuery(v); if (v.trim().length < 2) setSuggestions([]) },
    async setPhone(v) {
      const p = cleanPhone(v)
      setPhone(p)
      if (PHONE_RE.test(p) && !name.trim()) {
        try {
          const d = await listCustomers({ search: p, limit: 1 })
          const known = d.customers.find((c) => c.phone === p)
          if (known) setName((n) => n.trim() ? n : known.name)
        } catch { /* lookup is only a convenience */ }
      }
    },
    setNote,
    pick(c) {
      setName(c.name); setPhone(c.phone); setSuggestions([]); setQuery('')
      saveFields({ customer_name: c.name, customer_phone: c.phone })
    },
    closeSuggestions: () => setTimeout(() => setSuggestions([]), 150), // after a click on a suggestion
    blurName: () => saveFields({ customer_name: name }),
    blurPhone: () => {
      if (phone === '' || PHONE_RE.test(phone)) saveFields({ customer_name: name, customer_phone: phone })
    },
    blurNote: () => saveFields({ note }),
  }
}
