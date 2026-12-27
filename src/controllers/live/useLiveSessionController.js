// Controller: public Live Session View — polls the station every few seconds and ticks the timer every second.
import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchLive } from '../../models/live/liveModel.js'

const POLL_MS = 5000

export function useLiveSessionController(token) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null) // { message, fatal }
  const [now, setNow] = useState(() => Date.now())
  const [refreshing, setRefreshing] = useState(false)
  const offset = useRef(0) // server clock − phone clock

  const load = useCallback(async () => {
    try {
      const d = await fetchLive(token)
      offset.current = Date.parse(d.now) - Date.now()
      setNow(Date.now() + offset.current)
      setData(d)
      setError(null)
    } catch (e) {
      // 404 / 403: the code is wrong or switched off. Anything else: keep the last view and retry.
      setError({ message: e.message, fatal: e.status === 404 || e.status === 403 })
      if (e.status === 404 || e.status === 403) setData(null)
    }
  }, [token])

  useEffect(() => {
    load()
    const tick = setInterval(() => setNow(Date.now() + offset.current), 1000)
    const poll = setInterval(() => { if (!document.hidden) load() }, POLL_MS)
    const onVisible = () => { if (!document.hidden) load() }
    document.addEventListener('visibilitychange', onVisible)
    return () => { clearInterval(tick); clearInterval(poll); document.removeEventListener('visibilitychange', onVisible) }
  }, [load])

  return {
    data,
    error,
    now,
    loading: !data && !error,
    refreshing,
    refresh: async () => { setRefreshing(true); await load(); setRefreshing(false) },
  }
}
