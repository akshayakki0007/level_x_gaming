// Controller: the "Game being played" box on a running station card.
// Typing suggests games of the station's type from Game List (filtered here; the list comes with the station).
// Any text is allowed; it saves when the box loses focus or a suggestion is picked.
// A change made on another device shows up while nothing is typed here.
import { useState } from 'react'
import { matchGames } from '../../models/admin/stationSession.js'
import { useSyncedField } from './useSyncedField.js'

export function useGameBox(session, games, save) {
  const game = useSyncedField(session.game_name)
  const [suggestions, setSuggestions] = useState([])

  return {
    value: game.value, suggestions,
    setValue(v) { game.set(v); setSuggestions(matchGames(games, v)) },
    pick(name) {
      game.set(name); setSuggestions([])
      if ((session.game_name ?? '') !== name) save(name)
      game.done()
    },
    blur() {
      const v = game.toSave()
      if (v !== undefined) save(v)
      game.done()
    },
    closeSuggestions: () => setTimeout(() => setSuggestions([]), 150), // after a click on a suggestion
  }
}
