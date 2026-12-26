import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DAYS, toDraft, addPlayer, removePlayer, copyMondayToAll, toggleHappyDay,
  addAccessory, updateAccessory, removeAccessory, validateDraft, toPayload,
} from './rateCardForm.js'

const week = (prices) => DAYS.flatMap(({ n }) => prices.map((price, i) => ({ day: n, players: i + 1, price })))

const ps5 = {
  id: 2, name: 'PlayStation (PS5)', billing_interval_min: 60, max_players: 2,
  prices: week([150, 250]).filter((p) => !(p.day === 7 && p.players === 2)),
  accessories: [{ id: 9, name: 'Controller', billing: 'fixed', price: 10 }],
  happy_hours: { is_enabled: true, starts_at: '10:00', ends_at: '16:00', days: [1], prices: [{ day: 1, players: 1, price: 75 }] },
  resources: [],
}

test('DAYS runs Monday (1) to Sunday (7) and marks the weekend', () => {
  assert.deepEqual(DAYS.map((d) => d.short), ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
  assert.deepEqual(DAYS.filter((d) => d.weekend).map((d) => d.n), [6, 7])
})

test('toDraft turns the card into editable text, blank where there is no price', () => {
  const d = toDraft(ps5)
  assert.equal(d.interval, '60')
  assert.equal(d.players, 2)
  assert.deepEqual(d.prices[1], ['150', '250'])
  assert.deepEqual(d.prices[7], ['150', ''])
  assert.deepEqual(d.accessories, [{ key: 'a9', name: 'Controller', billing: 'fixed', price: '10' }])
  assert.deepEqual(d.happy, { enabled: true, start: '10:00', end: '16:00', days: [1], prices: { ...d.happy.prices, 1: ['75', ''] } })
  assert.deepEqual(d.happy.prices[3], ['', ''])
})

test('addPlayer and removePlayer add or drop the last column on every day, within 1–10', () => {
  let d = addPlayer(toDraft(ps5))
  assert.equal(d.players, 3)
  assert.deepEqual(d.prices[1], ['150', '250', ''])
  assert.deepEqual(d.happy.prices[1], ['75', '', ''])
  d = removePlayer(removePlayer(d))
  assert.equal(d.players, 1)
  assert.deepEqual(d.prices[1], ['150'])
  assert.equal(removePlayer(d), d)
  let ten = d
  for (let i = 0; i < 12; i++) ten = addPlayer(ten)
  assert.equal(ten.players, 10)
})

test('copyMondayToAll copies Monday to every day', () => {
  const d = toDraft(ps5)
  d.prices[1] = ['99', '199']
  const c = copyMondayToAll(d)
  for (const { n } of DAYS) assert.deepEqual(c.prices[n], ['99', '199'])
})

test('toggleHappyDay selects and unselects days, kept in Mon→Sun order', () => {
  let d = toggleHappyDay(toDraft(ps5), 5)
  assert.deepEqual(d.happy.days, [1, 5])
  d = toggleHappyDay(toggleHappyDay(d, 3), 1)
  assert.deepEqual(d.happy.days, [3, 5])
})

test('accessories can be added, changed and removed', () => {
  let d = addAccessory(toDraft(ps5), 'new1')
  assert.deepEqual(d.accessories[1], { key: 'new1', name: '', billing: 'fixed', price: '' })
  d = updateAccessory(d, 'new1', { name: 'VR headset', billing: 'per_interval', price: '49.50' })
  assert.equal(d.accessories[1].billing, 'per_interval')
  d = removeAccessory(d, 'a9')
  assert.deepEqual(d.accessories.map((a) => a.key), ['new1'])
})

test('validateDraft accepts a good draft', () => {
  assert.deepEqual(validateDraft(toDraft(ps5)), {})
})

test('validateDraft flags each problem where it happens', () => {
  const d = toDraft(ps5)
  d.interval = '0'
  d.prices[2] = ['abc', '']
  d.accessories = [{ key: 'x', name: ' ', billing: 'fixed', price: '-1' }]
  d.happy = { ...d.happy, start: '16:00', end: '10:00', prices: { ...d.happy.prices, 1: ['1.234', ''] } }
  const e = validateDraft(d)
  assert.ok(e.interval)
  assert.deepEqual(Object.keys(e.prices), ['2-0'])
  assert.ok(e.accessories.x.name)
  assert.ok(e.accessories.x.price)
  assert.ok(e.happy.time)
  assert.deepEqual(Object.keys(e.happy.prices), ['1-0'])
})

test('happy hours ON need at least one day; OFF does not, and bad prices on unselected days are ignored', () => {
  const d = toDraft(ps5)
  d.happy = { ...d.happy, days: [], prices: { ...d.happy.prices, 4: ['bad', ''] } }
  assert.ok(validateDraft(d).happy.days)
  d.happy.enabled = false
  assert.deepEqual(validateDraft(d), {})
})

test('toPayload sends numbers, skips blanks, and only sends happy prices for selected days', () => {
  const d = toDraft(ps5)
  d.happy.prices[2] = ['80', '']
  const p = toPayload(d)
  assert.equal(p.billing_interval_min, 60)
  assert.equal(p.max_players, 2)
  assert.equal(p.prices.length, 13)
  assert.deepEqual(p.prices[0], { day: 1, players: 1, price: 150 })
  assert.deepEqual(p.accessories, [{ name: 'Controller', billing: 'fixed', price: 10 }])
  assert.deepEqual(p.happy_hours, { is_enabled: true, starts_at: '10:00', ends_at: '16:00', days: [1], prices: [{ day: 1, players: 1, price: 75 }] })
})
