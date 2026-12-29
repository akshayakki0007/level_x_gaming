import { test } from 'node:test'
import assert from 'node:assert/strict'
import { receiptChatUrl, receiptMessage, receiptModel } from './receipt.js'

const paid = {
  number: 'INV-20261229-0003', shop_name: 'LEVEL X Esport Arena', date: '29/12/2026', time: '18:40',
  customer_name: 'Ravi', customer_phone: '9876543210', subtotal: 320, adjustment: -32, adjustment_type: 'percent', adjustment_value: 10,
  total: 288, paid: true, payment_mode: 'upi',
  items: [{ station: 'PS3', type_name: 'PlayStation (PS5)', game: 'GTA V', started_at: '2026-12-29T12:10:00Z', ended_at: '2026-12-29T13:12:00Z', played_seconds: 3720,
    lines: [{ label: 'Base (2P) × 2 units (60 min)', amount: 300 }, { label: 'Controller × 1', amount: 20 }] }],
}

test('receipt image content: shop details, invoice, games, totals and a paid stamp', () => {
  const r = receiptModel(paid)
  assert.equal(r.shop, 'LEVEL X Esport Arena')
  assert.deepEqual(r.contact, ['Jail Road, Nashik, Maharashtra', 'Instagram @levelx.nashik · +91 87935 75629'])
  assert.deepEqual(r.meta, [['Invoice', 'INV-20261229-0003'], ['Date', '29/12/2026 · 18:40'], ['Billed to', 'Ravi (9876543210)']])
  assert.equal(r.items[0].title, 'PS3')
  assert.match(r.items[0].sub, /^PlayStation \(PS5\) · GTA V · \d\d:\d\d – \d\d:\d\d · 01:02:00 played$/)
  assert.deepEqual(r.items[0].lines, [['Base (2P) × 2 units (60 min)', '₹300.00'], ['Controller × 1', '₹20.00']])
  assert.deepEqual(r.totals, [['Subtotal', '₹320.00'], ['Discount (10%)', '−₹32.00']])
  assert.equal(r.total, '₹288.00')
  assert.equal(r.stamp, 'PAID · UPI')
  assert.equal(r.footer, 'Thank you for playing! Follow us @levelx.nashik')
})

test('walk-in draft receipt: no billed-to row, no game, no discount rows, draft stamp', () => {
  const r = receiptModel({ ...paid, customer_name: null, customer_phone: null, adjustment: 0, paid: false, payment_mode: null,
    items: [{ ...paid.items[0], game: null }] })
  assert.equal(r.meta.length, 2)
  assert.doesNotMatch(r.items[0].sub, /GTA/)
  assert.deepEqual(r.totals, [])
  assert.equal(r.stamp, 'DRAFT')
})

test('short WhatsApp message to go with the pasted receipt image', () => {
  assert.equal(receiptMessage(paid), [
    '*LEVEL X Esport Arena*',
    'Hi Ravi, thanks for playing with us!',
    'Invoice INV-20261229-0003 · Total *₹288.00* (paid by UPI)',
    '',
    '📍 Jail Road, Nashik, Maharashtra',
    '📸 Instagram: @levelx.nashik',
  ].join('\n'))
  assert.ok(receiptMessage({ ...paid, customer_name: null }).includes('\nHi, thanks for playing with us!\n'))
})

test('Open WhatsApp: short message when the image was copied, the full text receipt when it was not', () => {
  const copied = decodeURIComponent(receiptChatUrl(paid, true))
  assert.ok(copied.startsWith('https://wa.me/919876543210?text=*LEVEL X Esport Arena*\nHi Ravi'))
  const text = decodeURIComponent(receiptChatUrl(paid, false))
  assert.ok(text.includes('Base (2P) × 2 units (60 min): ₹300.00'))
  assert.ok(text.includes('Instagram: @levelx.nashik'))
})
