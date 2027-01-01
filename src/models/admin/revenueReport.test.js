import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  customerLabel, discountText, exportRows, gamesLabel, filterInvoices, paymentGroup, sortInvoices, tableHtml, validateInvoiceEdit,
} from './revenueReport.js'
import { MONTHS, yearChoices } from './revenueReport.js'

const a = {
  id: 1, number: 'INV-20261227-0001', date: '27/12/2026', time: '09:00', paid_at: '2026-12-27T03:30:00Z', customer_name: 'Ravi', customer_phone: '9876543210',
  stations: ['PS5 1', 'PS4'], games: ['GTA V', 'Tekken 8'], played_seconds: 729, subtotal: 200, adjustment: -20, total: 180, payment_mode: 'cash',
}
const b = {
  id: 2, number: 'INV-20261227-0002', date: '27/12/2026', time: '12:18', paid_at: '2026-12-27T06:48:00Z', customer_name: null, customer_phone: null,
  stations: ['Wheel'], played_seconds: 60, subtotal: 100, adjustment: 10, total: 110, payment_mode: 'upi',
}

test('payment grouped as Cash or Online', () => {
  assert.equal(paymentGroup('cash'), 'Cash')
  assert.equal(paymentGroup('upi'), 'Online')
  assert.equal(paymentGroup('card'), 'Online')
})

test('discount and customer labels', () => {
  assert.equal(discountText(a), '−₹20.00')
  assert.equal(discountText(b), '+₹10.00')
  assert.equal(discountText({ adjustment: 0 }), '—')
  assert.equal(discountText({ adjustment: -20, credit_discount: 100 }), '−₹120.00')
  assert.equal(customerLabel(a), 'Ravi')
  assert.equal(customerLabel({ customer_name: null, customer_phone: '9123456789' }), '9123456789')
  assert.equal(customerLabel(b), 'Walk-in')
})

test('search by invoice number, customer, phone or station', () => {
  assert.deepEqual(filterInvoices([a, b], '0002'), [b])
  assert.deepEqual(filterInvoices([a, b], 'ravi'), [a])
  assert.deepEqual(filterInvoices([a, b], '98765'), [a])
  assert.deepEqual(filterInvoices([a, b], 'wheel'), [b])
  assert.deepEqual(filterInvoices([a, b], ' '), [a, b])
})

test('sort by time paid', () => {
  assert.deepEqual(sortInvoices([a, b], 'desc').map((i) => i.id), [2, 1])
  assert.deepEqual(sortInvoices([b, a], 'asc').map((i) => i.id), [1, 2])
})

test('edit form checks', () => {
  assert.deepEqual(validateInvoiceEdit({ name: '', phone: '', mode: 'cash' }), {})
  assert.deepEqual(Object.keys(validateInvoiceEdit({ name: 'x'.repeat(101), phone: '98765', mode: '' })), ['name', 'phone', 'mode'])
})

test('export rows and printable table', () => {
  const rows = exportRows([a, b])
  assert.deepEqual(rows[0], ['Invoice', 'Date', 'Time', 'Customer', 'Phone', 'Stations', 'Game', 'Played', 'Amount', 'Discount', 'Total', 'Payment'])
  assert.deepEqual(rows[1], ['INV-20261227-0001', '27/12/2026', '09:00', 'Ravi', '9876543210', 'PS5 1, PS4', 'GTA V, Tekken 8', '00:12:09', '200.00', '-20.00', '180.00', 'Cash'])
  assert.deepEqual(rows[2].slice(3, 7), ['Walk-in', '', 'Wheel', ''])
  assert.equal(rows[2][11], 'UPI')
  const html = tableHtml('Daily Revenue', '27/12/2026', [['A', 'B'], ['<x>', '1']])
  assert.ok(html.includes('<th>A</th>'))
  assert.ok(html.includes('<td>&lt;x&gt;</td>'))
})

test('MONTHS gives two-digit values Jan…Dec', () => {
  assert.equal(MONTHS.length, 12)
  assert.deepEqual(MONTHS[0], { value: '01', label: 'Jan' })
  assert.deepEqual(MONTHS[11], { value: '12', label: 'Dec' })
})

test('yearChoices lists the last five years newest first and keeps a picked year outside them', () => {
  assert.deepEqual(yearChoices(2026), [2026, 2025, 2024, 2023, 2022])
  assert.deepEqual(yearChoices(2026, 2024), [2026, 2025, 2024, 2023, 2022])
  assert.deepEqual(yearChoices(2026, 2019), [2026, 2025, 2024, 2023, 2022, 2019])
})

test('games played: listed, or a dash for none (older invoices have no games field)', () => {
  assert.equal(gamesLabel(a), 'GTA V, Tekken 8')
  assert.equal(gamesLabel(b), '—')
  assert.equal(gamesLabel({ games: [] }), '—')
})

test('search finds an invoice by the game played', () => {
  assert.deepEqual(filterInvoices([a, b], 'tekken'), [a])
})
