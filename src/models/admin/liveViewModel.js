// Model: Live Session View (admin) API — one QR code per station, each linking to /live/{code}.
import { api } from './apiClient.js'

export const listLiveView = () => api('/admin/live-view')
export const setLiveEnabled = (id, enabled) => api(`/admin/live-view/${id}`, { method: 'PUT', body: { enabled } })
export const regenerateLiveCode = (id) => api(`/admin/live-view/${id}/regenerate`, { method: 'POST' })
