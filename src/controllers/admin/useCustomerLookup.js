// Controller: looks up the phone number typed in Billing against Customer Details.
// From 3 digits it lists matching customers to pick from; at 10 digits it says whether the customer exists.
import { useEffect, useRef, useState } from 'react'
import { PHONE_RE } from '../../models/admin/customers.js'
import { listCustomers } from '../../models/admin/customersModel.js'

const DELAY = 250
const MIN_DIGITS = 3

/** status: 'idle' (under 3 digits) | 'searching' | 'matches' | 'found' | 'new' | 'error' */
export function useCustomerLookup(phone, { onFound } = {}) {
  const onFoundRef = useRef(onFound)
  useEffect(() => { onFoundRef.current = onFound })
  const [result, setResult] = useState({ phone: '', matches: [], defaultCredit: 0, rules: null, failed: false })
  const active = phone.length >= MIN_DIGITS

  useEffect(() => {
    if (!active) return undefined
    let live = true
    const t = setTimeout(() => {
      listCustomers({ search: phone, limit: 6 })
        .then((d) => {
          if (!live) return
          // Only numbers that start with what was typed: "987" shouldn't match "...198765".
          const matches = d.customers.filter((c) => c.phone.startsWith(phone))
          setResult({ phone, matches, defaultCredit: d.default_credit ?? 0, rules: d.credit_rules ?? null, failed: false })
          const exact = PHONE_RE.test(phone) && matches.find((c) => c.phone === phone)
          if (exact) onFoundRef.current?.(exact)
        })
        .catch(() => { if (live) setResult({ phone, matches: [], defaultCredit: 0, rules: null, failed: true }) })
    }, DELAY)
    return () => { live = false; clearTimeout(t) }
  }, [phone, active])

  const fresh = active && result.phone === phone
  const found = fresh && PHONE_RE.test(phone) ? result.matches.find((c) => c.phone === phone) ?? null : null
  const status = !active ? 'idle'
    : !fresh ? 'searching'
      : result.failed ? 'error'
        : found ? 'found'
          : PHONE_RE.test(phone) ? 'new'
            : 'matches'

  return { status, found, matches: status === 'matches' ? result.matches : [], defaultCredit: result.defaultCredit, rules: result.rules }
}
