// Controller: the game list — the platforms (from the API, else the built-in list), which one is open and the search box.
import { useEffect, useState } from 'react'
import { PLATFORMS, findPlatform, platformsFromApi, searchGames } from '../models/games.js'
import { fetchGameList } from '../models/gamesModel.js'

export function useGamesController() {
  const [platforms, setPlatforms] = useState(PLATFORMS)
  const [openId, setOpenId] = useState(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    let live = true
    fetchGameList()
      .then((list) => { if (live) setPlatforms(platformsFromApi(list)) })
      .catch(() => {}) // keep the built-in list
    return () => { live = false }
  }, [])

  const platform = findPlatform(platforms, openId)
  const shown = platform ? searchGames(platform, query) : []

  const toggle = (id) => {
    setOpenId(openId === id ? null : id)
    setQuery('')
  }

  return { platforms, openId, platform, shown, query, setQuery, toggle }
}
