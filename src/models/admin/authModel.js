// Model: admin sign-in calls to the Laravel API.
import { api, setToken } from './apiClient.js'

export async function login(email, password) {
  const data = await api('/admin/login', { method: 'POST', body: { email, password } })
  setToken(data.token)
  return data.user
}

export async function fetchCurrentAdmin() {
  const data = await api('/admin/me')
  return data.user
}

export async function logout() {
  try { await api('/admin/logout', { method: 'POST' }) } catch { /* token may already be gone */ }
  setToken(null)
}

export async function checkApiHealth() {
  try { await api('/health'); return true } catch { return false }
}
