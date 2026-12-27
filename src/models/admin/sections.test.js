import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ADMIN_PAGES, findPage, pageFromPath, pathFor } from './sections.js'

test('pathFor: the Dashboard is /admin, other pages /admin/{key}', () => {
  assert.equal(pathFor('dashboard'), '/admin')
  assert.equal(pathFor('expenses'), '/admin/expenses')
})

test('pageFromPath reads the page back, falling back to the Dashboard', () => {
  assert.equal(pageFromPath('/admin/expenses'), 'expenses')
  assert.equal(pageFromPath('/admin/daily-revenue/'), 'daily-revenue')
  assert.equal(pageFromPath('/admin'), 'dashboard')
  assert.equal(pageFromPath('/admin/'), 'dashboard')
  assert.equal(pageFromPath('/admin/no-such-page'), 'dashboard')
  assert.equal(pageFromPath('/admin/reports'), 'dashboard') // a group, not a page
})

test('every page round-trips through its path, and knows its group', () => {
  for (const p of ADMIN_PAGES) assert.equal(pageFromPath(pathFor(p.key)), p.key)
  assert.equal(findPage('expenses').group, 'reports')
})
