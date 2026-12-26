import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isNameTaken } from './resourceNames.js'

const list = [{ id: 1, name: 'VIP Station' }, { id: 2, name: 'PS5 1' }]

test('a name already used is taken, ignoring case and outer spaces', () => {
  assert.equal(isNameTaken(list, '  vip station '), true)
  assert.equal(isNameTaken(list, 'PS5 2'), false)
})

test('the station being edited does not clash with itself', () => {
  assert.equal(isNameTaken(list, 'vip STATION', 1), false)
  assert.equal(isNameTaken(list, 'ps5 1', 1), true)
})

test('blank names are never "taken"', () => {
  assert.equal(isNameTaken(list, '   '), false)
})
