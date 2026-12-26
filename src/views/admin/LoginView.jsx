import { useLoginController } from '../../controllers/admin/useLoginController.js'
import { AdminBrand } from './AdminBrand.jsx'

export function LoginView({ onLogin }) {
  const f = useLoginController(onLogin)
  return (
    <main className="adm-login">
      <form className="adm-card adm-login-card" onSubmit={f.submit} noValidate>
        <AdminBrand />
        <h1>Sign in</h1>
        <p className="adm-muted">Admin access for LEVEL X Esport Arena staff.</p>

        <label className="adm-field">
          <span>Email</span>
          <input type="email" autoComplete="username" value={f.email} onChange={(e) => f.setEmail(e.target.value)} required autoFocus />
        </label>
        <label className="adm-field">
          <span>Password</span>
          <input type="password" autoComplete="current-password" value={f.password} onChange={(e) => f.setPassword(e.target.value)} required />
        </label>

        {f.error && <p className="adm-error" role="alert">{f.error}</p>}

        <button className="btn btn-primary adm-submit" disabled={!f.canSubmit}>
          {f.busy ? 'Signing in…' : 'Sign in'}
        </button>
        <a href="/" className="adm-back">← Back to website</a>
      </form>
    </main>
  )
}
