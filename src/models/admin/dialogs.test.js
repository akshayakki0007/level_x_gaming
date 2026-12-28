import { test } from 'node:test'
import assert from 'node:assert/strict'
import { answer, confirmDialog, dismiss, getDialog, notify, subscribe } from './dialogs.js'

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

test('dismiss closes a named message, shown or waiting, and leaves the others', async () => {
  const a = notify({ title: 'PS1 ending soon', id: 'stop-warn-1' })
  const b = notify({ title: 'PS2 ending soon', id: 'stop-warn-2' })
  const c = notify({ title: 'PS2 ending soon again', id: 'stop-warn-2' })
  dismiss('stop-warn-2') // both waiting copies go
  assert.equal(getDialog().title, 'PS1 ending soon')
  dismiss('stop-warn-1') // the one on screen closes; nothing is left
  assert.equal(await a, undefined)
  assert.equal(await b, undefined)
  assert.equal(await c, undefined)
  assert.equal(getDialog(), null)
  dismiss('nothing-here')
  assert.equal(getDialog(), null)
})
