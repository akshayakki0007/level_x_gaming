import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The Laravel API is served by WAMP's Apache (always running), from api/public:
//   /api/...  →  http://127.0.0.1/cafe/api/public/api/...
// To use `php artisan serve --port=8000` instead, set API_PROXY=http://127.0.0.1:8000 before `npm run dev`.
const API = process.env.API_PROXY || 'http://127.0.0.1/cafe/api/public'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': { target: API, changeOrigin: true } },
  },
})
