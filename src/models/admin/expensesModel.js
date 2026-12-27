// Model: Reports → Expenses API — a month's revenue, income, expenses and entries; add / change / delete entries; add categories.
import { api } from './apiClient.js'

export const fetchExpenses = (month) => api(`/admin/reports/expenses?month=${month}`)
export const createEntry = (body) => api('/admin/ledger-entries', { method: 'POST', body })
export const updateEntry = (id, body) => api(`/admin/ledger-entries/${id}`, { method: 'PUT', body })
export const deleteEntry = (id) => api(`/admin/ledger-entries/${id}`, { method: 'DELETE' })
export const createCategory = (kind, name) => api('/admin/ledger-categories', { method: 'POST', body: { kind, name } })
