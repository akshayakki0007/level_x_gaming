// Controller: who is signed in to the admin panel.
import { useEffect, useState } from 'react'
import { getToken, setToken } from '../../models/admin/apiClient.js'
import { fetchCurrentAdmin, logout as logoutRequest } from '../../models/admin/authModel.js'

export function useAdminAuth() {
  const [user, setUser] = useState(null)
  // Only check with the server when a token was saved earlier.
  const [checking, setChecking] = useState(() => !!getToken())

  useEffect(() => {
    if (!getToken()) return
    fetchCurrentAdmin()
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setChecking(false))
  }, [])

  const logout = async () => {
    await logoutRequest()
    setUser(null)
  }

  return { user, checking, onLogin: setUser, logout }
}
