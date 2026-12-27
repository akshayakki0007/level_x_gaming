// Model: the website's game list from the API (Admin → Game List). No login.
const BASE = import.meta.env.VITE_API_URL || '/api'

export async function fetchGameList() {
  const res = await fetch(`${BASE}/games`, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`Game list: ${res.status}`)
  return (await res.json()).platforms
}
