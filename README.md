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

API routes (`api/routes/api.php`): `GET /api/health`, `POST /api/admin/login`, `GET /api/admin/me`, `POST /api/admin/logout`, and for the Rate Card `GET /api/admin/game-types`, `PATCH /api/admin/game-types/{id}/active`, `PUT /api/admin/game-types/{id}`.

### Rate Card (Shop Setup → Rate Card)

Tick the game types the shop offers (PS4, PS5, Steering Wheel, PC/System Game), then set each one's prices:

- **Fixed pricing:** one price per billing interval for each number of players.
- **Custom pricing:** price packages, one row per play time (minutes) and one column per number of players.

Prices are stored in two MySQL tables, created by `php artisan migrate` with today's website prices filled in:

| `game_types` | `game_type_rates` |
|---|---|
| `id`, `slug`, `name`, `is_active`, `billing_interval_min`, `pricing_mode` (`fixed`/`custom`), `max_players`, `sort_order` | `id`, `game_type_id`, `duration_min`, `players`, `price` (₹), unique on (`game_type_id`, `duration_min`, `players`) |

Fixed pricing uses the rows where `duration_min` equals the billing interval, so switching between Fixed and Custom keeps every price. The public website's Pricing section still reads `src/models/pricing.js`.

Tests: `cd api; php artisan test` (API) and `node --test "src/models/admin/*.test.js"` (price table helpers).
To change the admin password, edit `ADMIN_PASSWORD` in `api/.env` and run `db:seed` again.
