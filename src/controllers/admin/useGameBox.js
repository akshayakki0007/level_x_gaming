// Controller: the "Game being played" box on a running station card.
// Typing suggests games of the station's type from Game List (filtered here; the list comes with the station).
// Any text is allowed; it saves when the box loses focus or a suggestion is picked.
import { useState } from 'react'
import { matchGames } from '../../models/admin/stationSession.js'

export function useGameBox(session, games, save) {
  const [value, setValue] = useState(session.game_name ?? '')
  const [suggestions, setSuggestions] = useState([])

  const saveIfChanged = (v) => {
    if ((session.game_name ?? '') !== v.trim()) save(v.trim() || null)
  }

  return {
    value, suggestions,
    setValue(v) { setValue(v); setSuggestions(matchGames(games, v)) },
    pick(name) { setValue(name); setSuggestions([]); saveIfChanged(name) },
    blur: () => saveIfChanged(value),
    closeSuggestions: () => setTimeout(() => setSuggestions([]), 150), // after a click on a suggestion
  }
}
