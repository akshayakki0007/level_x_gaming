// Model: Customer Details API.
import { api } from './apiClient.js'

export const listCustomers = ({ search = '', limit } = {}) => {
  const q = new URLSearchParams()
  if (search) q.set('search', search)
  if (limit) q.set('limit', String(limit))
  const qs = q.toString()
  return api(`/admin/customers${qs ? `?${qs}` : ''}`)
}
export const addCustomer = (body) => api('/admin/customers', { method: 'POST', body })
export const updateCustomer = (id, body) => api(`/admin/customers/${id}`, { method: 'PUT', body })
export const deleteCustomer = (id) => api(`/admin/customers/${id}`, { method: 'DELETE' })
export const customerSessions = (id) => api(`/admin/customers/${id}/sessions`)
export const customerCredits = (id) => api(`/admin/customers/${id}/credits`)
export const adjustCredits = (id, body) => api(`/admin/customers/${id}/credits`, { method: 'POST', body })
export const setDefaultCredit = (value) => api('/admin/customers/default-credit', { method: 'PUT', body: { value } })
