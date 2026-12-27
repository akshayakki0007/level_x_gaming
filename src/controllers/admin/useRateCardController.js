// Controller: Rate Card — one card per game type that has stations. Each card has three tabs
// (Day Pricing, Accessories, Happy Hours) and saves all of them together.
import { useEffect, useState } from 'react'
import { clearRateCardPrices, listRateCard, saveRateCard } from '../../models/admin/rateCardModel.js'
import {
  DAYS, addAccessory, addPlayer, copyMondayToAll, removeAccessory, removePlayer, toDraft, toPayload,
  toggleHappyDay, updateAccessory, validateDraft,
} from '../../models/admin/rateCardForm.js'
import { confirmDialog } from '../../models/admin/dialogs.js'

// Compare what would be saved, so only real changes light up Save.
const same = (a, b) => JSON.stringify(toPayload(a)) === JSON.stringify(toPayload(b))
let keySeq = 0
const newKey = () => `new${++keySeq}`

export function useRateCardController() {
  const [types, setTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [drafts, setDrafts] = useState({}) // id -> draft being edited
  const [saved, setSaved] = useState({}) // id -> draft as last saved
  const [open, setOpen] = useState({}) // id -> Prices & Settings open
  const [tab, setTab] = useState({}) // id -> 'day' | 'accessories' | 'happy'
  const [status, setStatus] = useState({}) // id -> { saving, error, done }

  useEffect(() => {
    let live = true
    listRateCard()
      .then((data) => {
        if (!live) return
        setTypes(data.types)
        const ds = Object.fromEntries(data.types.map((t) => [t.id, toDraft(t)]))
        setDrafts(ds)
        setSaved(ds)
      })
      .catch((e) => { if (live) setLoadError(e.message) })
      .finally(() => { if (live) setLoading(false) })
    // A session may start or end on the Dashboard meanwhile: refresh which cards are locked, keeping any edits.
    const refreshLocks = () => listRateCard()
      .then((data) => {
        if (!live) return
        const locks = new Map(data.types.map((t) => [t.id, t.live_stations]))
        setTypes((ts) => ts.map((t) => (locks.has(t.id) ? { ...t, live_stations: locks.get(t.id) } : t)))
      })
      .catch(() => {})
    window.addEventListener('focus', refreshLocks)
    return () => { live = false; window.removeEventListener('focus', refreshLocks) }
  }, [])

  // Any edit clears "Saved"/errors — but never the saving flag of a save in flight.
  const touch = (id) => setStatus((x) => (x[id]?.saving ? x : { ...x, [id]: {} }))
  const edit = (id, fn) => { setDrafts((x) => ({ ...x, [id]: fn(x[id]) })); touch(id) }

  const setGridCell = (grid) => (id, day, index, value) => edit(id, (d) => {
    const g = grid === 'happy' ? d.happy.prices : d.prices
    const next = { ...g, [day]: g[day].map((v, i) => (i === index ? value : v)) }
    return grid === 'happy' ? { ...d, happy: { ...d.happy, prices: next } } : { ...d, prices: next }
  })

  const save = async (id) => {
    const d = drafts[id]
    const errors = validateDraft(d)
    if (Object.keys(errors).length) {
      setOpen((o) => ({ ...o, [id]: true }))
      const first = errors.prices ? 'day' : errors.accessories ? 'accessories' : errors.happy ? 'happy' : null
      if (first) setTab((t) => ({ ...t, [id]: first }))
      setStatus((x) => ({ ...x, [id]: { error: 'Please fix the boxes marked in red.' } }))
      return
    }
    setStatus((x) => ({ ...x, [id]: { saving: true } }))
    try {
      const { type } = await saveRateCard(id, toPayload(d))
      const next = toDraft(type)
      setTypes((ts) => ts.map((t) => (t.id === id ? type : t)))
      setDrafts((x) => ({ ...x, [id]: next }))
      setSaved((x) => ({ ...x, [id]: next }))
      setStatus((x) => ({ ...x, [id]: { done: true } }))
    } catch (err) {
      setStatus((x) => ({ ...x, [id]: { error: err.message } }))
    }
  }

  const clearPrices = async (id) => {
    const t = types.find((x) => x.id === id)
    if (!await confirmDialog({ title: `Clear prices for ${t.name}?`, message: 'All day and happy-hour prices are cleared. Accessories and stations stay.', confirmLabel: 'Clear prices', tone: 'danger' })) return
    setStatus((x) => ({ ...x, [id]: { saving: true } }))
    try {
      await clearRateCardPrices(id)
      // Blank only the prices; keep any other unsaved edits on the card.
      const blank = (d) => {
        const empty = Object.fromEntries(DAYS.map(({ n }) => [n, Array(d.players).fill('')]))
        return { ...d, prices: empty, happy: { ...d.happy, prices: empty } }
      }
      setDrafts((x) => ({ ...x, [id]: blank(x[id]) }))
      setSaved((x) => ({ ...x, [id]: blank(x[id]) }))
      setStatus((x) => ({ ...x, [id]: {} }))
    } catch (err) {
      setStatus((x) => ({ ...x, [id]: { error: err.message } }))
    }
  }

  return {
    loading, loadError,
    cards: types.map((t) => {
      const draft = drafts[t.id]
      return {
        type: t, draft,
        errors: draft ? validateDraft(draft) : {},
        dirty: !!draft && !same(draft, saved[t.id]),
        open: !!open[t.id],
        tab: tab[t.id] || 'day',
        status: status[t.id] || {},
      }
    }),
    toggle: (id) => setOpen((o) => ({ ...o, [id]: !o[id] })),
    setTab: (id, name) => setTab((t) => ({ ...t, [id]: name })),
    setInterval: (id, v) => edit(id, (d) => ({ ...d, interval: v })),
    setPrice: setGridCell('day'),
    setHappyPrice: setGridCell('happy'),
    addPlayer: (id) => edit(id, addPlayer),
    removePlayer: (id) => edit(id, removePlayer),
    copyMonday: (id) => edit(id, copyMondayToAll),
    addAccessory: (id) => edit(id, (d) => addAccessory(d, newKey())),
    updateAccessory: (id, key, patch) => edit(id, (d) => updateAccessory(d, key, patch)),
    removeAccessory: (id, key) => edit(id, (d) => removeAccessory(d, key)),
    setHappy: (id, patch) => edit(id, (d) => ({ ...d, happy: { ...d.happy, ...patch } })),
    toggleHappyDay: (id, n) => edit(id, (d) => toggleHappyDay(d, n)),
    reset: (id) => { setDrafts((x) => ({ ...x, [id]: saved[id] })); setStatus((x) => ({ ...x, [id]: {} })) },
    save, clearPrices,
  }
}
