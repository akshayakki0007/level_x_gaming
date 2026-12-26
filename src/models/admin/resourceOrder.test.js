import { test } from 'node:test'
import assert from 'node:assert/strict'
import { moveItem } from './resourceOrder.js'

test('moves an item down', () => {
  assert.deepEqual(moveItem(['a', 'b', 'c', 'd'], 0, 2), ['b', 'c', 'a', 'd'])
})

test('moves an item up', () => {
  assert.deepEqual(moveItem(['a', 'b', 'c', 'd'], 3, 1), ['a', 'd', 'b', 'c'])
})

test('returns the same list for out-of-range or same-place moves, without mutating', () => {
  const list = ['a', 'b']
  assert.equal(moveItem(list, 0, -1), list)
  assert.equal(moveItem(list, 1, 2), list)
  assert.equal(moveItem(list, 1, 1), list)
  assert.deepEqual(list, ['a', 'b'])
})
