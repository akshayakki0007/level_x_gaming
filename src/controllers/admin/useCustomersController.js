// Controller: Customer Details — list, search, sort, default credit, add/edit form, adding credits, delete, history and export.
import { useEffect, useState } from 'react'
import {
  addCustomer, adjustCredits, customerCredits, customerSessions, deleteCustomer, listCustomers, setDefaultCredit, updateCustomer,
} from '../../models/admin/customersModel.js'
import {
  emptyForm, exportRows, filterCustomers, parseCredits, sortCustomers, toCsv, toCustomerPayload, toForm, validateCustomer,
} from '../../models/admin/customers.js'
import { confirmDialog, notify } from '../../models/admin/dialogs.js'
import { downloadText, printHtml } from '../../models/admin/browserExport.js'
import { tableHtml } from '../../models/admin/revenueReport.js'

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

  const [credits, setCredits] = useState(null) // Add credits popup: { customer, value, note, past|null, error, saving }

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

  async function openCredits(c) {
    setCredits({ customer: c, value: '', note: '', past: null, error: '', saving: false })
    const past = await customerCredits(c.id).then((d) => d.adjustments, () => [])
    setCredits((x) => x?.customer.id === c.id ? { ...x, past } : x)
  }

  async function saveCredits(e) {
    e.preventDefault()
    if (!credits || credits.saving) return
    const { value, error } = parseCredits(credits.value, credits.customer.credits)
    if (error) return setCredits((x) => ({ ...x, error }))
    setCredits((x) => ({ ...x, saving: true, error: '' }))
    try {
      const { customer } = await adjustCredits(credits.customer.id, { credits: value, note: credits.note.trim() || null })
      setCustomers((list) => list.map((c) => (c.id === customer.id ? customer : c)))
      setCredits(null)
    } catch (err) {
      setCredits((x) => x && { ...x, saving: false, error: err.message })
    }
  }

  const exportExcel = () => downloadText(`customers-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(exportRows(rows, defaultCredit)))

  /** Opens a print-ready table; choose "Save as PDF" in the print dialog. */
  function exportPdf() {
    const table = exportRows(rows, defaultCredit)
    printHtml(tableHtml('Customer List', `${table.length - 1} customers · ${new Date().toLocaleString()}`, table), 'export a PDF')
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
    credits, openCredits, saveCredits,
    closeCredits: () => setCredits((x) => (x?.saving ? x : null)),
    changeCredits: (patch) => setCredits((x) => ({ ...x, ...patch, error: '' })),
    history, openHistory, closeHistory: () => setHistory(null),
    exportExcel, exportPdf,
  }
}
