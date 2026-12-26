import { test } from 'node:test'
import assert from 'node:assert/strict'
import { groupByType } from './resourceGroups.js'

const types = [
  { id: 1, slug: 'ps4', name: 'PlayStation (PS4)', short_label: 'PS4' },
  { id: 2, slug: 'ps5', name: 'PlayStation (PS5)', short_label: 'PS5' },
  { id: 3, slug: 'steering-wheel', name: 'Steering Wheel', short_label: 'Wheel' },
]

test('groups resources under their type, in type order, sorted by number', () => {
  const resources = [
    { id: 9, game_type_id: 3, number: 1, name: 'Wheel-1' },
    { id: 7, game_type_id: 1, number: 2, name: 'PS4-2' },
    { id: 6, game_type_id: 1, number: 1, name: 'PS4-1' },
  ]
  const groups = groupByType(types, resources)
  assert.deepEqual(groups.map((g) => g.type.slug), ['ps4', 'steering-wheel'])
  assert.deepEqual(groups[0].items.map((r) => r.name), ['PS4-1', 'PS4-2'])
})

test('leaves out types with no resources', () => {
  assert.deepEqual(groupByType(types, []), [])
})
