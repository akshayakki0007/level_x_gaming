import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emptySnackForm, filterSnacks, profitText, snackForm, snackPayload, unitProfit, validateSnack } from './snacks.js'

const f = (over = {}) => ({ name: 'Maggi', sale: '40', purchase: '15', ...over })

test('validateSnack needs a name and a sale price; purchase price is optional', () => {
  assert.deepEqual(validateSnack(f()), {})
  assert.deepEqual(validateSnack(f({ purchase: '' })), {})
  assert.deepEqual(validateSnack(f({ sale: '0' })), {})
  assert.deepEqual(Object.keys(validateSnack(emptySnackForm())).sort(), ['name', 'sale'])
  assert.ok(validateSnack(f({ name: '   ' })).name)
  assert.ok(validateSnack(f({ name: 'x'.repeat(81) })).name)
  assert.ok(validateSnack(f({ sale: '-1' })).sale)
  assert.ok(validateSnack(f({ purchase: '-5' })).purchase)
})

test('snackPayload trims and sends an empty purchase price as null', () => {
  assert.deepEqual(snackPayload(f({ name: ' Maggi ' })), { name: 'Maggi', sale_price: 40, purchase_price: 15 })
  assert.equal(snackPayload(f({ purchase: ' ' })).purchase_price, null)
})

test('snackForm fills the form back from an item', () => {
  assert.deepEqual(snackForm({ name: 'Maggi', sale_price: 40, purchase_price: 15 }), f())
  assert.equal(snackForm({ name: 'Cola', sale_price: 20, purchase_price: null }).purchase, '')
})

test('filterSnacks matches the name, ignoring case', () => {
  const list = [{ name: 'Coca Cola' }, { name: 'Maggi' }]
  assert.deepEqual(filterSnacks(list, 'cola').map((s) => s.name), ['Coca Cola'])
  assert.equal(filterSnacks(list, '  ').length, 2)
})

test('unit profit and its text', () => {
  assert.deepEqual(unitProfit({ sale_price: 40, purchase_price: 15 }), { amount: 25, percent: 62.5 })
  assert.equal(unitProfit({ sale_price: 40, purchase_price: null }), null)
  assert.equal(profitText({ sale_price: 40, purchase_price: 15 }), '₹25.00 (62.5%)')
  assert.equal(profitText({ sale_price: 10, purchase_price: 12 }), '−₹2.00 (-20%)')
  assert.equal(profitText({ sale_price: 0, purchase_price: 0 }), '₹0.00')
  assert.equal(profitText({ sale_price: 40, purchase_price: null }), '—')
})
