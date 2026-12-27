// View: admin panel at /admin. Shows the sign-in form or the dashboard.
import { useAdminAuth } from '../../controllers/admin/useAdminAuth.js'
import { useAdminPageMeta } from '../../controllers/admin/usePageMeta.js'
import '../../styles/admin.css'
import { DashboardView } from './DashboardView.jsx'
import { DialogHost } from './DialogHost.jsx'
import { LoginView } from './LoginView.jsx'

export default function AdminApp() {
  useAdminPageMeta()
  const { user, checking, onLogin, logout } = useAdminAuth()

  if (checking) return <div className="adm-loading">Loading…</div>
  return (
    <>
      {user ? <DashboardView user={user} onLogout={logout} /> : <LoginView onLogin={onLogin} />}
      <DialogHost />
    </>
  )
}
