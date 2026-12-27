// Controller: Live Session View (admin) — the station QR codes, their on/off switches and new codes.
import { useCallback, useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { listLiveView, regenerateLiveCode, setLiveEnabled } from '../../models/admin/liveViewModel.js'
import { liveUrl } from '../../models/admin/liveLinks.js'
import { confirmDialog } from '../../models/admin/dialogs.js'

const QR_OPTIONS = { width: 480, margin: 2, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } }

export function useLiveViewController() {
  const [stations, setStations] = useState([])
  const [qr, setQr] = useState({}) // token → PNG data URL
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState({}) // stationId → saving
  const [rowError, setRowError] = useState({}) // stationId → message

  const load = useCallback(async () => {
    try {
      const data = await listLiveView()
      setStations(data.stations)
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  // Draw a QR code for every code that doesn't have one yet.
  useEffect(() => {
    const missing = stations.filter((s) => !qr[s.token])
    if (!missing.length) return
    let cancelled = false
    Promise.all(missing.map(async (s) => [s.token, await QRCode.toDataURL(liveUrl(s.token), QR_OPTIONS)]))
      .then((pairs) => { if (!cancelled) setQr((q) => ({ ...q, ...Object.fromEntries(pairs) })) })
      .catch(() => { if (!cancelled) setError('Could not draw the QR codes.') })
    return () => { cancelled = true }
  }, [stations, qr])

  async function act(st, call) {
    setBusy((b) => ({ ...b, [st.id]: true }))
    setRowError((e) => ({ ...e, [st.id]: '' }))
    try {
      const data = await call()
      setStations((list) => list.map((s) => (s.id === st.id ? data.station : s)))
    } catch (e) {
      setRowError((r) => ({ ...r, [st.id]: e.message }))
    } finally {
      setBusy((b) => ({ ...b, [st.id]: false }))
    }
  }

  return {
    stations,
    loading,
    error,
    reload: () => { setLoading(true); load() },
    qrOf: (st) => qr[st.token] ?? null,
    urlOf: (st) => liveUrl(st.token),
    isBusy: (st) => !!busy[st.id],
    errorOf: (st) => rowError[st.id] || '',
    toggle: (st) => act(st, () => setLiveEnabled(st.id, !st.enabled)),
    regenerate: async (st) => {
      const ok = await confirmDialog({
        title: `New QR code for ${st.name}?`,
        message: 'The old QR code stops working straight away, so print and stick up the new one.',
        confirmLabel: 'Make new code',
        tone: 'warning',
      })
      if (ok) act(st, () => regenerateLiveCode(st.id))
    },
  }
}
