// Controller: Dashboard Billing panel — finished sessions, selection, discount, customer, invoice preview and payment.
import { useCallback, useEffect, useState } from 'react'
import {
  adjustmentError, billTotals, emptyAdjustment, invoiceHtml, invoiceText, paidReceiptUrl, toAdjustmentPayload, whatsappUrl,
} from '../../models/admin/billing.js'
import {
  continueSession, discardSession, editPlayAmount, listBilling, payInvoice, previewInvoice,
} from '../../models/admin/billingModel.js'
import { cleanPhone, PHONE_RE } from '../../models/admin/customers.js'
import { useCustomerLookup } from './useCustomerLookup.js'
import { confirmDialog } from '../../models/admin/dialogs.js'
import { printHtml } from '../../models/admin/browserExport.js'

const REFRESH_MS = 30000

/** An empty tab to send to WhatsApp once the bill is saved; null if the browser blocked it. */
function openBlankTab() {
  const tab = window.open('', '_blank')
  if (!tab) return null
  tab.opener = null
  tab.document.title = 'Opening WhatsApp…'
  tab.document.body.textContent = 'Opening WhatsApp…'
  return tab
}

export function useBillingController({ onStationsChanged, refreshKey }) {
  const [sessions, setSessions] = useState([])
  const [revenue, setRevenue] = useState(0)
  const [showRevenue, setShowRevenue] = useState(false)
  const [selected, setSelected] = useState(() => new Set())
  const [adj, setAdj] = useState(emptyAdjustment)
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [edit, setEdit] = useState(null) // { session, value, error, saving }
  const [invoice, setInvoice] = useState(null) // { data, request, mode, error, saving, tried }

  const reload = useCallback(() => listBilling()
    .then((data) => {
      setSessions(data.sessions)
      setRevenue(data.revenue_today)
      setSelected((sel) => new Set([...sel].filter((id) => data.sessions.some((s) => s.id === id))))
    })
    .catch((e) => setError(e.message)), [])

  // Load now, after each Done (refreshKey), every 30 s and on tab focus (sessions finished on another device).
  useEffect(() => {
    reload()
    const t = setInterval(reload, REFRESH_MS)
    window.addEventListener('focus', reload)
    return () => { clearInterval(t); window.removeEventListener('focus', reload) }
  }, [reload, refreshKey])

  const chosen = sessions.filter((s) => selected.has(s.id))
  const totals = billTotals(chosen, adj)
  const adjError = adjustmentError(adj)
  const phoneInvalid = phone !== '' && !PHONE_RE.test(phone)
  const [autoName, setAutoName] = useState('') // the name the lookup filled in, so a typed name is never overwritten
  // A known 10-digit number fills the name, unless the admin typed one themselves.
  const lookup = useCustomerLookup(phone, {
    onFound: (c) => {
      if (name.trim() === '' || name === autoName) { setName(c.name); setAutoName(c.name) }
    },
  })
  const canGenerate = chosen.length > 0 && !adjError && !phoneInvalid && !busy

  // Selecting a session with a customer fills empty customer boxes.
  const fillCustomer = (s) => {
    if (!s) return
    if (!phone && s.customer_phone) setPhone(s.customer_phone)
    if (!name && s.customer_name) setName(s.customer_name)
  }
  const toggle = (s) => {
    const on = !selected.has(s.id)
    setSelected((sel) => { const n = new Set(sel); if (on) n.add(s.id); else n.delete(s.id); return n })
    if (on) fillCustomer(s)
  }
  const allSelected = sessions.length > 0 && chosen.length === sessions.length
  const toggleAll = () => {
    if (allSelected) return setSelected(new Set())
    setSelected(new Set(sessions.map((s) => s.id)))
    fillCustomer(sessions.find((s) => s.customer_phone || s.customer_name))
  }

  async function run(call) {
    setBusy(true)
    setError('')
    try { return await call() } catch (e) { setError(e.message); return null } finally { setBusy(false) }
  }

  const request = () => ({
    session_ids: chosen.map((s) => s.id),
    adjustment: toAdjustmentPayload(adj),
    customer_name: name.trim() || null,
    customer_phone: phone || null,
  })

  async function generate() {
    if (!canGenerate) return
    const req = request()
    const data = await run(() => previewInvoice(req))
    if (data) setInvoice({ data: data.invoice, request: req, mode: '', error: '', saving: false, tried: false })
    else reload()
  }

  async function markPaid() {
    if (!invoice || invoice.saving) return
    if (!invoice.mode) return setInvoice((i) => ({ ...i, tried: true, error: 'Choose a payment mode.' }))
    setInvoice((i) => ({ ...i, saving: true, error: '' }))
    // WhatsApp with the receipt opens by itself once paid. The tab opens now, on the click,
    // or the browser's popup blocker would stop it after the wait.
    const wa = invoice.data.customer_phone ? openBlankTab() : null
    try {
      const { invoice: paid } = await payInvoice({ ...invoice.request, payment_mode: invoice.mode })
      const url = paidReceiptUrl(paid)
      if (wa && url) wa.location.href = url
      else wa?.close()
      setInvoice(null) // paid: close the popup (the invoice is in Reports → Daily Revenue)
      setSelected(new Set())
      setAdj(emptyAdjustment())
      setPhone('')
      setName('')
      reload()
    } catch (e) {
      wa?.close()
      setInvoice((i) => ({ ...i, saving: false, error: e.message }))
      reload()
    }
  }

  const print = () => printHtml(invoiceHtml(invoice.data), 'print the invoice')

  return {
    sessions, selected, chosen, totals, allSelected, toggle, toggleAll,
    revenue, showRevenue, toggleRevenue: () => setShowRevenue((v) => !v),
    adj, adjError, setAdj: (patch) => setAdj((a) => ({ ...a, ...patch })),
    phone, setPhone: (v) => setPhone(cleanPhone(v)), phoneInvalid, name, setName, lookup,
    pickCustomer: (c) => { setPhone(c.phone); setName(c.name); setAutoName(c.name) },
    busy, error, canGenerate, generate, reload,

    async continueSession(s) {
      const ok = await run(() => continueSession(s.id))
      if (ok) { await reload(); onStationsChanged() }
    },
    async discard(s) {
      if (!await confirmDialog({ title: `Reset ${s.station}?`, message: 'This finished session is removed and not billed. This can’t be undone.', confirmLabel: 'Reset', tone: 'danger' })) return
      const ok = await run(async () => { await discardSession(s.id); return true })
      if (ok) reload()
    },

    edit,
    openEdit: (s) => setEdit({ session: s, value: String(s.play_amount), error: '', saving: false }),
    closeEdit: () => setEdit((e) => (e?.saving ? e : null)),
    setEditValue: (value) => setEdit((e) => ({ ...e, value, error: '' })),
    async saveEdit(ev) {
      ev.preventDefault()
      const v = edit.value.trim()
      if (!/^\d+(\.\d{1,2})?$/.test(v) || Number(v) > 1000000) return setEdit((e) => ({ ...e, error: 'Enter an amount like 150 or 99.50.' }))
      setEdit((e) => ({ ...e, saving: true }))
      try {
        const { session } = await editPlayAmount(edit.session.id, Number(v))
        setSessions((list) => list.map((x) => (x.id === session.id ? session : x)))
        setEdit(null)
      } catch (e) {
        setEdit((x) => ({ ...x, saving: false, error: e.message }))
      }
    },

    invoice,
    closeInvoice: () => setInvoice((i) => (i?.saving ? i : null)),
    setPaymentMode: (mode) => setInvoice((i) => ({ ...i, mode, error: '' })),
    markPaid, print,
    whatsapp: () => window.open(whatsappUrl(invoice.data.customer_phone, invoiceText(invoice.data)), '_blank', 'noopener'),
  }
}
