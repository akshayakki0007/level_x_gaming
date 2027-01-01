import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  expiryLabel, fillMessage, firstName, messageFor, offerLabel, toSettingsPayload, validateSettings, daysLabel,
} from './winback.js'

test('offer expiry date, n days from today', () => {
  assert.equal(expiryLabel(7, new Date(2027, 0, 2, 15)), '9 Jan')
  assert.equal(expiryLabel(3, new Date(2026, 11, 30)), '2 Jan')
})

test('message placeholders', () => {
  assert.equal(firstName('  Ravi  Kumar '), 'Ravi')
  assert.equal(
    fillMessage('Hi {name}, {days} days at {shop}. {bonus} credits till {expiry}. {unknown}', { name: 'Ravi Kumar', days: 19, bonus: 30, expiry: '9 Jan', shop: 'Level X' }),
    'Hi Ravi, 19 days at Level X. 30 credits till 9 Jan. {unknown}',
  )
  assert.equal(fillMessage('{shop}', { name: 'A', days: 1, bonus: 1, expiry: '', shop: '' }), 'our cafe')
  const settings = { message: '{name} {days} {bonus} {expiry}', bonus: 40, valid_days: 7 }
  assert.equal(messageFor({ name: 'Asha', days_away: 21 }, settings, 'X', new Date(2027, 0, 2)), 'Asha 21 40 9 Jan')
})

test('offer labels', () => {
  assert.deepEqual(offerLabel(null), { tone: 'none', text: 'Not messaged' })
  assert.equal(offerLabel({ status: 'sent', sent_at: '2027-01-02T10:00:00Z', expires_at: '2027-01-09T10:00:00Z' }).tone, 'sent')
  assert.match(offerLabel({ status: 'returned', returned_at: '2027-01-05T10:00:00Z' }).text, /^Came back 5 Jan 27$/)
  assert.match(offerLabel({ status: 'expired', sent_at: '2027-01-02T10:00:00Z' }).text, /expired$/)
  assert.equal(daysLabel(1), '1 day')
  assert.equal(daysLabel(14), '14 days')
})

test('settings form checks', () => {
  const ok = { after_days: '14', bonus: '30', valid_days: '7', message: ' Hi {name} ' }
  assert.deepEqual(validateSettings(ok), {})
  assert.deepEqual(toSettingsPayload(ok), { after_days: 14, bonus: 30, valid_days: 7, message: 'Hi {name}' })
  const e = validateSettings({ after_days: '0', bonus: '1.5', valid_days: '61', message: '  ' })
  assert.deepEqual(Object.keys(e), ['after_days', 'bonus', 'valid_days', 'message'])
  assert.ok(validateSettings({ ...ok, message: 'x'.repeat(701) }).message)
})
