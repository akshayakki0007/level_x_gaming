import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  categoryChips, dateText, emptyForm, entryPayload, filterEntries, formFromEntry, marginText, monthLabel, paymentText, validateEntry,
} from './expenses.js'

const form = (over = {}) => ({ title: 'Rent', categoryId: 3, amount: '100', date: '2026-12-01', payment: 'cash', cash: '', online: '', notes: '', ...over })

test('labels for months, dates, payment and margin', () => {
  assert.equal(monthLabel('2026-12'), 'December 2026')
  assert.equal(monthLabel('2027-01'), 'January 2027')
  assert.equal(dateText('2026-12-05'), '05 Dec 2026')
  assert.equal(paymentText({ payment_type: 'split' }), 'Split')
  assert.equal(marginText(100), '100.0%')
  assert.equal(marginText(-12.345), '-12.3%')
  assert.equal(marginText(null), '—')
})

test('emptyForm picks the first category and a date inside the month on screen', () => {
  const cats = [{ id: 7, name: 'Shop Rent' }, { id: 8, name: 'Other' }]
  assert.equal(emptyForm(cats, '2026-12-27', '2026-12').date, '2026-12-27')
  assert.equal(emptyForm(cats, '2026-12-27', '2026-11').date, '2026-11-01')
  assert.equal(emptyForm(cats, '2026-12-27', '2026-12').categoryId, 7)
  assert.equal(emptyForm([], '2026-12-27', '2026-12').categoryId, '')
})

test('validateEntry asks for title, category, amount and date', () => {
  assert.deepEqual(validateEntry(form()), {})
  const e = validateEntry(form({ title: '  ', categoryId: '', amount: '0', date: '' }))
  assert.deepEqual(Object.keys(e).sort(), ['amount', 'category', 'date', 'title'])
  assert.ok(validateEntry(form({ amount: '' })).amount)
  assert.ok(validateEntry(form({ amount: 'abc' })).amount)
})

test('validateEntry: a split must add up to the amount', () => {
  assert.deepEqual(validateEntry(form({ payment: 'split', cash: '60', online: '40' })), {})
  assert.equal(validateEntry(form({ payment: 'split', cash: '60', online: '30' })).online, 'Cash and online must add up to the amount.')
  assert.ok(validateEntry(form({ payment: 'split', cash: '', online: '100' })).cash)
  assert.ok(validateEntry(form({ payment: 'split', cash: '100', online: '' })).online)
  assert.deepEqual(validateEntry(form({ payment: 'cash', cash: '1', online: '1' })), {}) // ignored unless split
})

test('entryPayload trims and only sends split parts for a split', () => {
  assert.deepEqual(entryPayload('expense', form({ title: ' Rent ', notes: '  ' })), {
    kind: 'expense', title: 'Rent', category_id: 3, amount: 100, entry_date: '2026-12-01', payment_type: 'cash',
    cash_amount: null, online_amount: null, notes: null,
  })
  const p = entryPayload('income', form({ payment: 'split', cash: '60', online: '40', notes: 'x' }))
  assert.equal(p.cash_amount, 60)
  assert.equal(p.online_amount, 40)
  assert.equal(p.notes, 'x')
})

test('formFromEntry fills the form back from an entry', () => {
  const e = { title: 'Rent', category_id: 3, amount: 200, entry_date: '2026-12-01', payment_type: 'split', cash_amount: 150, online_amount: 50, notes: null }
  assert.deepEqual(formFromEntry(e), form({ amount: '200', payment: 'split', cash: '150', online: '50' }))
  assert.equal(formFromEntry({ ...e, payment_type: 'cash' }).cash, '')
})

const entries = [
  { id: 1, kind: 'expense', title: 'Dec rent', category_id: 3, category: 'Shop Rent', notes: null },
  { id: 2, kind: 'expense', title: 'Power', category_id: 4, category: 'Electricity Bill', notes: 'meter 2' },
  { id: 3, kind: 'expense', title: 'Nov rent top-up', category_id: 3, category: 'Shop Rent', notes: null },
  { id: 4, kind: 'income', title: 'FIFA cup', category_id: 1, category: 'Tournament Income', notes: null },
]

test('categoryChips counts entries per category in order of first use', () => {
  assert.deepEqual(categoryChips(entries.filter((e) => e.kind === 'expense')), [
    { id: 3, name: 'Shop Rent', count: 2 }, { id: 4, name: 'Electricity Bill', count: 1 },
  ])
})

test('filterEntries narrows by kind, category and search', () => {
  assert.deepEqual(filterEntries(entries, 'expense', null, '').map((e) => e.id), [1, 2, 3])
  assert.deepEqual(filterEntries(entries, 'expense', 3, '').map((e) => e.id), [1, 3])
  assert.deepEqual(filterEntries(entries, 'expense', null, 'METER').map((e) => e.id), [2])
  assert.deepEqual(filterEntries(entries, 'expense', null, 'electricity').map((e) => e.id), [2])
  assert.deepEqual(filterEntries(entries, 'income', null, '').map((e) => e.id), [4])
})
