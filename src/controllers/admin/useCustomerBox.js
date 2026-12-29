// Controller: the customer details box under a running station card.
// Typed values save when a box loses focus. Typing a name suggests existing customers;
// a known 10-digit number fills in the name. A change made on another device shows up while nothing is typed here.
import { useEffect, useRef, useState } from 'react'
import { cleanPhone, PHONE_RE } from '../../models/admin/customers.js'
import { listCustomers } from '../../models/admin/customersModel.js'
import { useSyncedField } from './useSyncedField.js'

const LOOKUP_DELAY = 250

export function useCustomerBox(session, save) {
  const [open, setOpen] = useState(false) // starts closed; the header shows the name and phone once entered
  const fields = {
    customer_name: useSyncedField(session.customer_name),
    customer_phone: useSyncedField(session.customer_phone),
    note: useSyncedField(session.note),
  }
  const name = fields.customer_name.value
  const phone = fields.customer_phone.value
  const note = fields.note.value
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

  /** Save what was typed in these boxes (nothing for a box only clicked in and out). */
  const saveFields = (...keys) => {
    const body = Object.fromEntries(keys.map((k) => [k, fields[k].toSave()]).filter(([, v]) => v !== undefined))
    keys.forEach((k) => fields[k].done())
    if (Object.keys(body).length) save(body)
  }

  return {
    open, toggle: () => setOpen((o) => !o),
    name, phone, note, suggestions,
    phoneInvalid: phone !== '' && !PHONE_RE.test(phone),
    setName(v) { fields.customer_name.set(v); setQuery(v); if (v.trim().length < 2) setSuggestions([]) },
    async setPhone(v) {
      const p = cleanPhone(v)
      fields.customer_phone.set(p)
      if (PHONE_RE.test(p) && !name.trim()) {
        try {
          const d = await listCustomers({ search: p, limit: 1 })
          const known = d.customers.find((c) => c.phone === p)
          if (known) fields.customer_name.set((n) => n.trim() ? n : known.name)
        } catch { /* lookup is only a convenience */ }
      }
    },
    setNote: (v) => fields.note.set(v),
    pick(c) {
      setSuggestions([]); setQuery('')
      const picked = { customer_name: c.name, customer_phone: c.phone }
      for (const [k, v] of Object.entries(picked)) { fields[k].set(v); fields[k].done() }
      const body = Object.fromEntries(Object.entries(picked).filter(([k, v]) => (session[k] ?? '') !== v))
      if (Object.keys(body).length) save(body)
    },
    closeSuggestions: () => setTimeout(() => setSuggestions([]), 150), // after a click on a suggestion
    blurName: () => saveFields('customer_name'),
    blurPhone: () => {
      if (phone === '' || PHONE_RE.test(phone)) saveFields('customer_name', 'customer_phone')
    },
    blurNote: () => saveFields('note'),
  }
}
