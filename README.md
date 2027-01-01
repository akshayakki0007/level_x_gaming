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

## Going live: security checklist

Set these in `api/.env` on the live server (your own PC can keep the development values):

| Setting | Live value | Why |
|---|---|---|
| `APP_ENV` | `production` | turns off development behaviour |
| `APP_DEBUG` | `false` | with `true`, an error page shows database details and file paths to anyone |
| `LOG_LEVEL` | `warning` | don't write every request detail to the log |
| `APP_URL` | `https://your-domain` | the API's real address |
| `CORS_ALLOWED_ORIGINS` | `https://your-domain,https://www.your-domain` | only your site may call the API from a browser |
| `ADMIN_PASSWORD` | 12+ characters, not used anywhere else | then run `php artisan db:seed` |
| `APP_KEY` | a fresh `php artisan key:generate` | never reuse the development key |

Also on the server:

- **HTTPS only**: redirect `http://` to `https://`. Sign-in tokens must never travel unencrypted. The API then sends `Strict-Transport-Security` by itself.
- Point the web server at `api/public` (never the `api` folder itself), so `.env` and the code can't be downloaded.
- Send `/admin` and `/live/*` to `index.html` (the React app).
- After changing `.env`: `php artisan config:cache` and `php artisan route:cache`.
- Keep libraries patched: run `npm audit` and `composer audit` now and then, and update what they report.

Already built in: hashed passwords, 5 login attempts a minute, 12-hour sign-in tokens, every admin route behind login, input checks and size limits, rate-limited public pages, CSV exports that can't run spreadsheet formulas, and security headers on every API response (no framing, no MIME sniffing, no referrer leaks, locked-down content policy).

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
D:\wamp64\bin\php\php8.4.27.1\php.exe artisan config:cache
```

`config:cache` is required under WAMP. Apache runs thread-safe PHP, so overlapping requests can lose the `.env` values
and fall back to SQLite ("Server Error" on the dashboard). With the config cached, requests never read `.env`. After
any change to `api/.env`, run `config:cache` again. The tests ignore this cache (see `APP_CONFIG_CACHE` in `phpunit.xml`).

Run it: keep WAMP running (it serves the API from `api/public`), then double-click `start-dev.cmd` (or run `npm run dev`
in a terminal of your own). Open http://localhost:5173/admin. In dev, Vite forwards `/api` to
`http://127.0.0.1/cafe/api/public/api` (WAMP's Apache), so there is no API process to keep alive.
To use `php artisan serve --port=8000` instead, set `API_PROXY=http://127.0.0.1:8000` before `npm run dev`.

API routes (`api/routes/api.php`): `GET /api/health`, `POST /api/admin/login`, `GET /api/admin/me`, `POST /api/admin/logout`, and for Manage Resources `GET|POST /api/admin/resources` (`name` — unique, case-insensitive — and `game_type_id`), `PUT /api/admin/resources/{id}` (rename only; game type is fixed), `DELETE /api/admin/resources/{id}`, `PUT /api/admin/resources/order` (`ids` in display order), `POST /api/admin/resources/bulk-delete` (`ids`); and for the Rate Card `GET /api/admin/rate-card` (game types that have stations), `PUT /api/admin/rate-card/{id}` (`billing_interval_min`, `max_players`, `prices: [{day, players, price}]`, `accessories: [{name, billing, price}]`, `happy_hours: {is_enabled, starts_at, ends_at, days, prices}`; days 1 = Mon … 7 = Sun), `DELETE /api/admin/rate-card/{id}/prices`; and for the Dashboard station cards `GET /api/admin/stations` (every station, its rates right now and its live session), `POST /api/admin/stations/{id}/sessions` (`players`), `PATCH /api/admin/sessions/{id}` (`players`, `accessories: [{id, qty}]`), `POST /api/admin/sessions/{id}/pause|resume|finish`, `DELETE /api/admin/sessions/{id}` (Reset: discard, not billed); `PATCH /api/admin/sessions/{id}` also takes `customer_name`, `customer_phone`, `note`, `game_name` (the game being played: free text, up to 100 characters; the station list sends each type's Game List names as `type.games` for suggestions; printed on the bill), `stop_after_min` (Stop timer: minutes of play, 1–1440, or null; the session pauses at exactly that much play, and raising or clearing a reached limit resumes it) and `elapsed_seconds` (Edit timer: 0–86400; moves `started_at` back so the time played reads as entered). Billing panel: `GET /api/admin/billing` (finished sessions waiting to be billed, today's revenue), `POST /api/admin/billing/{id}/continue`, `PATCH /api/admin/billing/{id}` (`play_amount`), `DELETE /api/admin/billing/{id}` (Reset), `POST /api/admin/invoices/preview` and `POST /api/admin/invoices` (`session_ids`, `adjustment: {type: flat|percent, value, accessories}`, `customer_name`, `customer_phone`, and `payment_mode` cash/upi/card to mark it paid). Customer Details: `GET /api/admin/customers` (`search`, `limit`; with visits, played and spent from finished sessions, totals and the default credit), `POST /api/admin/customers` (`name`, `phone` — 10 digits, unique — `credit_limit`), `PUT|DELETE /api/admin/customers/{id}`, `GET /api/admin/customers/{id}/sessions`, `PUT /api/admin/customers/default-credit` (`value`; 0 = no limit).

Database tables for Manage Resources: `game_types` (PS4, PS5, Steering Wheel, PC — seeded by the migration) and `resources` (one row per station: unique `name`, `status` idle/busy/offline, `sort_order`). Rate Card: `game_types.billing_interval_min` and `max_players`; `game_type_rates` (price per day × players); `game_type_accessories`; `game_type_happy_hours` (on/off, from–to, days) and `game_type_happy_hour_rates`.
Dashboard: `game_sessions` (one row per play session; the price per interval is fixed when it starts, using the day of week and happy hours in `SHOP_TIMEZONE`, default `Asia/Kolkata`). Cost = price × billing intervals started (at least 1) + accessories (fixed once, or per interval); paused time isn't billed. While a station has a session running or paused, its game type's Rate Card is view-only (`live_stations` in the Rate Card list) and the station can't be renamed or deleted; the API answers 422 if tried.
Customers: `customers` (unique 10-digit `phone`, `credit_limit` — empty uses the shop default); `settings` (key/value, e.g. `default_credit_limit`). A session links to a customer when a 10-digit phone is typed on its station card: an existing customer is found by phone, a new one is added once a name is given.
Invoices: `invoices` (number `INV-YYYYMMDD-NNNN` per shop day, items as printed, adjustment, total, payment mode, `paid_at`); sessions point to their invoice. The shop name printed on invoices is `SHOP_NAME`.
Loyalty credits: each paid invoice with gaming on it earns its customer 10 credits; from 100 they can be redeemed at billing for ₹1 each (`redeem_credits: true` on the invoice preview and save), at most 100 a bill. The numbers are in `api/app/Services/VisitCredits.php`. Credits can also be added or removed by hand in Customer Details (`GET|POST /api/admin/customers/{id}/credits`, kept in `credit_adjustments`). A balance is the sum over the customer's invoices (`visit_credits` − `credits_redeemed`) plus those adjustments, so deleting an invoice undoes its credits; an invoice with credits redeemed can't change customer. Not the same as `credit_limit`.
Win Back (`/admin/winback`): customers whose last finished session was at least N days ago (`GET /api/admin/winback?days=`, default the setting), each with a WhatsApp button that opens their chat with the offer message typed in (staff press Send) and records the offer (`POST /api/admin/winback/{customer}/offers`: `bonus_credits`, `valid_days`). Settings (`PUT /api/admin/winback/settings`: `after_days`, `bonus`, `valid_days`, `message` with `{name}` `{days}` `{bonus}` `{expiry}` `{shop}`) are kept in `settings`; offers in `winback_offers`. When that customer pays a bill with gaming on it before the offer's last shop day, the bonus is added to their credits as a credit adjustment and the offer counts as come back; deleting that bill or moving it to another customer takes the bonus back. A newer offer replaces one still open. Billing shows the open offer under the customer. The rules are in `api/app/Services/Winback.php`.
Live Session View: each station has its own secret link code (`resources.live_token`, 16 characters, made when the station is added) and an on/off switch (`live_enabled`). Admin: `GET /api/admin/live-view`, `PUT /api/admin/live-view/{id}` (`enabled`), `POST /api/admin/live-view/{id}/regenerate` (new code; the old QR stops working). Public, no login: `GET /api/live/{code}` (station, type, shop name and the running session — never the customer's name, phone or note; 404 for a wrong code, 403 when switched off). The customer page is `/live/{code}` (`src/views/live/`); it refreshes every 5 seconds. QR codes point at the address the admin panel is open on, so open the admin on your real domain (or your PC's network address in testing) before downloading them, and make your web server send `/live/*` to `index.html` like `/admin`.
To change the admin password, edit `ADMIN_PASSWORD` in `api/.env`, run `config:cache`, then run `db:seed` again.
