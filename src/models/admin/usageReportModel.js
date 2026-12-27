// Model: Reports → System Usage API — sessions started between two shop days (inclusive), with a summary.
import { api } from './apiClient.js'

export const fetchUsage = (from, to) => api(`/admin/reports/usage?from=${from}&to=${to}`)
