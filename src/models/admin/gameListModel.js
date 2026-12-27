// Model: Admin → Game List API.
import { api } from './apiClient.js'

export const fetchGames = () => api('/admin/games')
export const createGame = (body) => api('/admin/games', { method: 'POST', body })
export const updateGame = (id, body) => api(`/admin/games/${id}`, { method: 'PUT', body })
export const setGameVisible = (id, visible) => api(`/admin/games/${id}/visibility`, { method: 'PATCH', body: { visible } })
export const deleteGame = (id) => api(`/admin/games/${id}`, { method: 'DELETE' })
