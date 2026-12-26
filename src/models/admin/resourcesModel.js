// Model: Manage Resources API (game types + one station per machine).
import { api } from './apiClient.js'

export const MAX_PER_ADD = 10

export const listResources = () => api('/admin/resources')
export const addResources = ({ name, gameTypeId, quantity }) =>
  api('/admin/resources', { method: 'POST', body: { name, game_type_id: gameTypeId, quantity } })
export const updateResource = (id, { name, gameTypeId }) =>
  api(`/admin/resources/${id}`, { method: 'PUT', body: { name, game_type_id: gameTypeId } })
export const saveOrder = (ids) => api('/admin/resources/order', { method: 'PUT', body: { ids } })
export const deleteResources = (ids) => api('/admin/resources/bulk-delete', { method: 'POST', body: { ids } })
export const deleteResource = (id) => api(`/admin/resources/${id}`, { method: 'DELETE' })

export const STATUS_LABEL = { idle: 'Idle', busy: 'Busy', offline: 'Offline' }
