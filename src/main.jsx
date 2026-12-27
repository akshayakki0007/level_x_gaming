// Entry point. /admin loads the admin panel and /live/{code} the customer Live Session View (each in its own chunk);
// every other path is the website.
//
// Code layout (MVC):
//   models/       data and API calls (contact details, games, prices, admin auth)
//   controllers/  React hooks with the state and behaviour (scrolling, header, cookie popup, admin login)
//   views/        components that only draw the UI (components, layout, sections, pages, admin)
//   styles/       CSS
import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import { tokenFromPath } from './models/admin/liveLinks.js'
import HomePage from './views/pages/HomePage.jsx'

const AdminApp = lazy(() => import('./views/admin/AdminApp.jsx'))
const LiveSessionPage = lazy(() => import('./views/live/LiveSessionPage.jsx'))
const isAdmin = /^\/admin(\/|$)/.test(window.location.pathname)
const liveToken = tokenFromPath(window.location.pathname) // /live/{code}: a customer scanned a station QR code

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isAdmin ? (
      <Suspense fallback={null}>
        <AdminApp />
      </Suspense>
    ) : liveToken ? (
      <Suspense fallback={null}>
        <LiveSessionPage token={liveToken} />
      </Suspense>
    ) : (
      <HomePage />
    )}
  </StrictMode>,
)
