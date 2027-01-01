// Model: Win Back API.
import { api } from './apiClient.js'

export const loadWinback = (days) => api(`/admin/winback${days ? `?days=${days}` : ''}`)
export const saveWinbackSettings = (body) => api('/admin/winback/settings', { method: 'PUT', body })
export const recordOffer = (customerId, body) => api(`/admin/winback/${customerId}/offers`, { method: 'POST', body })
