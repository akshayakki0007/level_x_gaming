// Controller: Reports → Expenses — the month on screen, its figures and entries, the Expense / Income tabs with category
// chips and search, the Add / Edit form (with adding a category on the spot) and deleting an entry.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createCategory, createEntry, deleteEntry, fetchExpenses, updateEntry } from '../../models/admin/expensesModel.js'
import { KIND, categoryChips, emptyForm, entryPayload, filterEntries, formFromEntry, validateEntry } from '../../models/admin/expenses.js'
import { shiftDay, todayIso } from '../../models/admin/usageReport.js'
import { formatMoney } from '../../models/admin/stationSession.js'
import { confirmDialog, notify } from '../../models/admin/dialogs.js'

const NONE = [] // one empty list, so the memos below don't rerun while loading
const FIELD = { title: 'title', category_id: 'category', amount: 'amount', entry_date: 'date', cash_amount: 'cash', online_amount: 'online', notes: 'notes' }

export function useExpensesController() {
  const [month, setMonth] = useState(() => todayIso().slice(0, 7))
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('expense')
  const [chip, setChip] = useState(null) // category id, or null for All
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(null) // { kind, id, values, errors, saving, error, newCat: null | { name, error, saving } }
  const seq = useRef(0)

  const load = useCallback(async (m) => {
    const id = ++seq.current
    setLoading(true)
    try {
      const res = await fetchExpenses(m)
      if (id !== seq.current) return
      setData(res)
      setError('')
    } catch (e) {
      if (id === seq.current) setError(e.message)
    } finally {
      if (id === seq.current) setLoading(false)
    }
  }, [])

  useEffect(() => { load(month) }, [load, month])

  const entries = data?.entries ?? NONE
  const tabEntries = useMemo(() => entries.filter((e) => e.kind === tab), [entries, tab])
  const chips = useMemo(() => categoryChips(tabEntries), [tabEntries])
  const activeChip = chips.some((c) => c.id === chip) ? chip : null // a category with no entries left this month shows All
  const rows = useMemo(() => filterEntries(entries, tab, activeChip, search), [entries, tab, activeChip, search])
  const counts = { expense: data?.expenses.count ?? 0, income: data?.income.count ?? 0 }

  const categories = (kind) => data?.categories[kind] ?? []

  function openAdd(kind) {
    setForm({ kind, id: null, values: emptyForm(categories(kind), todayIso(), month), errors: {}, saving: false, error: '', newCat: null })
  }

  const openEdit = (e) => setForm({ kind: e.kind, id: e.id, values: formFromEntry(e), errors: {}, saving: false, error: '', newCat: null })

  async function save(ev) {
    ev?.preventDefault()
    const errors = validateEntry(form.values)
    if (Object.keys(errors).length) return setForm((f) => ({ ...f, errors }))
    setForm((f) => ({ ...f, saving: true, errors: {}, error: '' }))
    try {
      const body = entryPayload(form.kind, form.values)
      if (form.id) await updateEntry(form.id, body)
      else await createEntry(body)
      setForm(null)
      setTab(form.kind)
      const m = form.values.date.slice(0, 7)
      if (m !== month) setMonth(m) // show the month the entry went into
      else load(month)
    } catch (e) {
      const errs = {}
      for (const [k, v] of Object.entries(e.errors ?? {})) if (FIELD[k]) errs[FIELD[k]] = v[0]
      setForm((f) => ({ ...f, saving: false, errors: errs, error: Object.keys(errs).length ? '' : e.message }))
    }
  }

  async function remove(e) {
    const ok = await confirmDialog({
      title: `Delete “${e.title}”?`,
      message: `This ${KIND[e.kind].label.toLowerCase()} entry is removed from the month’s figures.`,
      details: [{ label: 'Amount', value: formatMoney(e.amount) }],
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (!ok) return
    try {
      await deleteEntry(e.id)
      load(month)
    } catch (err) {
      notify({ title: 'Could not delete the entry', message: err.message })
    }
  }

  async function addCategory() {
    const name = form.newCat.name.trim()
    if (!name) return setForm((f) => ({ ...f, newCat: { ...f.newCat, error: 'Enter a category name.' } }))
    setForm((f) => ({ ...f, newCat: { ...f.newCat, saving: true, error: '' } }))
    try {
      const res = await createCategory(form.kind, name)
      setData((d) => ({ ...d, categories: res.categories }))
      setForm((f) => ({ ...f, newCat: null, values: { ...f.values, categoryId: res.category.id }, errors: { ...f.errors, category: undefined } }))
    } catch (e) {
      setForm((f) => ({ ...f, newCat: { ...f.newCat, saving: false, error: e.errors?.name?.[0] ?? e.message } }))
    }
  }

  return {
    month, data, loading, error, tab, chip: activeChip, chips, search, rows, counts, form,
    categories,
    setMonthPart: (m) => setMonth((cur) => `${cur.slice(0, 4)}-${m}`),
    setYear: (y) => setMonth((cur) => `${y}-${cur.slice(5, 7)}`),
    prev: () => setMonth((m) => shiftDay('month', `${m}-01`, -1).slice(0, 7)),
    next: () => setMonth((m) => shiftDay('month', `${m}-01`, 1).slice(0, 7)),
    refresh: () => load(month),
    setTab: (t) => { setTab(t); setChip(null) },
    setChip,
    setSearch,
    openAdd,
    openEdit,
    close: () => setForm(null),
    setField: (k, v) => setForm((f) => ({ ...f, values: { ...f.values, [k]: v }, errors: { ...f.errors, [k]: undefined } })),
    save,
    remove,
    openNewCat: () => setForm((f) => ({ ...f, newCat: { name: '', error: '', saving: false } })),
    setNewCatName: (name) => setForm((f) => ({ ...f, newCat: { ...f.newCat, name, error: '' } })),
    cancelNewCat: () => setForm((f) => ({ ...f, newCat: null })),
    addCategory,
  }
}
