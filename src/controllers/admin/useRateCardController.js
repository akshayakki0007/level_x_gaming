// Controller: Rate Card — game types, search, tick/untick, and each card's unsaved edits.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchGameTypes, saveGameType, setGameTypeActive } from '../../models/admin/rateCardModel.js'
import { changeInterval, duplicateDurations, fixedPrices, fromRows, newRow, setFixedPrice, toRows } from '../../models/admin/rateCardRows.js'

const toDraft = (t) => ({
  name: t.name,
  billing_interval_min: t.billing_interval_min,
  pricing_mode: t.pricing_mode,
  max_players: t.max_players,
  rows: toRows(t.rates),
})

const toPayload = (d) => ({
  name: d.name.trim(),
  billing_interval_min: Number(d.billing_interval_min),
  pricing_mode: d.pricing_mode,
  max_players: Number(d.max_players),
  rates: fromRows(d.rows, Number(d.max_players)),
})

// What a draft would save, ignoring row keys: used to tell if a card has unsaved edits.
const fingerprint = (d) => JSON.stringify(toPayload(d))

function checkDraft(d) {
  if (!d.name.trim()) return 'Enter a game type name.'
  const interval = Number(d.billing_interval_min)
  if (!Number.isInteger(interval) || interval < 1 || interval > 1440) return 'Billing interval must be 1 to 1440 minutes.'
  const max = Number(d.max_players)
  if (!Number.isInteger(max) || max < 1 || max > 10) return 'Max players must be 1 to 10.'
  if (d.pricing_mode === 'custom') {
    const dupes = duplicateDurations(d.rows)
    if (dupes.length) return `${dupes.join(', ')} min is listed more than once.`
  }
  return null
}

export function useRateCardController() {
  const [types, setTypes] = useState([])
  const [drafts, setDrafts] = useState({})
  const [status, setStatus] = useState({}) // id → { saving, toggling, error, saved }
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [toggleError, setToggleError] = useState('')

  const setOne = (id, patch) => setStatus((s) => ({ ...s, [id]: { ...s[id], ...patch } }))
  const replaceType = (t) => setTypes((list) => list.map((x) => (x.id === t.id ? t : x)))

  const fetchAll = useCallback(() => {
    fetchGameTypes()
      .then((list) => {
        setTypes(list)
        setDrafts(Object.fromEntries(list.map((t) => [t.id, toDraft(t)])))
      })
      .catch((e) => setLoadError(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(fetchAll, [fetchAll])

  const reload = () => {
    setLoading(true)
    setLoadError('')
    fetchAll()
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? types.filter((t) => t.name.toLowerCase().includes(q)) : types
  }, [types, query])

  const active = types.filter((t) => t.is_active)

  async function toggle(id) {
    const type = types.find((t) => t.id === id)
    setOne(id, { toggling: true })
    setToggleError('')
    try {
      const updated = await setGameTypeActive(id, !type.is_active)
      replaceType(updated)
      // Unticking throws away unsaved edits; ticking starts from what's saved.
      setDrafts((d) => ({ ...d, [id]: toDraft(updated) }))
      setOne(id, { toggling: false, saved: false, error: '' })
    } catch (e) {
      setOne(id, { toggling: false })
      setToggleError(`Couldn’t update ${type.name}: ${e.message}`)
    }
  }

  const edit = (id, patch) => {
    setDrafts((all) => {
      const d = all[id]
      const next = { ...d, ...patch }
      if ('billing_interval_min' in patch) next.rows = changeInterval(d.rows, d.pricing_mode, d.billing_interval_min, patch.billing_interval_min)
      return { ...all, [id]: next }
    })
    setOne(id, { saved: false, error: '' })
  }

  const editRows = (id, fn) => {
    setDrafts((all) => ({ ...all, [id]: { ...all[id], rows: fn(all[id].rows) } }))
    setOne(id, { saved: false, error: '' })
  }

  async function save(id) {
    const d = drafts[id]
    const problem = checkDraft(d)
    if (problem) return setOne(id, { error: problem })
    setOne(id, { saving: true, error: '' })
    try {
      const updated = await saveGameType(id, toPayload(d))
      replaceType(updated)
      setDrafts((all) => ({ ...all, [id]: toDraft(updated) }))
      setOne(id, { saving: false, saved: true })
    } catch (e) {
      setOne(id, { saving: false, error: e.message })
    }
  }

  const card = (t) => {
    const d = drafts[t.id]
    const s = status[t.id] || {}
    return {
      type: t,
      draft: d,
      ...s,
      dirty: fingerprint(d) !== fingerprint(toDraft(t)),
      players: Array.from({ length: Math.min(Math.max(Number(d.max_players) || 1, 1), 10) }, (_, i) => i + 1),
      fixed: fixedPrices(d.rows, d.billing_interval_min),
      edit: (patch) => edit(t.id, patch),
      setFixed: (players, value) => editRows(t.id, (rows) => setFixedPrice(rows, d.billing_interval_min, players, value)),
      setCell: (key, players, value) =>
        editRows(t.id, (rows) => rows.map((r) => (r.key === key ? { ...r, prices: { ...r.prices, [players]: value } } : r))),
      setDuration: (key, value) => editRows(t.id, (rows) => rows.map((r) => (r.key === key ? { ...r, duration_min: value } : r))),
      addRow: () =>
        editRows(t.id, (rows) => {
          const last = Math.max(0, ...rows.map((r) => Number(r.duration_min) || 0))
          return [...rows, newRow(last + (Number(d.billing_interval_min) || 60))]
        }),
      removeRow: (key) => editRows(t.id, (rows) => rows.filter((r) => r.key !== key)),
      save: () => save(t.id),
      remove: () => toggle(t.id),
    }
  }

  return {
    loading, loadError, reload,
    query, setQuery,
    filtered,
    activeCount: active.length,
    isBusy: (id) => !!status[id]?.toggling,
    toggleError,
    toggle,
    cards: active.map(card),
  }
}
