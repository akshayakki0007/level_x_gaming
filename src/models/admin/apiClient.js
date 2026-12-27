// Model layer: small fetch client for the Laravel API in /api.
// In dev, Vite proxies /api to http://127.0.0.1:8000 (see vite.config.js).
// For a different API host, set VITE_API_URL (e.g. https://api.example.com/api).
const BASE = import.meta.env.VITE_API_URL || '/api'
const TOKEN_KEY = 'levelx-admin-token'

export const getToken = () => sessionStorage.getItem(TOKEN_KEY)
export const setToken = (t) => (t ? sessionStorage.setItem(TOKEN_KEY, t) : sessionStorage.removeItem(TOKEN_KEY))

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message)
    this.status = status
    this.errors = errors
  }

  /** The first server message per field, renamed to the form's field names: map = { api_field: 'formField' }. */
  fieldErrors(map) {
    const out = {}
    for (const [k, v] of Object.entries(this.errors ?? {})) if (map[k]) out[map[k]] = v[0]
    return out
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' }
  if (body) headers['Content-Type'] = 'application/json'
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined })
  } catch {
    throw new ApiError('Cannot reach the server. Is the API running?', 0)
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const first = data.errors && Object.values(data.errors)[0]?.[0]
    const msg = res.status === 429 ? 'Too many attempts. Please wait a minute and try again.' : first || data.message || 'Something went wrong.'
    throw new ApiError(msg, res.status, data.errors)
  }
  return data
}
