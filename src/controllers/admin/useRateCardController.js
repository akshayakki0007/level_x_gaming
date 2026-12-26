// Controller: Rate Card — one card per game type that has stations; each card edits its fixed prices and saves alone.
import { useEffect, useState } from 'react'
import { clearRateCardPrices, listRateCard, saveRateCard } from '../../models/admin/rateCardModel.js'
import { MAX_PLAYERS, resizePrices, toDraft, toPayload, validateDraft, visiblePrices } from '../../models/admin/rateCardForm.js'

// Compare what would be saved, so hidden boxes beyond Max players don't count as a change.
const same = (a, b) => JSON.stringify(toPayload(a)) === JSON.stringify(toPayload(b))

export function useRateCardController() {
  const [types, setTypes] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [drafts, setDrafts] = useState({}) // id -> draft being edited
  const [saved, setSaved] = useState({}) // id -> draft as last saved (to know what changed)
  const [open, setOpen] = useState({}) // id -> prices section open
  const [status, setStatus] = useState({}) // id -> { saving, error, done }

  const adopt = (type) => {
    const d = toDraft(type)
    setDrafts((x) => ({ ...x, [type.id]: d }))
    setSaved((x) => ({ ...x, [type.id]: d }))
  }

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
    return () => { live = false }
  }, [])

  const setCardStatus = (id, s) => setStatus((x) => ({ ...x, [id]: s }))

  const change = (id, field, value) => {
    setDrafts((x) => {
      const d = { ...x[id], [field]: value }
      if (field === 'maxPlayers') d.prices = resizePrices(d.prices, Number(value))
      return { ...x, [id]: d }
    })
    setCardStatus(id, {})
  }
  const changePrice = (id, index, value) => {
    setDrafts((x) => ({ ...x, [id]: { ...x[id], prices: x[id].prices.map((p, i) => (i === index ? value : p)) } }))
    setCardStatus(id, {})
  }

  const save = async (id) => {
    const d = drafts[id]
    if (Object.keys(validateDraft(d)).length) { setOpen((o) => ({ ...o, [id]: true })); return }
    setCardStatus(id, { saving: true })
    try {
      const { type } = await saveRateCard(id, toPayload(d))
      setTypes((ts) => ts.map((t) => (t.id === id ? type : t)))
      adopt(type)
      setCardStatus(id, { done: true })
    } catch (err) {
      setCardStatus(id, { error: err.message })
    }
  }

  const reset = (id) => { setDrafts((x) => ({ ...x, [id]: saved[id] })); setCardStatus(id, {}) }

  const clearPrices = async (id) => {
    const t = types.find((x) => x.id === id)
    if (!window.confirm(`Clear all prices for ${t.name}? Its stations stay in Manage Resources.`)) return
    setCardStatus(id, { saving: true })
    try {
      await clearRateCardPrices(id)
      const next = { ...t, prices: [] }
      setTypes((ts) => ts.map((x) => (x.id === id ? next : x)))
      adopt(next)
      setCardStatus(id, {})
    } catch (err) {
      setCardStatus(id, { error: err.message })
    }
  }

  return {
    loading, loadError, maxPlayers: MAX_PLAYERS,
    cards: types.map((t) => {
      const draft = drafts[t.id]
      return {
        type: t, draft, shownPrices: draft ? visiblePrices(draft) : [],
        errors: draft ? validateDraft(draft) : {},
        dirty: !!draft && !same(draft, saved[t.id]),
        open: !!open[t.id],
        status: status[t.id] || {},
      }
    }),
    toggle: (id) => setOpen((o) => ({ ...o, [id]: !o[id] })),
    change, changePrice, save, reset, clearPrices,
  }
}
