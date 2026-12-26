import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toDraft, resizePrices, validateDraft, toPayload } from './rateCardForm.js'

const ps5 = {
  id: 2, name: 'PlayStation (PS5)', billing_interval_min: 60, max_players: 3,
  prices: [{ players: 1, price: 150 }, { players: 3, price: 400.5 }], resources: [],
}

test('toDraft makes one price box per player, blank where there is no price', () => {
  assert.deepEqual(toDraft(ps5), { name: 'PlayStation (PS5)', interval: '60', maxPlayers: '3', prices: ['150', '', '400.5'] })
})

test('resizePrices keeps existing boxes and pads with blanks', () => {
  assert.deepEqual(resizePrices(['1', '2', '3'], 2), ['1', '2'])
  assert.deepEqual(resizePrices(['1'], 3), ['1', '', ''])
  assert.deepEqual(resizePrices(['1'], NaN), ['1'])
})

test('validateDraft accepts a good draft', () => {
  assert.deepEqual(validateDraft(toDraft(ps5)), {})
})

test('validateDraft flags bad fields', () => {
  const errors = validateDraft({ name: ' ', interval: '0', maxPlayers: '11', prices: ['-1', 'abc', ''] })
  assert.ok(errors.name)
  assert.ok(errors.interval)
  assert.ok(errors.maxPlayers)
  assert.deepEqual(Object.keys(errors.prices), ['0', '1'])
  assert.ok(validateDraft({ ...toDraft(ps5), interval: '1.5' }).interval)
})

test('toPayload sends numbers and skips blank prices', () => {
  assert.deepEqual(toPayload({ name: ' PS5 Zone ', interval: '30', maxPlayers: '3', prices: ['90', '', '200.5'] }), {
    name: 'PS5 Zone', billing_interval_min: 30, max_players: 3,
    prices: [{ players: 1, price: 90 }, { players: 3, price: 200.5 }],
  })
})
