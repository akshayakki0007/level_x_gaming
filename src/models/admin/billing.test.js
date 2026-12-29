import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  adjustmentAmount, adjustmentError, adjustmentSummary, billTotals, emptyAdjustment, invoiceHtml, invoiceText, itemSummary, paidReceiptUrl, toAdjustmentPayload, whatsappUrl,
} from './billing.js'

const adj = (over) => ({ ...emptyAdjustment(), ...over })
const s1 = { play_amount: 150, accessories_amount: 10, players: 1, intervals: 1, interval_min: 60, accessories: [{ name: 'Controller', qty: 2 }] }
const s2 = { play_amount: 150, accessories_amount: 0, players: 2, intervals: 2, interval_min: 30, accessories: [] }

test('flat discount, increase and the floor at zero', () => {
  assert.equal(adjustmentAmount(300, 10, adj({ value: '-50' })), -50)
  assert.equal(adjustmentAmount(300, 10, adj({ value: '+20' })), 20)
  assert.equal(adjustmentAmount(300, 10, adj({ value: '-999' })), -310)
  assert.equal(adjustmentAmount(300, 10, adj({ value: '-999', accessories: false })), -300)
})

test('a percentage is a discount off gaming, plus accessories when ticked', () => {
  assert.equal(adjustmentAmount(300, 10, adj({ percent: true, value: '10', accessories: false })), -30)
  assert.equal(adjustmentAmount(300, 10, adj({ percent: true, value: '10' })), -31)
  assert.equal(adjustmentAmount(80, 10, adj({ percent: true, value: '5' })), -4.5)
  assert.equal(adjustmentAmount(80, 10, adj({ percent: true, value: '0' })), 0)
  assert.equal(adjustmentAmount(80, 10, adj({ percent: true, value: '100' })), -90)
  assert.equal(adjustmentError(adj({ percent: true, value: '-5' })), 'Enter a discount percentage between 0 and 100.')
  assert.equal(adjustmentError(adj({ percent: true, value: '150' })), 'Enter a discount percentage between 0 and 100.')
  assert.equal(adjustmentSummary(adj({ percent: true, value: '5' }), -4.5), '5% off = −₹4.50 discount applied')
  assert.equal(adjustmentSummary(adj({ value: '20' }), 20), '+₹20.00 price increase applied')
  assert.equal(adjustmentSummary(adj({ percent: true, value: '0' }), 0), '')
  assert.equal(adjustmentError(adj({ value: 'abc' })), 'Enter an amount like -50 or 20.')
  assert.equal(adjustmentError(adj({ value: '-' })), '')
})

test('bill totals for the selected sessions', () => {
  assert.deepEqual(billTotals([s1, s2], adj({ percent: true, value: '10', accessories: false })),
    { gaming: 300, accessories: 10, subtotal: 310, adjustment: -30, total: 280 })
  assert.deepEqual(toAdjustmentPayload(adj({ percent: true, value: '10', accessories: false })), { type: 'percent', value: 10, accessories: false })
})

test('billing item lines', () => {
  assert.deepEqual(itemSummary(s1), [
    { label: 'Play, 1P, 1 × 60 min', amount: 150 },
    { label: 'Accessories, 2x Controller', amount: 10 },
  ])
  assert.equal(itemSummary(s2).length, 1)
})

const inv = {
  number: 'INV-20261228-0001', shop_name: 'LEVEL X <Arena>', date: '28/12/2026', time: '18:00',
  customer_name: 'test', customer_phone: '8793575629', adjustment: -30, adjustment_type: 'percent', adjustment_value: 10,
  total: 280, paid: true, payment_mode: 'upi',
  items: [{ station: 'PS4', type_name: 'PlayStation (PS4)', started_at: '2026-12-28T12:30:00Z', ended_at: '2026-12-28T12:55:12Z', played_seconds: 1512,
    lines: [{ label: 'Base (1P) × 1 unit (60 min)', amount: 50 }] }],
}

test('invoice text for WhatsApp and the printable page', () => {
  const t = invoiceText(inv)
  assert.ok(t.includes('Billed to: test (8793575629)'))
  assert.ok(t.includes('Discount (10%): −₹30.00'))
  assert.ok(t.includes('*Total: ₹280.00*'))
  assert.ok(t.endsWith('Paid by UPI. Thank you!'))
  assert.ok(whatsappUrl('8793575629', 'Hi there').startsWith('https://wa.me/918793575629?text=Hi%20there'))
  const html = invoiceHtml(inv)
  assert.ok(html.includes('LEVEL X &lt;Arena&gt;'))
  assert.ok(html.includes('00:25:12 played'))
})

test('the game played prints on the bill and the WhatsApp text; no game keeps the old line', () => {
  const withGame = { ...inv, items: [{ ...inv.items[0], game: 'GTA <V>' }] }
  assert.ok(invoiceHtml(withGame).includes('PlayStation (PS4) · GTA &lt;V&gt; · '))
  assert.ok(invoiceText(withGame).includes('*PS4* (GTA <V> · 00:25:12 played)'))
  assert.match(invoiceHtml(inv), /PlayStation \(PS4\) · \d\d:\d\d/)
  assert.ok(invoiceText(inv).includes('*PS4* (00:25:12 played)'))
  assert.ok(invoiceHtml(withGame).includes(' · 00:25:12 played'))
})

test('after Mark as Paid, WhatsApp opens on the customer chat with the paid receipt; no number, no WhatsApp', () => {
  const url = paidReceiptUrl(inv)
  assert.ok(url.startsWith('https://wa.me/918793575629?text='))
  assert.ok(decodeURIComponent(url).includes('Paid by UPI. Thank you!'))
  assert.equal(paidReceiptUrl({ ...inv, customer_phone: null }), null)
})
