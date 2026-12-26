// Controller: Rate Card — load game types + stations, the Add Resource form, and deleting a station.
import { useEffect, useState } from 'react'
import { MAX_PER_ADD, addResources, deleteResource, listResources } from '../../models/admin/resourcesModel.js'
import { groupByType } from '../../models/admin/resourceGroups.js'

export function useRateCardController() {
  const [types, setTypes] = useState([])
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [typeId, setTypeId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => {
    let live = true
    listResources()
      .then((data) => { if (live) { setTypes(data.types); setResources(data.resources) } })
      .catch((e) => { if (live) setLoadError(e.message) })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [])

  const qty = Number(quantity)
  const qtyValid = Number.isInteger(qty) && qty >= 1 && qty <= MAX_PER_ADD
  const canAdd = !!typeId && qtyValid && !saving

  const openForm = () => {
    setTypeId((t) => t || String(types[0]?.id ?? ''))
    setError('')
    setFormOpen(true)
  }
  const closeForm = () => { setFormOpen(false); setQuantity('1'); setError('') }

  const add = async (e) => {
    e.preventDefault()
    if (!canAdd) return
    setSaving(true)
    setError('')
    try {
      const data = await addResources(Number(typeId), qty)
      setResources((r) => [...r, ...data.resources])
      closeForm()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const remove = async (resource) => {
    if (!window.confirm(`Delete ${resource.name}?`)) return
    setDeletingId(resource.id)
    try {
      await deleteResource(resource.id)
      setResources((r) => r.filter((x) => x.id !== resource.id))
    } catch (err) {
      window.alert(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  return {
    types, loading, loadError,
    groups: groupByType(types, resources),
    total: resources.length,
    formOpen, openForm, closeForm,
    typeId, setTypeId, quantity, setQuantity, qtyValid, maxPerAdd: MAX_PER_ADD,
    canAdd, saving, error, add,
    remove, deletingId,
  }
}
