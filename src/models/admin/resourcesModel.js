// Model: Rate Card resources API (game types + one station per machine).
import { api } from './apiClient.js'

export const listResources = () => api('/admin/resources')
export const addResources = (gameTypeId, quantity) =>
  api('/admin/resources', { method: 'POST', body: { game_type_id: gameTypeId, quantity } })
export const deleteResource = (id) => api(`/admin/resources/${id}`, { method: 'DELETE' })

export const MAX_PER_ADD = 10
