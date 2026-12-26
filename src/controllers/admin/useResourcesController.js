// Controller: Manage Resources — list, add form, inline edit, select + bulk delete, and reordering.
import { useEffect, useState } from 'react'
import {
  MAX_PER_ADD, addResources, deleteResource, deleteResources, listResources, saveOrder, updateResource,
} from '../../models/admin/resourcesModel.js'
import { moveItem } from '../../models/admin/resourceOrder.js'

const isWholeIn = (v, min, max) => { const n = Number(v); return v !== '' && Number.isInteger(n) && n >= min && n <= max }

export function useResourcesController() {
  const [types, setTypes] = useState([])
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  // Add form
  const [formOpen, setFormOpen] = useState(true)
  const [name, setName] = useState('')
  const [typeId, setTypeId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // List
  const [selected, setSelected] = useState(() => new Set())
  const [editing, setEditing] = useState(null) // { id, name, typeId, saving, error }
  const [busyIds, setBusyIds] = useState(() => new Set())
  const [dragFrom, setDragFrom] = useState(null)
  const [dragOver, setDragOver] = useState(null)

  useEffect(() => {
    let live = true
    listResources()
      .then((data) => {
        if (!live) return
        setTypes(data.types)
        setResources(data.resources)
        setTypeId(String(data.types[0]?.id ?? ''))
      })
      .catch((e) => { if (live) setLoadError(e.message) })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [])

  const typeOf = (id) => types.find((t) => t.id === id)
  const qtyValid = isWholeIn(quantity, 1, MAX_PER_ADD)
  const canAdd = name.trim() !== '' && !!typeId && qtyValid && !saving

  const resetForm = () => { setName(''); setQuantity('1'); setError('') }

  const add = async (e) => {
    e.preventDefault()
    if (!canAdd) return
    setSaving(true)
    setError('')
    try {
      const data = await addResources({ name: name.trim(), gameTypeId: Number(typeId), quantity: Number(quantity) })
      setResources((r) => [...r, ...data.resources])
      resetForm()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const markBusy = (ids, on) => setBusyIds((s) => {
    const next = new Set(s)
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)))
    return next
  })

  const dropFromState = (ids) => {
    const gone = new Set(ids)
    setResources((r) => r.filter((x) => !gone.has(x.id)))
    setSelected((s) => new Set([...s].filter((id) => !gone.has(id))))
  }

  const remove = async (res) => {
    if (!window.confirm(`Delete ${res.name}?`)) return
    markBusy([res.id], true)
    try {
      await deleteResource(res.id)
      dropFromState([res.id])
    } catch (err) {
      if (err.status === 404) dropFromState([res.id]) // already deleted elsewhere
      else window.alert(err.message)
    } finally {
      markBusy([res.id], false)
    }
  }

  const removeSelected = async () => {
    const ids = [...selected]
    if (!ids.length || !window.confirm(`Delete ${ids.length} selected station${ids.length > 1 ? 's' : ''}?`)) return
    markBusy(ids, true)
    try {
      await deleteResources(ids)
      dropFromState(ids)
    } catch (err) {
      window.alert(err.message)
    } finally {
      markBusy(ids, false)
    }
  }

  const toggleSelect = (id) => setSelected((s) => {
    const next = new Set(s)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })
  const allSelected = resources.length > 0 && selected.size === resources.length
  const toggleSelectAll = () => setSelected(allSelected ? new Set() : new Set(resources.map((r) => r.id)))

  const startEdit = (res) => setEditing({ id: res.id, name: res.name, typeId: String(res.game_type_id), saving: false, error: '' })
  const cancelEdit = () => setEditing(null)
  const changeEdit = (patch) => setEditing((e) => ({ ...e, ...patch, error: '' }))
  const saveEdit = async (e) => {
    e.preventDefault()
    if (!editing || !editing.name.trim() || editing.saving) return
    setEditing((x) => ({ ...x, saving: true, error: '' }))
    try {
      const { resource } = await updateResource(editing.id, { name: editing.name.trim(), gameTypeId: Number(editing.typeId) })
      setResources((r) => r.map((x) => (x.id === resource.id ? resource : x)))
      setEditing(null)
    } catch (err) {
      setEditing((x) => x && { ...x, saving: false, error: err.message })
    }
  }

  const move = async (from, to) => {
    const before = resources
    const after = moveItem(before, from, to)
    if (after === before) return
    setResources(after)
    try {
      await saveOrder(after.map((r) => r.id))
    } catch (err) {
      setResources(before)
      window.alert(`Could not save the new order: ${err.message}`)
    }
  }

  const drag = {
    start: (i) => setDragFrom(i),
    over: (i, e) => { e.preventDefault(); if (dragOver !== i) setDragOver(i) },
    drop: (i, e) => { e.preventDefault(); if (dragFrom !== null) move(dragFrom, i); setDragFrom(null); setDragOver(null) },
    end: () => { setDragFrom(null); setDragOver(null) },
    from: dragFrom,
    overIndex: dragOver,
  }

  return {
    types, resources, loading, loadError, typeOf,
    formOpen, toggleForm: () => setFormOpen((o) => !o), cancelForm: () => { resetForm(); setFormOpen(false) },
    name, setName, typeId, setTypeId, quantity, setQuantity, qtyValid, maxPerAdd: MAX_PER_ADD,
    canAdd, saving, error, add,
    selected, toggleSelect, allSelected, toggleSelectAll, removeSelected,
    editing, startEdit, cancelEdit, changeEdit, saveEdit,
    busyIds, remove, move, drag,
  }
}
