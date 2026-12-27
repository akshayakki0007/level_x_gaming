import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  playedSeconds, intervals, sessionCost, formatClock, formatMoney, intervalLabel, rateFor, accessoryQty, withAccessoryQty,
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
