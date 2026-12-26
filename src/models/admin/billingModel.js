// Model: Dashboard Billing panel and invoices API.
import { api } from './apiClient.js'

export const listBilling = () => api('/admin/billing')
export const continueSession = (id) => api(`/admin/billing/${id}/continue`, { method: 'POST' })
export const editPlayAmount = (id, playAmount) => api(`/admin/billing/${id}`, { method: 'PATCH', body: { play_amount: playAmount } })
export const discardSession = (id) => api(`/admin/billing/${id}`, { method: 'DELETE' })
export const previewInvoice = (body) => api('/admin/invoices/preview', { method: 'POST', body })
export const payInvoice = (body) => api('/admin/invoices', { method: 'POST', body })
