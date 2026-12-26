// Model: Dashboard stations API — every station with its live play session.
import { api } from './apiClient.js'

export const listStations = () => api('/admin/stations')
export const startSession = (stationId, players) => api(`/admin/stations/${stationId}/sessions`, { method: 'POST', body: { players } })
export const updateSession = (id, body) => api(`/admin/sessions/${id}`, { method: 'PATCH', body })
export const pauseSession = (id) => api(`/admin/sessions/${id}/pause`, { method: 'POST' })
export const resumeSession = (id) => api(`/admin/sessions/${id}/resume`, { method: 'POST' })
export const finishSession = (id) => api(`/admin/sessions/${id}/finish`, { method: 'POST' })
export const resetSession = (id) => api(`/admin/sessions/${id}`, { method: 'DELETE' })
