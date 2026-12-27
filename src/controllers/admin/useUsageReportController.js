// Controller: Reports → System Usage — the picked period (Date / Month / Range), its sessions and summary, refresh and CSV export.
import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchUsage } from '../../models/admin/usageReportModel.js'
import { periodFor, shiftDay, todayIso, usageCsv } from '../../models/admin/usageReport.js'

export function useUsageReportController() {
  const [mode, setMode] = useState('date') // 'date' | 'month' | 'range'
  const [day, setDay] = useState(todayIso)
  const [range, setRange] = useState(() => ({ from: todayIso(), to: todayIso() }))
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const seq = useRef(0)

  const period = periodFor(mode, day, range)

  const load = useCallback(async (from, to) => {
    const id = ++seq.current
    setLoading(true)
    try {
      const res = await fetchUsage(from, to)
      if (id !== seq.current) return
      setData(res)
      setError('')
    } catch (e) {
      if (id === seq.current) setError(e.message)
    } finally {
      if (id === seq.current) setLoading(false)
    }
  }, [])

  useEffect(() => { load(period.from, period.to) }, [load, period.from, period.to])

  function exportCsv() {
    if (!data?.rows.length) return
    const blob = new Blob([usageCsv(data.rows)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `system-usage-${period.from}${period.to === period.from ? '' : `_${period.to}`}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return {
    mode,
    day,
    range,
    period,
    data,
    loading,
    error,
    setMode,
    setDay: (v) => v && setDay(v),
    setMonth: (v) => v && setDay(`${v}-01`),
    setRangeFrom: (v) => setRange((r) => ({ ...r, from: v })),
    setRangeTo: (v) => setRange((r) => ({ ...r, to: v })),
    prev: () => setDay((d) => shiftDay(mode, d, -1)),
    next: () => setDay((d) => shiftDay(mode, d, 1)),
    today: () => { setDay(todayIso()); setRange({ from: todayIso(), to: todayIso() }) },
    refresh: () => load(period.from, period.to),
    exportCsv,
  }
}
