// Model: Rate Card calls to the Laravel API (see api/app/Http/Controllers/Admin/GameTypeController.php).
import { api } from './apiClient.js'

export const fetchGameTypes = () => api('/admin/game-types').then((d) => d.game_types)

export const setGameTypeActive = (id, isActive) =>
  api(`/admin/game-types/${id}/active`, { method: 'PATCH', body: { is_active: isActive } }).then((d) => d.game_type)

// payload: { name, billing_interval_min, pricing_mode, max_players, rates: [{ duration_min, players, price }] }
export const saveGameType = (id, payload) =>
  api(`/admin/game-types/${id}`, { method: 'PUT', body: payload }).then((d) => d.game_type)
