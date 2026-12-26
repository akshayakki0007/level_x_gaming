import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createLatestOnlyQueue } from './saveQueue.js'

const deferred = () => { let resolve, reject; const p = new Promise((res, rej) => { resolve = res; reject = rej }); return { p, resolve, reject } }
const tick = () => new Promise((r) => setTimeout(r, 0))

test('runs one save at a time and skips to the latest value', async () => {
  const calls = []
  const pending = []
  const q = createLatestOnlyQueue((v) => { calls.push(v); const d = deferred(); pending.push(d); return d.p }, () => {})
  q.push('a')
  q.push('b')
  q.push('c')
  assert.deepEqual(calls, ['a'])
  pending[0].resolve()
  await tick()
  assert.deepEqual(calls, ['a', 'c'])
  pending[1].resolve()
  await tick()
  assert.deepEqual(calls, ['a', 'c'])
})

test('on failure calls onError once and drops anything waiting', async () => {
  const calls = []
  const errors = []
  const pending = []
  const q = createLatestOnlyQueue((v) => { calls.push(v); const d = deferred(); pending.push(d); return d.p }, (e) => errors.push(e.message))
  q.push('a')
  q.push('b')
  pending[0].reject(new Error('nope'))
  await tick()
  assert.deepEqual(calls, ['a'])
  assert.deepEqual(errors, ['nope'])
  q.push('c')
  assert.deepEqual(calls, ['a', 'c'])
})
