// Tests for the Rate Card price-table helpers. Run: node --test src/models/admin/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { changeInterval, duplicateDurations, fixedPrices, fromRows, setFixedPrice, toRows } from './rateCardRows.js'

const strip = (rows) => rows.map(({ duration_min, prices }) => ({ duration_min, prices }))

test('toRows groups rates by duration, sorted, with prices as strings', () => {
  const rows = toRows([
    { duration_min: 180, players: 1, price: '450.00' },
    { duration_min: 60, players: 2, price: '250.00' },
    { duration_min: 60, players: 1, price: '150.00' },
  ])
  assert.deepEqual(strip(rows), [
    { duration_min: 60, prices: { 1: '150', 2: '250' } },
    { duration_min: 180, prices: { 1: '450' } },
  ])
  assert.notEqual(rows[0].key, rows[1].key)
})

test('fromRows drops blank prices and players above max', () => {
  const rows = [
    { key: 'a', duration_min: 60, prices: { 1: '150', 2: '', 3: '400' } },
    { key: 'b', duration_min: 120, prices: { 1: '99.5' } },
  ]
  assert.deepEqual(fromRows(rows, 2), [
    { duration_min: 60, players: 1, price: 150 },
    { duration_min: 120, players: 1, price: 99.5 },
  ])
})

test('fromRows skips rows without a valid duration', () => {
  assert.deepEqual(fromRows([{ key: 'a', duration_min: '', prices: { 1: '10' } }], 1), [])
})

test('duplicateDurations lists durations used by more than one row', () => {
  const rows = [{ duration_min: 60 }, { duration_min: 120 }, { duration_min: 60 }]
  assert.deepEqual(duplicateDurations(rows), [60])
  assert.deepEqual(duplicateDurations(rows.slice(0, 2)), [])
})

test('fixedPrices reads the row at the billing interval', () => {
  const rows = toRows([{ duration_min: 60, players: 1, price: '120.00' }, { duration_min: 30, players: 1, price: '70.00' }])
  assert.deepEqual(fixedPrices(rows, 60), { 1: '120' })
  assert.deepEqual(fixedPrices(rows, 45), {})
})

test('setFixedPrice edits the interval row, creating it when missing', () => {
  const rows = toRows([{ duration_min: 180, players: 1, price: '450.00' }])
  const next = setFixedPrice(rows, 60, 2, '250')
  assert.deepEqual(strip(next), [
    { duration_min: 60, prices: { 2: '250' } },
    { duration_min: 180, prices: { 1: '450' } },
  ])
  assert.deepEqual(strip(setFixedPrice(next, 60, 2, '260'))[0], { duration_min: 60, prices: { 2: '260' } })
  assert.deepEqual(strip(rows), [{ duration_min: 180, prices: { 1: '450' } }], 'input is not changed')
})

test('changeInterval on fixed moves the fixed prices, replacing a row already there', () => {
  const rows = toRows([
    { duration_min: 60, players: 1, price: '120.00' },
    { duration_min: 30, players: 1, price: '70.00' },
    { duration_min: 180, players: 1, price: '300.00' },
  ])
  assert.deepEqual(strip(changeInterval(rows, 'fixed', 60, 30)), [
    { duration_min: 30, prices: { 1: '120' } },
    { duration_min: 180, prices: { 1: '300' } },
  ])
})

test('changeInterval on custom leaves the rows alone', () => {
  const rows = toRows([{ duration_min: 60, players: 1, price: '120.00' }])
  assert.equal(changeInterval(rows, 'custom', 60, 30), rows)
})
