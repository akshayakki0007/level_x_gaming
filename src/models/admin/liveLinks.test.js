import { test } from 'node:test'
import assert from 'node:assert/strict'
import { liveUrl, qrFileName, tokenFromPath } from './liveLinks.js'

test('liveUrl builds the public link from the site address', () => {
  assert.equal(liveUrl('AbC123xyz0987654', 'https://levelx.in'), 'https://levelx.in/live/AbC123xyz0987654')
})

test('qrFileName makes a safe file name', () => {
  assert.equal(qrFileName('PS5 1'), 'qr-ps5-1.png')
  assert.equal(qrFileName('  VIP / Seat #2 '), 'qr-vip-seat-2.png')
  assert.equal(qrFileName('***'), 'qr-station.png')
})

test('tokenFromPath reads the code from /live/{code}', () => {
  assert.equal(tokenFromPath('/live/AbC123xyz0987654'), 'AbC123xyz0987654')
  assert.equal(tokenFromPath('/live/AbC123xyz0987654/'), 'AbC123xyz0987654')
  assert.equal(tokenFromPath('/live/'), null)
  assert.equal(tokenFromPath('/live/bad-code!'), null)
  assert.equal(tokenFromPath('/admin'), null)
})
