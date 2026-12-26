// Entry point. /admin loads the admin panel (in its own chunk); every other path is the website.
//
// Code layout (MVC):
//   models/       data and API calls (contact details, games, prices, admin auth)
//   controllers/  React hooks with the state and behaviour (scrolling, header, cookie popup, admin login)
//   views/        components that only draw the UI (components, layout, sections, pages, admin)
//   styles/       CSS
import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import HomePage from './views/pages/HomePage.jsx'

const AdminApp = lazy(() => import('./views/admin/AdminApp.jsx'))
const isAdmin = /^\/admin(\/|$)/.test(window.location.pathname)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isAdmin ? (
      <Suspense fallback={null}>
        <AdminApp />
      </Suspense>
    ) : (
      <HomePage />
    )}
  </StrictMode>,
)
