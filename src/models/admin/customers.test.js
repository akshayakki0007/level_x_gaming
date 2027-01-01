import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  validateCustomer, toCustomerPayload, cleanPhone, parseCredits, filterCustomers, creditLabel, sortCustomers, exportRows, toCsv, toForm,
} from './customers.js'

const ravi = { id: 1, name: 'Ravi', phone: '9876543210', credit_limit: null, created_at: '2026-12-27T10:00:00Z', visits: 2, credits: 20, played_seconds: 3600, spent: 300 }
const asha = { id: 2, name: 'asha', phone: '9123456789', credit_limit: 500, created_at: '2026-12-01T10:00:00Z', visits: 5, credits: 50, played_seconds: 60, spent: 50.5 }

test('customer form checks', () => {
  assert.deepEqual(validateCustomer({ name: 'Ravi', phone: '9876543210', credit: '' }), {})
  const e = validateCustomer({ name: ' ', phone: '98765', credit: 'abc' })
  assert.deepEqual(Object.keys(e), ['name', 'phone', 'credit'])
  assert.deepEqual(toCustomerPayload({ name: ' Ravi ', phone: '9876543210', credit: '' }), { name: 'Ravi', phone: '9876543210', credit_limit: null })
  assert.equal(toCustomerPayload({ name: 'R', phone: '9876543210', credit: '250.5' }).credit_limit, 250.5)
  assert.deepEqual(toForm(asha), { name: 'asha', phone: '9123456789', credit: '500' })
  assert.equal(cleanPhone('+91 98765-43210 99'), '9198765432')
})

test('credits typed by hand: whole numbers, never below zero', () => {
  assert.deepEqual(parseCredits(' 50 ', 0), { value: 50, error: '' })
  assert.equal(parseCredits('-20', 20).value, -20)
  assert.match(parseCredits('-21', 20).error, /more than they have \(20\)/)
  for (const bad of ['', '0', '1.5', 'abc', '-', '100001']) assert.match(parseCredits(bad, 20).error, /whole number/)
})

test('search by name or phone', () => {
  assert.deepEqual(filterCustomers([ravi, asha], 'RAV'), [ravi])
  assert.deepEqual(filterCustomers([ravi, asha], '91234'), [asha])
  assert.deepEqual(filterCustomers([ravi, asha], ' '), [ravi, asha])
})

test('credit falls back to the shop default; 0 is no limit', () => {
  assert.equal(creditLabel(ravi, 0), 'No limit')
  assert.equal(creditLabel(ravi, 200), '₹200.00')
  assert.equal(creditLabel(asha, 0), '₹500.00')
})

test('sorting', () => {
  assert.deepEqual(sortCustomers([ravi, asha], 'name').map((c) => c.id), [2, 1])
  assert.deepEqual(sortCustomers([ravi, asha], 'spent', 'desc').map((c) => c.id), [1, 2])
  assert.deepEqual(sortCustomers([ravi, asha], 'credits', 'desc').map((c) => c.id), [2, 1])
  assert.deepEqual(sortCustomers([asha, ravi], 'credit', 'asc', 0).map((c) => c.id), [2, 1])
})

test('Excel export keeps the phone as text and quotes commas', () => {
  const rows = exportRows([{ ...ravi, name: 'Ravi, Jr' }], 0)
  assert.deepEqual(rows[0], ['Customer', 'Phone', 'Registered', 'Visits', 'Credits', 'Played', 'Spent (₹)', 'Credit limit (₹)'])
  const csv = toCsv(rows)
  assert.ok(csv.startsWith('\uFEFFCustomer,Phone'))
  assert.ok(csv.includes('"Ravi, Jr","=""9876543210""",'))
  assert.ok(csv.endsWith(',2,20,01:00:00,300.00,No limit'))
})
