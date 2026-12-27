import { test } from 'node:test'
import assert from 'node:assert/strict'
import { countByType, emptyGameForm, filterGames, gameForm, gamePayload, validateGame } from './gameList.js'

test('validateGame needs a platform and a name; genre is optional', () => {
  assert.deepEqual(validateGame({ typeId: 2, name: 'Tekken 8', genre: '' }), {})
  assert.deepEqual(Object.keys(validateGame(emptyGameForm())).sort(), ['name', 'typeId'])
  assert.ok(validateGame({ typeId: 2, name: 'x'.repeat(101), genre: '' }).name)
  assert.ok(validateGame({ typeId: 2, name: 'x', genre: 'g'.repeat(61) }).genre)
})

test('gamePayload trims and sends an empty genre as null; gameForm fills back', () => {
  assert.deepEqual(gamePayload({ typeId: '2', name: ' Tekken 8 ', genre: '  ' }), { game_type_id: 2, name: 'Tekken 8', genre: null })
  assert.deepEqual(gameForm({ game_type_id: 2, name: 'Tekken 8', genre: null }), { typeId: 2, name: 'Tekken 8', genre: '' })
  assert.deepEqual(emptyGameForm(3), { typeId: 3, name: '', genre: '' })
})

const games = [
  { id: 1, game_type_id: 1, name: 'GTA V', genre: 'Open world' },
  { id: 2, game_type_id: 2, name: 'GTA V', genre: 'Open world' },
  { id: 3, game_type_id: 2, name: 'Tekken 8', genre: 'Fighting' },
  { id: 4, game_type_id: 4, name: 'Valorant', genre: null },
]

test('countByType and filterGames', () => {
  assert.deepEqual(countByType(games), { 1: 1, 2: 2, 4: 1 })
  assert.deepEqual(filterGames(games, null, '').map((g) => g.id), [1, 2, 3, 4])
  assert.deepEqual(filterGames(games, 2, '').map((g) => g.id), [2, 3])
  assert.deepEqual(filterGames(games, null, 'FIGHT').map((g) => g.id), [3])
  assert.deepEqual(filterGames(games, null, 'valo').map((g) => g.id), [4])
})
