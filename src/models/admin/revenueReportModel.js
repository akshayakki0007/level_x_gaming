// Model: Reports → Daily Revenue API — paid invoices for a span of shop days; correct, delete (sessions go back to Billing).
import { api } from './apiClient.js'

export const fetchRevenue = (from, to) => api(`/admin/reports/revenue?from=${from}&to=${to}`)
export const updateInvoice = (id, body) => api(`/admin/invoices/${id}`, { method: 'PUT', body })
export const deleteInvoice = (id) => api(`/admin/invoices/${id}`, { method: 'DELETE' })
export const deleteInvoices = (ids) => api('/admin/invoices/bulk-delete', { method: 'POST', body: { ids } })
