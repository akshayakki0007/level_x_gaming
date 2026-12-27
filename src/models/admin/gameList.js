// Model: Admin → Game List. Pure helpers for the game form, the platform chips and the list.
// Games belong to a game type (platform); hidden games stay here but are left off the website.

export const emptyGameForm = (typeId = '') => ({ typeId, name: '', genre: '' })

export const gameForm = (g) => ({ typeId: g.game_type_id, name: g.name, genre: g.genre ?? '' })

export function validateGame(f) {
  const e = {}
  if (!f.typeId) e.typeId = 'Choose a platform.'
  if (!f.name.trim()) e.name = 'Enter the game name.'
  else if (f.name.trim().length > 100) e.name = 'Keep the name under 100 characters.'
  if (f.genre.trim().length > 60) e.genre = 'Keep the genre under 60 characters.'
  return e
}

export const gamePayload = (f) => ({ game_type_id: Number(f.typeId), name: f.name.trim(), genre: f.genre.trim() || null })

/** Games per game type id, for the chip counts. */
export function countByType(games) {
  const n = {}
  for (const g of games) n[g.game_type_id] = (n[g.game_type_id] ?? 0) + 1
  return n
}

/** Games of one platform (null = all) whose name or genre matches the search. */
export function filterGames(games, typeId, search) {
  const q = search.trim().toLowerCase()
  return games.filter((g) => (typeId == null || g.game_type_id === typeId)
    && (!q || g.name.toLowerCase().includes(q) || (g.genre ?? '').toLowerCase().includes(q)))
}
