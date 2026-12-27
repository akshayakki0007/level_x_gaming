@echo off
rem Starts the website + admin dev server in its own window, so it keeps running until you close that window.
rem The API needs no window: WAMP's Apache serves it (see vite.config.js). Keep WAMP running (green icon).
rem Then open http://localhost:5173  (admin: http://localhost:5173/admin)
cd /d "%~dp0"
start "Level X - dev server (close to stop)" cmd /k npm run dev -- --port 5173
