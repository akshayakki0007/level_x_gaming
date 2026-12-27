// Controller: Manage Resources — list, add form, inline edit, select + bulk delete, and reordering.
import { useEffect, useRef, useState } from 'react'
import {
  addResource, deleteResource, deleteResources, listResources, renameResource, saveOrder,
} from '../../models/admin/resourcesModel.js'
import { DUPLICATE_NAME, isNameTaken } from '../../models/admin/resourceNames.js'
import { moveItem } from '../../models/admin/resourceOrder.js'
import { createLatestOnlyQueue } from '../../models/admin/saveQueue.js'
import { confirmDialog, notify } from '../../models/admin/dialogs.js'

export function useResourcesController() {
  const [types, setTypes] = useState([])
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  // Add form
  const [formOpen, setFormOpen] = useState(true)
  const [name, setName] = useState('')
  const [typeId, setTypeId] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // List
  const [selected, setSelected] = useState(() => new Set())
  const [editing, setEditing] = useState(null) // { id, name, saving, error } — only the name can change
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
    // Sessions start and end on the Dashboard: refresh each station's status when the admin comes back to this tab.
    const refreshStatus = () => listResources()
      .then((data) => {
        if (!live) return
        const status = new Map(data.resources.map((x) => [x.id, x.status]))
        setResources((list) => list.map((x) => (status.has(x.id) ? { ...x, status: status.get(x.id) } : x)))
        setSelected((sel) => new Set([...sel].filter((id) => status.get(id) !== 'busy')))
      })
      .catch(() => {})
    window.addEventListener('focus', refreshStatus)
    return () => { live = false; window.removeEventListener('focus', refreshStatus) }
  }, [])

  // A station with a session running on the Dashboard can't be renamed, deleted or selected.
  const inSession = (res) => res.status === 'busy'

  const typeOf = (id) => types.find((t) => t.id === id)
  const nameTaken = isNameTaken(resources, name)
  const canAdd = name.trim() !== '' && !nameTaken && !!typeId && !saving

  const resetForm = () => { setName(''); setError('') }

  const add = async (e) => {
    e.preventDefault()
    if (!canAdd) return
    setSaving(true)
    setError('')
    try {
      const data = await addResource({ name: name.trim(), gameTypeId: Number(typeId) })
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
    setEditing((e) => (e && gone.has(e.id) ? null : e))
  }

  const remove = async (res) => {
    if (!await confirmDialog({ title: `Delete ${res.name}?`, message: 'Its QR code stops working, and its past sessions are deleted too. This can’t be undone.', confirmLabel: 'Delete', tone: 'danger' })) return
    markBusy([res.id], true)
    try {
      await deleteResource(res.id)
      dropFromState([res.id])
    } catch (err) {
      if (err.status === 404) dropFromState([res.id]) // already deleted elsewhere
      else notify({ title: `Could not delete ${res.name}`, message: err.message })
    } finally {
      markBusy([res.id], false)
    }
  }

  const removeSelected = async () => {
    const ids = [...selected]
    if (!ids.length || !await confirmDialog({ title: `Delete ${ids.length} station${ids.length > 1 ? 's' : ''}?`, message: 'Their QR codes stop working, and their past sessions are deleted too. This can’t be undone.', confirmLabel: 'Delete', tone: 'danger' })) return
    markBusy(ids, true)
    try {
      await deleteResources(ids)
      dropFromState(ids)
    } catch (err) {
      notify({ title: 'Could not delete the stations', message: err.message })
    } finally {
      markBusy(ids, false)
    }
  }

  const toggleSelect = (id) => setSelected((s) => {
    if (resources.some((x) => x.id === id && inSession(x))) return s
    const next = new Set(s)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })
  const selectable = resources.filter((x) => !inSession(x))
  const allSelected = selectable.length > 0 && selected.size === selectable.length
  const toggleSelectAll = () => setSelected(allSelected ? new Set() : new Set(selectable.map((r) => r.id)))

  const startEdit = (res) => !inSession(res) && setEditing({ id: res.id, name: res.name, saving: false, error: '' })
  const cancelEdit = () => setEditing(null)
  const changeEdit = (patch) => setEditing((e) => ({ ...e, ...patch, error: '' }))
  const editNameTaken = !!editing && isNameTaken(resources, editing.name, editing.id)
  const saveEdit = async (e) => {
    e.preventDefault()
    if (!editing || !editing.name.trim() || editNameTaken || editing.saving) return
    setEditing((x) => ({ ...x, saving: true, error: '' }))
    try {
      const { resource } = await renameResource(editing.id, editing.name.trim())
      setResources((r) => r.map((x) => (x.id === resource.id ? resource : x)))
      setEditing(null)
    } catch (err) {
      setEditing((x) => x && { ...x, saving: false, error: err.message })
    }
  }

  // Reorders save one at a time (newest order wins). If a save fails, reload the list from the server
  // rather than restoring an old snapshot, so later adds, edits and deletes are kept.
  const resourcesRef = useRef(resources)
  useEffect(() => { resourcesRef.current = resources }, [resources])
  const [orderQueue] = useState(() => createLatestOnlyQueue(saveOrder, (err) => {
    notify({ title: 'Could not save the new order', message: err.message })
    listResources().then((data) => setResources(data.resources)).catch(() => {})
  }))

  const move = (from, to) => {
    const before = resourcesRef.current
    const after = moveItem(before, from, to)
    if (after === before) return
    resourcesRef.current = after
    setResources(after)
    orderQueue.push(after.map((r) => r.id))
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
    name, setName, nameTaken, typeId, setTypeId, duplicateMessage: DUPLICATE_NAME,
    canAdd, saving, error, add,
    selected, toggleSelect, allSelected, canSelectAll: selectable.length > 0, toggleSelectAll, removeSelected, inSession,
    editing, editNameTaken, startEdit, cancelEdit, changeEdit, saveEdit,
    busyIds, remove, move, drag,
  }
}
