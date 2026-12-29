import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldFrom, fieldOnBlur, fieldOnServer, fieldOnType, fieldToSave } from './syncedField.js'

test('a box shows a change made on another device while nothing is typed in it', () => {
  const f = fieldFrom('GTA V')
  assert.equal(fieldOnServer(f, 'Tekken 8').value, 'Tekken 8')
  assert.equal(fieldOnServer(fieldFrom(null), 'Tekken 8').value, 'Tekken 8')
  assert.equal(fieldOnServer(fieldFrom('GTA V'), null).value, '')
})

test('what staff are typing is never replaced by a server change', () => {
  const typing = fieldOnType(fieldFrom('GTA V'), 'Elden')
  assert.equal(fieldOnServer(typing, 'Tekken 8').value, 'Elden')
})

test('focus then blur without typing saves nothing, even if the server value moved meanwhile', () => {
  // Device A shows GTA V; device B saved Tekken 8; A clicks in and out.
  assert.equal(fieldToSave(fieldFrom('GTA V'), 'Tekken 8'), undefined)
})

test('typed text saves trimmed, empty saves null, unchanged text saves nothing', () => {
  assert.equal(fieldToSave(fieldOnType(fieldFrom(''), '  GTA V '), null), 'GTA V')
  assert.equal(fieldToSave(fieldOnType(fieldFrom('GTA V'), '  '), 'GTA V'), null)
  assert.equal(fieldToSave(fieldOnType(fieldFrom('GTA V'), 'GTA V '), 'GTA V'), undefined)
})

test('after blur the box follows the server again', () => {
  const f = fieldOnBlur(fieldOnType(fieldFrom(''), 'GTA V'))
  assert.equal(fieldOnServer(f, 'Tekken 8').value, 'Tekken 8')
})
