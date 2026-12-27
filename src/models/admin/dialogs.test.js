import { test } from 'node:test'
import assert from 'node:assert/strict'
import { answer, confirmDialog, getDialog, notify, subscribe } from './dialogs.js'

test('confirmDialog resolves with the answer and dialogs wait their turn', async () => {
  let changes = 0
  const off = subscribe(() => { changes += 1 })

  const first = confirmDialog({ title: 'End session?', confirmLabel: 'End', tone: 'danger' })
  const second = notify({ title: 'Saved' })
  assert.equal(getDialog().title, 'End session?')
  assert.equal(getDialog().tone, 'danger')

  answer(true)
  assert.equal(await first, true)
  assert.equal(getDialog().title, 'Saved')

  answer(false)
  assert.equal(await second, undefined)
  assert.equal(getDialog(), null)

  const third = confirmDialog({ title: 'Delete?' })
  answer(false)
  assert.equal(await third, false)
  assert.ok(changes >= 4)
  off()
})
