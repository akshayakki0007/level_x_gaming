import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  matchGames, playedSeconds, intervals, sessionCost, formatClock, formatMoney, intervalLabel, rateFor, accessoryQty, withAccessoryQty,
  remainingSeconds, stopState, formatLeft, STOP_PRESETS, WARN_SECONDS, stopAlertsDue, splitHms, joinHms,
} from './stationSession.js'

const T0 = Date.parse('2026-12-28T12:30:00.000Z')
const min = (m) => T0 + m * 60000
const session = (over = {}) => ({
  status: 'running', players: 1, interval_min: 60, rate: 150, accessories: [],
  started_at: new Date(T0).toISOString(), paused_at: null, paused_seconds: 0, ended_at: null, ...over,
})

test('played time leaves out pauses, and an open pause stops the clock', () => {
  assert.equal(playedSeconds(session(), min(10)), 600)
  assert.equal(playedSeconds(session({ paused_seconds: 120 }), min(10)), 480)
  assert.equal(playedSeconds(session({ paused_at: new Date(min(5)).toISOString() }), min(50)), 300)
  assert.equal(playedSeconds(null, min(5)), 0)
})

test('the first interval is charged straight away, then each started interval', () => {
  assert.equal(intervals(session(), T0), 1)
  assert.equal(intervals(session(), min(60)), 1)
  assert.equal(intervals(session(), min(61)), 2)
})

test('cost adds fixed and per-interval accessories', () => {
  const s = session({ accessories: [
    { id: 1, name: 'Pad', billing: 'fixed', price: 10, qty: 2 },
    { id: 2, name: 'VR', billing: 'per_interval', price: 20, qty: 1 },
  ] })
  assert.deepEqual(sessionCost(s, min(70)), { units: 2, play: 300, accessories: 60, total: 360 })
  assert.equal(sessionCost(session({ rate: null }), min(5)).total, 0)
  assert.equal(sessionCost(null, 0).total, 0)
})

test('formatting', () => {
  assert.equal(formatClock(3725), '01:02:05')
  assert.equal(formatMoney(1250.5), '₹1,250.50')
  assert.equal(intervalLabel(60), '/hr')
  assert.equal(intervalLabel(30), '/30 min')
  assert.equal(rateFor([{ players: 1, price: 50 }], 1), 50)
  assert.equal(rateFor([], 2), null)
})

test('changing an accessory quantity', () => {
  const s = session({ accessories: [{ id: 1, name: 'Pad', billing: 'fixed', price: 10, qty: 1 }] })
  assert.equal(accessoryQty(s, 1), 1)
  assert.equal(accessoryQty(s, 2), 0)
  assert.deepEqual(withAccessoryQty(s, 2, 1), [{ id: 1, qty: 1 }, { id: 2, qty: 1 }])
  assert.deepEqual(withAccessoryQty(s, 1, 0), [])
})

test('groupByType keeps first-seen type order and station order, and counts live sessions', async () => {
  const { groupByType } = await import('./stationSession.js')
  const ps5 = { id: 2, name: 'PS5' }, ps4 = { id: 1, name: 'PS4' }
  const groups = groupByType([
    { id: 10, type: ps5, session: null },
    { id: 11, type: ps4, session: { id: 1 } },
    { id: 12, type: ps5, session: { id: 2 } },
  ])
  assert.deepEqual(groups.map((g) => [g.type.name, g.stations.map((s) => s.id), g.active]), [['PS5', [10, 12], 1], ['PS4', [11], 1]])
  assert.deepEqual(groupByType([]), [])
})

test('time left counts played time down from the limit', () => {
  assert.equal(remainingSeconds(session(), min(10)), null)
  assert.equal(remainingSeconds(session({ stop_after_min: 30 }), min(10)), 1200)
  assert.equal(remainingSeconds(session({ stop_after_min: 30 }), min(45)), 0)
  assert.equal(remainingSeconds(null, min(1)), null)
})

test('time left ignores paused time', () => {
  assert.equal(remainingSeconds(session({ stop_after_min: 30, paused_seconds: 600 }), min(25)), 900)
})

test('stop state is up once played reaches the limit', () => {
  const s = session({ stop_after_min: 30 })
  assert.equal(stopState(session(), min(5)), 'none')
  assert.equal(stopState(s, min(10)), 'counting')
  assert.equal(stopState(s, min(29)), 'warning')
  assert.equal(stopState(s, T0 + 29 * 60000 - 1000), 'counting') // 61 s left
  assert.equal(stopState(s, min(30)), 'up')
})

test('time left reads as m:ss or h:mm:ss', () => {
  assert.equal(formatLeft(1930), '32:10')
  assert.equal(formatLeft(59), '0:59')
  assert.equal(formatLeft(3900), '1:05:00')
})

test('stop timer presets and warning time', () => {
  assert.deepEqual(STOP_PRESETS, [30, 60, 90])
  assert.equal(WARN_SECONDS, 60)
})

test('each stop alert is due once per session and limit', () => {
  const st = (over) => ({ id: 1, name: 'PS5 2', session: session({ id: 7, stop_after_min: 30, ...over }) })
  assert.deepEqual(stopAlertsDue([st(), { id: 2, session: null }], min(10), new Set()), [])
  assert.deepEqual(stopAlertsDue([st()], min(29), new Set()).map((a) => [a.key, a.kind]), [['7:30:warn', 'warn']])
  assert.deepEqual(stopAlertsDue([st()], min(29), new Set(['7:30:warn'])), [])
  // first seen after the limit: only the time-up alert
  assert.deepEqual(stopAlertsDue([st()], min(40), new Set()).map((a) => a.key), ['7:30:up'])
  // more time added: a new limit warns again
  assert.deepEqual(stopAlertsDue([st({ stop_after_min: 60 })], min(59), new Set(['7:30:warn', '7:30:up'])).map((a) => a.key), ['7:60:warn'])
})

test('edit timer splits seconds into HH MM SS and back', () => {
  assert.deepEqual(splitHms(4513), { h: '01', m: '15', s: '13' })
  assert.deepEqual(splitHms(0), { h: '00', m: '00', s: '00' })
  assert.equal(joinHms({ h: '01', m: '15', s: '13' }), 4513)
  assert.equal(joinHms({ h: '', m: '5', s: '' }), 300) // empty boxes count as 0
  assert.equal(joinHms({ h: '23', m: '59', s: '59' }), 86399)
})

test('edit timer refuses impossible times', () => {
  assert.equal(joinHms({ h: '24', m: '00', s: '00' }), null)
  assert.equal(joinHms({ h: '00', m: '60', s: '00' }), null)
  assert.equal(joinHms({ h: '00', m: '00', s: '75' }), null)
  assert.equal(joinHms({ h: '-1', m: '00', s: '00' }), null)
  assert.equal(joinHms({ h: '1.5', m: '00', s: '00' }), null)
  assert.equal(joinHms({ h: 'ab', m: '00', s: '00' }), null)
})

test('matchGames: 2+ letters, case-insensitive, prefix matches first, at most 6', () => {
  const names = ['Tekken 8', 'GTA V', 'Street Fighter 6', 'Ghost of Tsushima', 'NBA 2K25']
  assert.deepEqual(matchGames(names, 'g'), [])
  assert.deepEqual(matchGames(names, 'gh'), ['Ghost of Tsushima', 'Street Fighter 6'])
  assert.deepEqual(matchGames([], 'cs'), [])
  assert.equal(matchGames(Array.from({ length: 9 }, (_, i) => `Game ${i}`), 'game').length, 6)
  assert.deepEqual(matchGames(names, 'gta v'), []) // already exactly typed: nothing to suggest
})
