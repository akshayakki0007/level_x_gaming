// Model: installed games per platform. Each game is [name, genre].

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
    id: 'g29', name: 'Racing Simulators', tag: 'G29', icon: 'wheel',
    games: [
      ['Gran Turismo 7', 'Sim racing'], ['F1 24', 'Formula 1'], ['Assetto Corsa Competizione', 'GT racing'], ['EA Sports WRC', 'Rally'],
      ['DiRT Rally 2.0', 'Rally'], ['Need for Speed Unbound', 'Street racing'], ['The Crew Motorfest', 'Open world racing'],
    ],
  },
]

// Number of different titles across all platforms (a game on PS4 and PS5 counts once).
export const TOTAL_TITLES = new Set(PLATFORMS.flatMap((p) => p.games.map((g) => g[0]))).size

export const findPlatform = (id) => PLATFORMS.find((p) => p.id === id)

export const searchGames = (platform, query) => {
  const q = query.trim().toLowerCase()
  return platform.games.filter(([name, genre]) => `${name} ${genre}`.toLowerCase().includes(q))
}
