# Level X Esport Arena

Single-page website for **Level X Esport Arena**, a gaming cafe on Jail Road, Nashik, with a PS4 Zone, PS5 consoles and racing simulators.

Built with [React](https://react.dev) and [Vite](https://vite.dev).

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Build for production

```bash
npm run build
```

The finished site is written to `dist/`.

## Code layout (MVC)

```
src/
  main.jsx        entry: /admin → admin panel, anything else → website
  models/         data and API calls (no React)
  controllers/    React hooks: state and behaviour
  views/          components that only draw the UI
    components/   Icon, Logo, Eyebrow
    layout/       Header, Footer, BackToTop, CookieConsent
    sections/     Hero, Experiences, Games, Pricing, Why, Lounge, Location, Cta, ...
    pages/        HomePage (puts the sections together)
    admin/        AdminApp, LoginView, DashboardView
  styles/         index.css (website), admin.css (admin panel)
```

## Where to change things

- `src/models/site.js`: `PHONE`, `EMAIL`, `HOURS`, `ADDRESS`, `INSTAGRAM`, `MAPS` (also update the JSON-LD block in `index.html`)
- `src/models/pricing.js`: `PS5_RATES`, `PS4_DISCOUNT_PER_HOUR`, `RACING`, `WEEKLY_OFFER`
- `src/models/games.js`: `PLATFORMS`, the game list
- `src/models/content.js`: experiences, "Why visit", lounge zones, FAQ
- `src/models/features.js`: `SHOW_*` flags to hide or show whole sections
- `src/models/admin/sections.js`: admin sidebar sections

Colours are CSS variables at the top of `src/styles/index.css` (`--primary`, `--primary-light`, `--gold`).

## Admin panel (`/admin`)

The admin panel is a React page at **`/admin`**, backed by a Laravel 13 API in the `api/` folder (MySQL, Sanctum login tokens).

**Needs:** PHP 8.3 or newer (WAMP's `php8.4.27.1` works), Composer, MySQL.

First-time setup:

```powershell
cd api
D:\wamp64\bin\php\php8.4.27.1\php.exe C:\composer\composer.phar install
copy .env.example .env          # then set DB_* and ADMIN_EMAIL / ADMIN_PASSWORD
D:\wamp64\bin\php\php8.4.27.1\php.exe artisan key:generate
D:\wamp64\bin\php\php8.4.27.1\php.exe artisan migrate
D:\wamp64\bin\php\php8.4.27.1\php.exe artisan db:seed   # creates the admin from ADMIN_* in .env
```

Run it (two terminals):

```powershell
cd api; D:\wamp64\bin\php\php8.4.27.1\php.exe artisan serve --port=8000
npm run dev
```

Then open http://localhost:5173/admin. In dev, Vite forwards `/api` to `http://127.0.0.1:8000`.

API routes (`api/routes/api.php`): `GET /api/health`, `POST /api/admin/login`, `GET /api/admin/me`, `POST /api/admin/logout`, and for Manage Resources `GET|POST /api/admin/resources` (`name` — unique, case-insensitive — and `game_type_id`), `PUT /api/admin/resources/{id}` (rename only; game type is fixed), `DELETE /api/admin/resources/{id}`, `PUT /api/admin/resources/order` (`ids` in display order), `POST /api/admin/resources/bulk-delete` (`ids`); and for the Rate Card `GET /api/admin/rate-card` (game types that have stations), `PUT /api/admin/rate-card/{id}` (`billing_interval_min`, `max_players`, `prices: [{day, players, price}]`, `accessories: [{name, billing, price}]`, `happy_hours: {is_enabled, starts_at, ends_at, days, prices}`; days 1 = Mon … 7 = Sun), `DELETE /api/admin/rate-card/{id}/prices`.

Database tables for Manage Resources: `game_types` (PS4, PS5, Steering Wheel, PC — seeded by the migration) and `resources` (one row per station: unique `name`, `status` idle/busy/offline, `sort_order`). Rate Card: `game_types.billing_interval_min` and `max_players`; `game_type_rates` (price per day × players); `game_type_accessories`; `game_type_happy_hours` (on/off, from–to, days) and `game_type_happy_hour_rates`.
To change the admin password, edit `ADMIN_PASSWORD` in `api/.env` and run `db:seed` again.
