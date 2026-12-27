// Controller: Shop Setup → Manage Snacks — the item list and search, the Add / Edit form at the top, and deleting an item.
import { useEffect, useMemo, useState } from 'react'
import { createSnack, deleteSnack, fetchSnacks, updateSnack } from '../../models/admin/snacksModel.js'
import { emptySnackForm, filterSnacks, snackForm, snackPayload, validateSnack } from '../../models/admin/snacks.js'
import { formatMoney } from '../../models/admin/stationSession.js'
import { confirmDialog, notify } from '../../models/admin/dialogs.js'

const FIELD = { name: 'name', sale_price: 'sale', purchase_price: 'purchase' }

export function useSnacksController() {
  const [snacks, setSnacks] = useState(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(true) // the form card
  const [editing, setEditing] = useState(null) // the item being changed, or null when adding
  const [values, setValues] = useState(emptySnackForm)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const load = () => fetchSnacks().then((r) => { setSnacks(r.snacks); setError('') }, (e) => setError(e.message))
  useEffect(() => { load() }, [])

  const rows = useMemo(() => filterSnacks(snacks ?? [], search), [snacks, search])

  function reset(keepOpen) {
    setEditing(null)
    setValues(emptySnackForm())
    setErrors({})
    setFormError('')
    setOpen(keepOpen)
  }

  async function save(ev) {
    ev?.preventDefault()
    const errs = validateSnack(values)
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    setFormError('')
    try {
      const { snack } = editing ? await updateSnack(editing.id, snackPayload(values)) : await createSnack(snackPayload(values))
      setSnacks((list) => [...list.filter((x) => x.id !== snack.id), snack].sort((a, b) => a.name.localeCompare(b.name)))
      reset(true) // ready for the next item
    } catch (e) {
      const errs = e.fieldErrors?.(FIELD) ?? {}
      setErrors(errs)
      if (!Object.keys(errs).length) setFormError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function remove(s) {
    const ok = await confirmDialog({
      title: `Delete ${s.name}?`,
      message: 'It is removed from the snacks menu.',
      details: [{ label: 'Sale price', value: formatMoney(s.sale_price) }],
      confirmLabel: 'Delete',
      tone: 'danger',
    })
    if (!ok) return
    try {
      await deleteSnack(s.id)
      setSnacks((list) => list.filter((x) => x.id !== s.id))
      if (editing?.id === s.id) reset(true)
    } catch (e) {
      notify({ title: 'Could not delete the item', message: e.message })
    }
  }

  return {
    snacks, rows, error, search, open, editing, values, errors, saving, formError,
    setSearch,
    openAdd: () => reset(true),
    close: () => reset(false),
    edit: (s) => { setEditing(s); setValues(snackForm(s)); setErrors({}); setFormError(''); setOpen(true) },
    setField: (k, v) => { setValues((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })) },
    save,
    remove,
  }
}
