import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  todayIso, periodFor, shiftDay, fmtHours, fmtAvg, fmtClock, fmtTime, fmtPeak, statusLabel, periodLabel, usageCsv,
} from './usageReport.js'

test('today in local time', () => {
  assert.equal(todayIso(new Date(2026, 11, 5, 23, 59)), '2026-12-05')
})

test('period for date, month and range', () => {
  assert.deepEqual(periodFor('date', '2026-12-26'), { from: '2026-12-26', to: '2026-12-26' })
  assert.deepEqual(periodFor('month', '2026-12-26'), { from: '2026-12-01', to: '2026-12-31' })
  assert.deepEqual(periodFor('month', '2028-02-10'), { from: '2028-02-01', to: '2028-02-29' })
  assert.deepEqual(periodFor('range', '2026-12-26', { from: '2026-12-01', to: '2026-12-10' }), { from: '2026-12-01', to: '2026-12-10' })
  assert.deepEqual(periodFor('range', '2026-12-26', { from: '2026-12-10', to: '2026-12-01' }), { from: '2026-12-01', to: '2026-12-10' })
  assert.deepEqual(periodFor('range', '2026-12-26', { from: '', to: '' }), { from: '2026-12-26', to: '2026-12-26' })
})

test('arrows step a day or a month', () => {
  assert.equal(shiftDay('date', '2026-12-31', 1), '2027-01-01')
  assert.equal(shiftDay('date', '2026-03-01', -1), '2026-02-28')
  assert.equal(shiftDay('month', '2026-01-31', 1), '2026-02-01')
  assert.equal(shiftDay('month', '2026-01-15', -1), '2025-12-01')
})

test('figures', () => {
  assert.equal(fmtHours(4500), '1.25 hrs')
  assert.equal(fmtHours(0), '0 hrs')
  assert.equal(fmtAvg(1505), '25m 5s')
  assert.equal(fmtAvg(3725), '1h 2m 5s')
  assert.equal(fmtAvg(0), '—')
  assert.equal(fmtClock(1512), '00:25:12')
  assert.equal(fmtClock(36000 + 61), '10:01:01')
  assert.equal(fmtTime('2026-12-26T23:08:00+05:30'), '11:08 pm')
  assert.equal(fmtTime('2026-12-26T00:05:00+05:30'), '12:05 am')
  assert.equal(fmtTime('2026-12-26T12:30:00+05:30'), '12:30 pm')
  assert.equal(fmtTime(null), '—')
  assert.equal(fmtPeak({ hour: 18, seconds: 1800 }), '18:00 – 19:00')
  assert.equal(fmtPeak({ hour: 23, seconds: 60 }), '23:00 – 00:00')
  assert.equal(fmtPeak(null), '—')
  assert.equal(statusLabel('done'), 'Completed')
  assert.equal(statusLabel('running'), 'Running')
  assert.equal(statusLabel('paused'), 'Paused')
})

test('period label', () => {
  assert.equal(periodLabel({ from: '2026-12-26', to: '2026-12-26' }), '26/12/2026')
  assert.equal(periodLabel({ from: '2026-12-01', to: '2026-12-31' }), '01/12/2026 – 31/12/2026')
})

test('csv export', () => {
  const csv = usageCsv([
    { station: 'PS5 2', game_type: 'PlayStation (PS5)', started_at: '2026-12-26T17:40:00+05:30', ended_at: '2026-12-26T18:30:00+05:30', played_seconds: 2992, status: 'done' },
    { station: 'Wheel, "A"', game_type: 'Steering Wheel', started_at: '2026-12-26T23:20:00+05:30', ended_at: null, played_seconds: 60, status: 'running' },
  ])
  const lines = csv.split('\r\n')
  assert.ok(csv.startsWith('\uFEFF'))
  assert.equal(lines[0], '\uFEFFDate,Station,Game Type,Start Time,End Time,Duration,Status')
  assert.equal(lines[1], '26/12/2026,PS5 2,PlayStation (PS5),05:40 pm,06:30 pm,00:49:52,Completed')
  assert.equal(lines[2], '26/12/2026,"Wheel, ""A""",Steering Wheel,11:20 pm,—,00:01:00,Running')
})

test('CSV cells that would start a spreadsheet formula are made plain text', async () => {
  const { safeCell, toCsvText } = await import('./usageReport.js')
  assert.equal(safeCell('=HYPERLINK("http://evil","x")'), `'=HYPERLINK("http://evil","x")`)
  assert.equal(safeCell('+91 98765'), `'+91 98765`)
  assert.equal(safeCell('@SUM(A1)'), `'@SUM(A1)`)
  assert.equal(safeCell('-2+3'), `'-2+3`)
  assert.equal(safeCell('\tcmd'), `'\tcmd`)
  // left alone: normal text, our phone-number cells and negative amounts
  assert.equal(safeCell('Ravi'), 'Ravi')
  assert.equal(safeCell('="9876543210"'), '="9876543210"')
  assert.equal(safeCell('-50'), '-50')
  assert.equal(safeCell('-₹1,250.00'), '-₹1,250.00')
  assert.equal(toCsvText([['Name'], ['=1+1']]), '\uFEFFName\r\n\'=1+1')
})
