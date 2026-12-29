// Controller: Dashboard station cards — live timers, Start / Pause / Done / Reset, players and accessories.
// Sessions live on the server, so a refresh or a second device shows the same timers.
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  finishSession, listStations, pauseSession, resetSession, resumeSession, startSession, updateSession,
} from '../../models/admin/stationsModel.js'
import {
  formatClock, formatMoney, playedSeconds, remainingSeconds, sessionCost, stopAlertsDue, stopState, withAccessoryQty,
} from '../../models/admin/stationSession.js'
import { beep, speak } from '../../models/admin/announce.js'
import { confirmDialog, dismiss, notify } from '../../models/admin/dialogs.js'

const REFRESH_MS = 30000
const ALERTS_KEY = 'levelx-stop-alerts' // stop-timer alerts already raised in this tab, so a refresh doesn't repeat them

function readFired() {
  try { return new Set(JSON.parse(sessionStorage.getItem(ALERTS_KEY)) ?? []) } catch { return new Set() }
}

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
  const [stopDialog, setStopDialog] = useState(null) // { stationId, mode: 'set' | 'add' } while the Stop timer popup is open
  const [timerEdit, setTimerEdit] = useState(null) // stationId while the Edit timer popup is open
  const fired = useRef(null) // stop-timer alert keys already raised (see readFired)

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

  // Stop timer: warn in the last minute, announce when time is up (once each), and reload so the server records the pause.
  useEffect(() => {
    if (loading) return
    fired.current ??= readFired()
    const due = stopAlertsDue(stations, now, fired.current)
    if (!due.length) return
    for (const a of due) {
      fired.current.add(a.key)
      if (a.kind === 'warn') {
        beep()
        notify({ title: 'Session ending soon', message: `${a.st.name}: session ending in 1 minute`, tone: 'warning', id: `stop-warn-${a.st.id}` })
      } else {
        dismiss(`stop-warn-${a.st.id}`) // the 1-minute warning is out of date now
        beep(2)
        speak(`${a.st.name}, time is up`)
        notify({ title: 'Time is up', message: `${a.st.name} has been paused.`, tone: 'warning' })
      }
    }
    sessionStorage.setItem(ALERTS_KEY, JSON.stringify([...fired.current].slice(-200)))
    if (due.some((a) => a.kind === 'up')) load()
  }, [now, stations, loading, load])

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
    saveGame(st, game_name) {
      edit(st, { game_name }, { game_name })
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
    /** At the stop limit, Resume would stop again at once: ask for more time instead. */
    resume(st) {
      if (stopState(st.session, now) === 'up') return setStopDialog({ stationId: st.id, mode: 'add' })
      return act(st, () => resumeSession(st.session.id))
    },

    // Stop timer
    stopStateOf: (st) => stopState(st.session, now),
    leftOf: (st) => remainingSeconds(st.session, now),
    stopDialog: (() => {
      const st = stopDialog && stations.find((s) => s.id === stopDialog.stationId)
      return st?.session ? { st, mode: stopDialog.mode } : null
    })(),
    openStop: (st) => { setError(st.id, ''); setStopDialog({ stationId: st.id, mode: 'set' }) },
    openAddTime: (st) => { setError(st.id, ''); setStopDialog({ stationId: st.id, mode: 'add' }) },
    closeStop: () => setStopDialog(null),
    /** Set the limit (minutes of play). Resolves true when saved; the popup shows the error otherwise. */
    async setStopLimit(st, minutes) {
      const ok = !!(await act(st, () => updateSession(st.session.id, { stop_after_min: minutes })))
      if (ok) setStopDialog(null)
      return ok
    },
    /** Add minutes to the limit; the server resumes a session its limit had stopped. */
    async addTime(st, minutes) {
      const ok = !!(await act(st, () => updateSession(st.session.id, { stop_after_min: (st.session.stop_after_min ?? 0) + minutes })))
      if (ok) setStopDialog(null)
      return ok
    },
    clearStopLimit: (st) => act(st, () => updateSession(st.session.id, { stop_after_min: null })),

    // Edit timer (staff forgot to press Start): set the time played; the server moves the start back.
    timerEditOf: () => {
      const st = timerEdit && stations.find((s) => s.id === timerEdit)
      return st?.session ? st : null
    },
    openTimerEdit: (st) => { setError(st.id, ''); setTimerEdit(st.id) },
    closeTimerEdit: () => setTimerEdit(null),
    async saveTimer(st, seconds) {
      const ok = !!(await act(st, () => updateSession(st.session.id, { elapsed_seconds: seconds })))
      if (ok) setTimerEdit(null)
      return ok
    },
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
