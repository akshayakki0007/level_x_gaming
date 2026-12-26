// Controller: the admin sign-in form.
import { useState } from 'react'
import { login } from '../../models/admin/authModel.js'

export function useLoginController(onLogin) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      onLogin(await login(email, password))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return { email, setEmail, password, setPassword, error, busy, canSubmit: !busy && !!email && !!password, submit }
}
