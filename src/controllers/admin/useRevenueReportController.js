// Controller: Reports → Daily Revenue (day / range) and Monthly Revenue (month / range) — the picked span, its invoices and totals, search, sort, selection,
// the invoice popup (print / WhatsApp), correcting an invoice, deleting (sessions go back to Billing) and Excel / PDF export.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { deleteInvoice, deleteInvoices, fetchRevenue, updateInvoice } from '../../models/admin/revenueReportModel.js'
import { exportRows, filterInvoices, sortInvoices, tableHtml, validateInvoiceEdit } from '../../models/admin/revenueReport.js'
import { periodFor, periodLabel, shiftDay, todayIso, toCsvText } from '../../models/admin/usageReport.js'
import { invoiceHtml, invoiceText, whatsappUrl } from '../../models/admin/billing.js'
import { formatMoney } from '../../models/admin/stationSession.js'
import { confirmDialog, notify } from '../../models/admin/dialogs.js'

const monthStart = () => `${todayIso().slice(0, 7)}-01`

export function useRevenueReportController({ monthly = false } = {}) {
  const [mode, setMode] = useState(monthly ? 'month' : 'date') // 'date' | 'month' | 'range'
  const [day, setDay] = useState(monthly ? monthStart : todayIso) // in Month mode, the 1st of the month
  const [range, setRange] = useState(() => ({ from: todayIso(), to: todayIso() }))
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [sortDir, setSortDir] = useState('desc')
  const [selected, setSelected] = useState(() => new Set())
  const [viewing, setViewing] = useState(null) // invoice in the popup
  const [edit, setEdit] = useState(null) // { inv, form: { name, phone, mode }, errors, saving, error }
  const seq = useRef(0)

  const period = periodFor(mode, day, range)

  const load = useCallback(async (from, to) => {
    const id = ++seq.current
    setLoading(true)
    try {
      const res = await fetchRevenue(from, to)
      if (id !== seq.current) return
      setData(res)
      setError('')
      setSelected((sel) => new Set(res.invoices.map((i) => i.id).filter((i) => sel.has(i))))
    } catch (e) {
      if (id === seq.current) setError(e.message)
    } finally {
      if (id === seq.current) setLoading(false)
    }
  }, [])

  useEffect(() => { load(period.from, period.to) }, [load, period.from, period.to])
  const reload = () => load(period.from, period.to)

  const rows = useMemo(() => sortInvoices(filterInvoices(data?.invoices ?? [], search), sortDir), [data, search, sortDir])
  const allSelected = rows.length > 0 && rows.every((i) => selected.has(i.id))

  function toggle(id) {
    setSelected((sel) => {
      const next = new Set(sel)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function remove(inv) {
    const ok = await confirmDialog({
      title: `Delete ${inv.number}?`,
      message: 'Its sessions go back to the Billing panel on the Dashboard, to be billed again.',
      details: [{ label: 'Total', value: formatMoney(inv.total) }],
      confirmLabel: 'Delete invoice',
      tone: 'danger',
    })
    if (!ok) return
    try {
      await deleteInvoice(inv.id)
      if (viewing?.id === inv.id) setViewing(null)
      reload()
    } catch (e) {
      notify({ title: 'Could not delete the invoice', message: e.message })
    }
  }

  async function removeSelected() {
    const ids = [...selected]
    if (!ids.length) return
    const ok = await confirmDialog({
      title: `Delete ${ids.length} invoice${ids.length === 1 ? '' : 's'}?`,
      message: 'Their sessions go back to the Billing panel on the Dashboard, to be billed again.',
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (!ok) return
    try {
      await deleteInvoices(ids)
      setSelected(new Set())
      reload()
    } catch (e) {
      notify({ title: 'Could not delete the invoices', message: e.message })
    }
  }

  const openEdit = (inv) => setEdit({ inv, form: { name: inv.customer_name ?? '', phone: inv.customer_phone ?? '', mode: inv.payment_mode }, errors: {}, saving: false, error: '' })

  async function saveEdit(ev) {
    ev?.preventDefault()
    const errors = validateInvoiceEdit(edit.form)
    if (Object.keys(errors).length) return setEdit((e) => ({ ...e, errors }))
    setEdit((e) => ({ ...e, saving: true, errors: {}, error: '' }))
    try {
      const { invoice } = await updateInvoice(edit.inv.id, {
        customer_name: edit.form.name.trim() || null, customer_phone: edit.form.phone.trim() || null, payment_mode: edit.form.mode,
      })
      setEdit(null)
      if (viewing?.id === invoice.id) setViewing(invoice)
      reload()
    } catch (e) {
      setEdit((s) => ({ ...s, saving: false, error: e.message, errors: e.errors ? { name: e.errors.customer_name?.[0], phone: e.errors.customer_phone?.[0], mode: e.errors.payment_mode?.[0] } : {} }))
    }
  }

  function download(name, text, type) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type }))
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  function printPage(html, what) {
    const w = window.open('', '_blank')
    if (!w) return notify({ title: 'Pop-up blocked', message: `Allow pop-ups for this site to ${what}.` })
    w.document.write(html)
    w.document.close()
    w.focus()
    w.print()
  }

  const fileStem = `revenue-${period.from}${period.to === period.from ? '' : `_${period.to}`}`

  return {
    mode, day, range, period, data, loading, error, rows, search, sortDir, selected, allSelected, viewing, edit,
    setMode,
    setDay: (v) => v && setDay(v),
    setRangeFrom: (v) => setRange((r) => ({ ...r, from: v })),
    setRangeTo: (v) => setRange((r) => ({ ...r, to: v })),
    setMonth: (m) => setDay((d) => `${d.slice(0, 4)}-${m}-01`),
    setYear: (y) => setDay((d) => `${y}-${d.slice(5, 7)}-01`),
    prev: () => setDay((d) => shiftDay(mode, d, -1)),
    next: () => setDay((d) => shiftDay(mode, d, 1)),
    today: () => { setDay(monthly ? monthStart() : todayIso()); setRange({ from: todayIso(), to: todayIso() }) },
    refresh: reload,
    setSearch,
    toggleSort: () => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc')),
    toggle,
    toggleAll: () => setSelected(allSelected ? new Set() : new Set(rows.map((i) => i.id))),
    view: setViewing,
    closeView: () => setViewing(null),
    print: () => printPage(invoiceHtml(viewing), 'print the invoice'),
    whatsapp: () => window.open(whatsappUrl(viewing.customer_phone, invoiceText(viewing)), '_blank', 'noopener'),
    remove,
    removeSelected,
    openEdit,
    closeEdit: () => setEdit(null),
    setEditField: (k, v) => setEdit((e) => ({ ...e, form: { ...e.form, [k]: v } })),
    saveEdit,
    exportExcel: () => download(`${fileStem}.csv`, toCsvText(exportRows(rows)), 'text/csv;charset=utf-8'),
    exportPdf: () => printPage(tableHtml(monthly ? 'Monthly Revenue' : 'Daily Revenue', `${periodLabel(period)} · ${rows.length} invoice${rows.length === 1 ? '' : 's'}`, exportRows(rows)), 'export a PDF'),
  }
}
