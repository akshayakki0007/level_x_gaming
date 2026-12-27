// Controller: Customer Details — list, search, sort, default credit, add/edit form, delete, history and export.
import { useEffect, useState } from 'react'
import {
  addCustomer, customerSessions, deleteCustomer, listCustomers, setDefaultCredit, updateCustomer,
} from '../../models/admin/customersModel.js'
import {
  emptyForm, exportRows, filterCustomers, sortCustomers, toCsv, toCustomerPayload, toForm, validateCustomer,
} from '../../models/admin/customers.js'
import { confirmDialog, notify } from '../../models/admin/dialogs.js'

export function useCustomersController() {
  const [customers, setCustomers] = useState([])
  const [stats, setStats] = useState({ total: 0, new_this_month: 0 })
  const [defaultCredit, setDefault] = useState(0)
  const [creditInput, setCreditInput] = useState('0')
  const [creditSaving, setCreditSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState({ key: 'name', dir: 'asc' })
  const [form, setForm] = useState(null) // { id|null, values, errors, saving, error }
  const [history, setHistory] = useState(null) // { customer, sessions|null, error }

  const apply = (data) => {
    setCustomers(data.customers)
    setStats(data.stats)
    setDefault(data.default_credit)
    setCreditInput(String(data.default_credit))
  }
  const reload = () => listCustomers().then(apply)

  useEffect(() => {
    let live = true
    listCustomers()
      .then((data) => { if (live) apply(data) })
      .catch((e) => { if (live) setLoadError(e.message) })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [])

  const rows = sortCustomers(filterCustomers(customers, search), sort.key, sort.dir, defaultCredit)
  const creditValid = /^\d+(\.\d{1,2})?$/.test(creditInput.trim()) && Number(creditInput) <= 1000000
  const creditChanged = creditValid && Number(creditInput) !== defaultCredit

  async function saveDefaultCredit() {
    if (!creditChanged || creditSaving) return
    setCreditSaving(true)
    try {
      const data = await setDefaultCredit(Number(creditInput))
      setDefault(data.default_credit)
      setCreditInput(String(data.default_credit))
    } catch (e) {
      notify({ title: 'Could not save the credit limit', message: e.message })
    } finally {
      setCreditSaving(false)
    }
  }

  async function saveForm(e) {
    e.preventDefault()
    if (!form || form.saving) return
    const errors = validateCustomer(form.values)
    if (Object.keys(errors).length) return setForm((f) => ({ ...f, errors }))
    setForm((f) => ({ ...f, saving: true, error: '' }))
    try {
      const body = toCustomerPayload(form.values)
      const { customer } = form.id ? await updateCustomer(form.id, body) : await addCustomer(body)
      if (form.id) setCustomers((list) => list.map((c) => (c.id === customer.id ? customer : c)))
      else {
        setCustomers((list) => [...list, customer])
        reload().catch(() => {}) // totals
      }
      setForm(null)
    } catch (err) {
      const errors = Object.fromEntries(Object.entries(err.errors || {}).map(([k, v]) => [k === 'credit_limit' ? 'credit' : k, v[0]]))
      setForm((f) => f && { ...f, saving: false, errors, error: Object.keys(errors).length ? '' : err.message })
    }
  }

  async function remove(c) {
    if (!await confirmDialog({ title: `Delete ${c.name}?`, message: 'Their past sessions stay in the records.', details: [{ label: 'Mobile', value: c.phone }], confirmLabel: 'Delete customer', tone: 'danger' })) return
    try {
      await deleteCustomer(c.id)
      setCustomers((list) => list.filter((x) => x.id !== c.id))
      reload().catch(() => {})
    } catch (e) {
      notify({ title: 'Could not delete the customer', message: e.message })
    }
  }

  async function openHistory(c) {
    setHistory({ customer: c, sessions: null, error: '' })
    try {
      const { sessions } = await customerSessions(c.id)
      setHistory((h) => h?.customer.id === c.id ? { ...h, sessions } : h)
    } catch (e) {
      setHistory((h) => h?.customer.id === c.id ? { ...h, sessions: [], error: e.message } : h)
    }
  }

  function exportExcel() {
    const blob = new Blob([toCsv(exportRows(rows, defaultCredit))], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `customers-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  /** Opens a print-ready table; choose "Save as PDF" in the print dialog. */
  function exportPdf() {
    const [head, ...body] = exportRows(rows, defaultCredit)
    const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch])
    const w = window.open('', '_blank')
    if (!w) return notify({ title: 'Pop-up blocked', message: 'Allow pop-ups for this site to export a PDF.' })
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Customers</title><style>
      body{font:13px system-ui,sans-serif;margin:24px;color:#111}h1{font-size:18px;margin:0 0 4px}p{margin:0 0 16px;color:#555}
      table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #ddd}th{background:#f3f4f6}
    </style></head><body><h1>Customer List</h1><p>${body.length} customers · ${esc(new Date().toLocaleString())}</p>
      <table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${body.map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`)
    w.document.close()
    w.focus()
    w.print()
  }

  return {
    loading, loadError, rows, stats, total: customers.length,
    search, setSearch,
    sort, sortBy: (key) => setSort((s) => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' })),
    defaultCredit, creditInput, setCreditInput, creditValid, creditChanged, creditSaving, saveDefaultCredit,
    form,
    openAdd: () => setForm({ id: null, values: emptyForm(), errors: {}, saving: false, error: '' }),
    openEdit: (c) => setForm({ id: c.id, values: toForm(c), errors: {}, saving: false, error: '' }),
    closeForm: () => setForm((f) => (f?.saving ? f : null)),
    changeForm: (patch) => setForm((f) => ({ ...f, values: { ...f.values, ...patch }, errors: { ...f.errors, ...Object.fromEntries(Object.keys(patch).map((k) => [k, undefined])) }, error: '' })),
    saveForm, remove,
    history, openHistory, closeHistory: () => setHistory(null),
    exportExcel, exportPdf,
  }
}
