# Level X Admin (mobile app)

The phone version of the web admin panel, for owner and staff. Built from [`docs/admin-app-spec.md`](../docs/admin-app-spec.md).
It talks to the existing Laravel API in [`../api`](../api): no backend changes.

**Built so far: Phase 1 (Run a shift)**: Login, Stations (start / pause / resume / finish / reset, players, accessories,
customer lookup, game, note, stop timer, edit timer), Billing (continue / edit charge / reset, bill with discount or increase,
loyalty credits, Win Back note, Mark as paid by Cash / UPI / Card) and the invoice (WhatsApp, PDF, Print).
Customers, Reports and the rest of More come in Phases 2 and 3.

## Run it on your phone (Expo Go)

1. Copy `.env.example` to `.env.local` and set `EXPO_PUBLIC_API_URL` to your PC's LAN address,
   e.g. `http://192.168.1.10/cafe/api/public/api` (WAMP running, phone on the same Wi-Fi).
2. `npm install` (the `.npmrc` sets `legacy-peer-deps`; Expo Router's web packages need it).
3. `npx expo start`, then scan the QR code with Expo Go.
4. Log in with the admin email and password from `api/.env`.

For a quick look in a browser: `npx expo start --web` (web is only a preview; on web the token is kept in localStorage,
and the API must allow `http://localhost:8081` in `CORS_ALLOWED_ORIGINS`).

## Build

- Development build (allows `http://` to the WAMP address): `APP_VARIANT=development npx eas-cli@latest build -p android --profile development`
- Production build (HTTPS only): `npx eas-cli@latest build -p android`

## Code layout

```
src/
  app/            screens (Expo Router): login, (tabs)/index = Stations, billing, customers, reports, more
  components/     UI kit, station card, session / start / bill / invoice sheets, customer lookup, confirm dialog
  lib/            api client, auth, server clock, pricing, formatting (₹ en-IN, Asia/Kolkata), invoice text/HTML, queries
```

## Checks

- `npx tsc --noEmit` and `npx @expo/agent-cli lint`
