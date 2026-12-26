// Controller: the game list — which platform is open and the search box.
import { useState } from 'react'
import { findPlatform, searchGames } from '../models/games.js'

export function useGamesController() {
  const [openId, setOpenId] = useState(null)
  const [query, setQuery] = useState('')
  const platform = findPlatform(openId)
  const shown = platform ? searchGames(platform, query) : []

  const toggle = (id) => {
    setOpenId(openId === id ? null : id)
    setQuery('')
  }

  return { openId, platform, shown, query, setQuery, toggle }
}
