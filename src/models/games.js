// Model: installed games per platform. Each game is [name, genre].
// The list is managed in Admin → Game List and read from GET /api/games; PLATFORMS below is the built-in copy the
// website shows while that loads, or if the API cannot be reached. Platform ids are the admin's game type slugs.

export const PLATFORMS = [
  {
    id: 'ps4', name: 'PlayStation 4', tag: 'PS4', icon: 'pad',
    games: [
      ['FIFA 23', 'Football'], ['GTA V', 'Open world'], ['Mortal Kombat 11', 'Fighting'], ['Red Dead Redemption 2', 'Open world'],
      ['The Last of Us Part II', 'Action adventure'], ['Uncharted 4', 'Action adventure'], ['God of War (2018)', 'Action adventure'],
      ['Marvel\'s Spider-Man', 'Action adventure'], ['Tekken 7', 'Fighting'], ['WWE 2K22', 'Wrestling'], ['Need for Speed Heat', 'Racing'],
      ['Crash Bandicoot N. Sane Trilogy', 'Platformer'], ['Minecraft', 'Sandbox'], ['Overcooked! 2', 'Party co-op'],
    ],
  },
  {
    id: 'ps5', name: 'PlayStation 5', tag: 'PS5', icon: 'pad',
    games: [
      ['EA Sports FC 25', 'Football'], ['WWE 2K25', 'Wrestling'], ['God of War Ragnarök', 'Action adventure'], ['Street Fighter 6', 'Fighting'],
      ['Resident Evil 4', 'Survival horror'], ['Mortal Kombat 11', 'Fighting'], ['GTA V', 'Open world'], ['Marvel\'s Spider-Man 2', 'Action adventure'],
      ['Tekken 8', 'Fighting'], ['Call of Duty: Black Ops 6', 'Shooter'], ['NBA 2K25', 'Basketball'], ['Ghost of Tsushima', 'Action adventure'],
      ['It Takes Two', 'Co-op adventure'], ['Elden Ring', 'Action RPG'],
    ],
  },
  {
    id: 'steering-wheel', name: 'Racing Simulators', tag: 'G29', icon: 'wheel',
    games: [
      ['Gran Turismo 7', 'Sim racing'], ['F1 24', 'Formula 1'], ['Assetto Corsa Competizione', 'GT racing'], ['EA Sports WRC', 'Rally'],
      ['DiRT Rally 2.0', 'Rally'], ['Need for Speed Unbound', 'Street racing'], ['The Crew Motorfest', 'Open world racing'],
    ],
  },
]

// How the website names each admin game type; any other type keeps its admin name and short label.
const WEBSITE = {
  ps4: { name: 'PlayStation 4', tag: 'PS4', icon: 'pad' },
  ps5: { name: 'PlayStation 5', tag: 'PS5', icon: 'pad' },
  'steering-wheel': { name: 'Racing Simulators', tag: 'G29', icon: 'wheel' },
  pc: { name: 'PC Games', tag: 'PC', icon: 'pc' },
}

/** GET /api/games → the platform list the section shows. */
export const platformsFromApi = (list) => list.map((p) => ({
  id: p.slug, name: p.name, tag: p.tag, icon: 'pad', ...WEBSITE[p.slug], games: p.games,
}))

/** Number of different titles across all platforms (a game on PS4 and PS5 counts once). */
export const totalTitles = (platforms) => new Set(platforms.flatMap((p) => p.games.map((g) => g[0]))).size

/** 'PlayStation 4, PlayStation 5 and Racing Simulators' */
export function platformsText(platforms) {
  const names = platforms.map((p) => p.name)
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

export const findPlatform = (platforms, id) => platforms.find((p) => p.id === id)

export const searchGames = (platform, query) => {
  const q = query.trim().toLowerCase()
  return platform.games.filter(([name, genre]) => `${name} ${genre}`.toLowerCase().includes(q))
}
