// Controller: admin page title, and keep the admin out of search engines.
import { useEffect } from 'react'

export function useAdminPageMeta() {
  useEffect(() => {
    document.title = 'Admin | LEVEL X Esport Arena'
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex, nofollow'
    document.head.appendChild(robots)
    return () => robots.remove()
  }, [])
}
