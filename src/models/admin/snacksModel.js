// Model: Shop Setup → Manage Snacks API.
import { api } from './apiClient.js'

export const fetchSnacks = () => api('/admin/snacks')
export const createSnack = (body) => api('/admin/snacks', { method: 'POST', body })
export const updateSnack = (id, body) => api(`/admin/snacks/${id}`, { method: 'PUT', body })
export const deleteSnack = (id) => api(`/admin/snacks/${id}`, { method: 'DELETE' })
