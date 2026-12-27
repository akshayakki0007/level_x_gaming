// Controller: Dashboard station cards — live timers, Start / Pause / Done / Reset, players and accessories.
// Sessions live on the server, so a refresh or a second device shows the same timers.
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  finishSession, listStations, pauseSession, resetSession, resumeSession, startSession, updateSession,
} from '../../models/admin/stationsModel.js'
import { formatClock, formatMoney, playedSeconds, sessionCost, withAccessoryQty } from '../../models/admin/stationSession.js'
import { confirmDialog } from '../../models/admin/dialogs.js'

const REFRESH_MS = 30000

export function useStationsController({ onFinished } = {}) {
  const [stations, setStations] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const [busy, setBusy] = useState({}) // stationId → true while Start/Pause/Done/Reset is saving
  const [errors, setErrors] = useState({}) // stationId → message
  const [open, setOpen] = useState({}) // stationId → details shown
  const [players, setPlayers] = useState({}) // stationId → players picked before Start
  const offset = useRef(0) // server clock − this computer's clock
  const edits = useRef({}) // stationId → number of the newest players/accessory edit

  const applyServerTime = (iso) => { offset.current = Date.parse(iso) - Date.now() }
  const putStation = (station) => setStations((list) => list.map((s) => (s.id === station.id ? station : s)))
  const setError = (id, msg) => setErrors((e) => ({ ...e, [id]: msg }))

  const load = useCallback(async () => {
    try {
      const data = await listStations()
      applyServerTime(data.now)
      // Keep what the admin is changing right now; the save will bring the server's copy.
      setStations((old) => data.stations.map((s) => (edits.current[s.id]?.pending ? old.find((o) => o.id === s.id) ?? s : s)))
      setLoadError('')
    } catch (e) {
      setLoadError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const tick = setInterval(() => setNow(Date.now() + offset.current), 1000)
    const refresh = setInterval(load, REFRESH_MS)
    const onFocus = () => load()
    window.addEventListener('focus', onFocus)
    return () => { clearInterval(tick); clearInterval(refresh); window.removeEventListener('focus', onFocus) }
  }, [load])

  async function act(st, call) {
    setBusy((b) => ({ ...b, [st.id]: true }))
    setError(st.id, '')
    try {
      const data = await call()
      if (data?.now) applyServerTime(data.now)
      if (data?.station) putStation(data.station)
      setNow(Date.now() + offset.current)
      return data
    } catch (e) {
      setError(st.id, e.message)
      if (e.status === 422) load() // e.g. someone else already ended or started it
      return null
    } finally {
      setBusy((b) => ({ ...b, [st.id]: false }))
    }
  }

  /** Players / accessories: show the change at once, save, and keep only the newest answer. */
  async function edit(st, patch, body) {
    const n = (edits.current[st.id]?.n ?? 0) + 1
    edits.current[st.id] = { n, pending: true }
    putStation({ ...st, session: { ...st.session, ...patch } })
    setError(st.id, '')
    try {
      const data = await updateSession(st.session.id, body)
      if (edits.current[st.id].n === n) putStation(data.station)
    } catch (e) {
      if (edits.current[st.id].n === n) { setError(st.id, e.message); load() }
    } finally {
      if (edits.current[st.id].n === n) edits.current[st.id].pending = false
    }
  }

  return {
    stations, loading, loadError, now, reload: load,
    isBusy: (st) => !!busy[st.id],
    errorOf: (st) => errors[st.id] || '',
    isOpen: (st) => !!open[st.id],
    toggleOpen: (st) => setOpen((o) => ({ ...o, [st.id]: !o[st.id] })),
    playersOf: (st) => st.session?.players ?? players[st.id] ?? 1,

    setPlayers(st, n) {
      if (!st.session) return setPlayers((p) => ({ ...p, [st.id]: n }))
      const rate = st.type.rates.find((r) => r.players === n)?.price ?? null
      edit(st, { players: n, rate }, { players: n })
    },
    /** Customer name / phone / note: shown at once, saved in the background. */
    saveCustomer(st, fields) {
      edit(st, fields, fields)
    },
    setAccessoryQty(st, acc, qty) {
      const list = withAccessoryQty(st.session, acc.id, Math.max(0, qty))
      const accessories = list.map((a) => ({ ...st.type.accessories.find((x) => x.id === a.id), qty: a.qty }))
      edit(st, { accessories }, { accessories: list })
    },

    async start(st) {
      const data = await act(st, () => startSession(st.id, players[st.id] ?? 1))
      if (data) setOpen((o) => ({ ...o, [st.id]: true }))
    },
    pause: (st) => act(st, () => pauseSession(st.session.id)),
    resume: (st) => act(st, () => resumeSession(st.session.id)),
    async finish(st) {
      const total = sessionCost(st.session, now).total
      const ok = await confirmDialog({
        title: `End the session on ${st.name}?`,
        message: 'The timer stops and the session moves to Billing.',
        details: [
          { label: 'Time played', value: formatClock(playedSeconds(st.session, now)) },
          { label: 'Players', value: `${st.session.players}P` },
          { label: 'Total so far', value: formatMoney(total), strong: true },
        ],
        confirmLabel: 'End session',
        tone: 'warning',
      })
      if (!ok) return
      const done = await act(st, () => finishSession(st.session.id))
      if (done) onFinished?.()
    },
    async reset(st) {
      const sure = await confirmDialog({
        title: `Reset ${st.name}?`,
        message: 'The running session is thrown away and not billed. This can’t be undone.',
        confirmLabel: 'Reset session',
        tone: 'danger',
      })
      if (!sure) return
      const ok = await act(st, async () => { await resetSession(st.session.id); return { station: { ...st, session: null } } })
      if (ok) setOpen((o) => ({ ...o, [st.id]: false }))
    },
  }
}
