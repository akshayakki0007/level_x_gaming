import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PLATFORMS, findPlatform, platformsFromApi, platformsText, searchGames, totalTitles } from './games.js'

test('platformsFromApi uses website names for known types and admin names for others', () => {
  const list = platformsFromApi([
    { slug: 'ps5', name: 'PlayStation (PS5)', tag: 'PS5', games: [['Tekken 8', 'Fighting']] },
    { slug: 'steering-wheel', name: 'Steering Wheel', tag: 'Wheel', games: [['F1 24', 'Formula 1']] },
    { slug: 'vr', name: 'VR Arena', tag: 'VR', games: [['Beat Saber', '']] },
  ])
  assert.deepEqual(list.map((p) => [p.id, p.name, p.tag, p.icon]), [
    ['ps5', 'PlayStation 5', 'PS5', 'pad'], ['steering-wheel', 'Racing Simulators', 'G29', 'wheel'], ['vr', 'VR Arena', 'VR', 'pad'],
  ])
  assert.deepEqual(list[0].games, [['Tekken 8', 'Fighting']])
})

test('totalTitles counts a game on two platforms once', () => {
  assert.equal(totalTitles([{ games: [['GTA V', ''], ['FIFA', '']] }, { games: [['GTA V', '']] }]), 2)
  assert.equal(totalTitles(PLATFORMS), 33) // GTA V and Mortal Kombat 11 are on PS4 and PS5
})

test('platformsText joins names the way the intro reads', () => {
  assert.equal(platformsText(PLATFORMS), 'PlayStation 4, PlayStation 5 and Racing Simulators')
  assert.equal(platformsText([{ name: 'PlayStation 5' }]), 'PlayStation 5')
  assert.equal(platformsText([{ name: 'PlayStation 5' }, { name: 'PC Games' }]), 'PlayStation 5 and PC Games')
  assert.equal(platformsText([]), '')
})

test('findPlatform and searchGames', () => {
  const ps5 = findPlatform(PLATFORMS, 'ps5')
  assert.equal(ps5.tag, 'PS5')
  assert.equal(findPlatform(PLATFORMS, null), undefined)
  assert.deepEqual(searchGames(ps5, 'tekken').map((g) => g[0]), ['Tekken 8'])
})
