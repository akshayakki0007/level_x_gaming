// Model: Rate Card API (fixed prices per game type that has stations).
import { api } from './apiClient.js'

export const listRateCard = () => api('/admin/rate-card')
export const saveRateCard = (id, payload) => api(`/admin/rate-card/${id}`, { method: 'PUT', body: payload })
export const clearRateCardPrices = (id) => api(`/admin/rate-card/${id}/prices`, { method: 'DELETE' })
