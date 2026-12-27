// Model: the public Live Session View a customer opens by scanning a station's QR code. No login.
import { ApiError } from '../admin/apiClient.js'

const BASE = import.meta.env.VITE_API_URL || '/api'

export async function fetchLive(token) {
  let res
  try {
    res = await fetch(`${BASE}/live/${token}`, { headers: { Accept: 'application/json' }, cache: 'no-store' })
  } catch {
    throw new ApiError('No connection. Retrying…', 0)
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(data.message || 'Something went wrong.', res.status)
  return data
}
