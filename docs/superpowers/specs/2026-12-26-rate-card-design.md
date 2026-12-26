# Rate Card (admin panel) — design

Approved in conversation on 2026-12-26.

## Intent

The cafe admin sets the price list for each kind of gaming station in the admin panel (Shop Setup → Rate Card), not in code. Prices are stored in MySQL through the Laravel API.

## Goals

- **Available Game Types** card: a grid of tick boxes with a search box and an "N ACTIVE" badge. The types are PlayStation (PS4), PlayStation (PS5), Steering Wheel and PC/System Game.
- Ticking a type saves it as active and shows its card under **Added Game Types** ("N CONFIGURED" badge, plus a "Manage Resources" button that opens that admin page).
- Each card has these fields: Game Type Name, Billing Interval (min), a Fixed / Custom Pricing switch, and a "Prices & Settings" section that opens and closes. It also has a Save button and a delete icon, which unticks the type.
  - **Fixed:** one price per billing interval for each player count (1 … max players), plus a Max Players field.
  - **Custom:** a table of price packages, with one row per duration (minutes) and one column per player count, plus "+ Add duration" and a way to remove a row.
- Switching between Fixed and Custom doesn't lose prices. Unticking a type hides it but keeps its settings and prices.

## Non-goals

- The "Pricing help with AI assistance" box (it needs an AI service; it can come later).
- Connecting the public website's Pricing section to these tables. The site keeps using `src/models/pricing.js` until that's asked for.
- Adding or removing game types from the admin panel. The list is these four, created by the migration.

## Data

**`game_types`**: `id`, `slug` (unique), `name`, `is_active` (bool, default false), `billing_interval_min` (unsigned small int, default 60), `pricing_mode` (`fixed` | `custom`, default `fixed`), `max_players` (unsigned tiny int, default 1), `sort_order`, timestamps.

**`game_type_rates`**: `id`, `game_type_id` (foreign key, cascade on delete), `duration_min` (unsigned small int), `players` (unsigned tiny int), `price` (decimal 10,2, in ₹), timestamps. Unique on (`game_type_id`, `duration_min`, `players`).

Fixed pricing reads and writes the rows where `duration_min = billing_interval_min`. Custom pricing shows every row. Both share one set of rows, which is why switching modes keeps prices.

The migration creates the four types, filled with the website's current prices:
- **PS5** (custom, max 4 players, active): 60/180/300 min × 1–4 players, from `PS5_RATES`.
- **PS4** (custom, max 4 players, active): PS5 minus ₹50 per hour.
- **Steering Wheel** (fixed, 60 min, max 1 player, active): ₹120.
- **PC/System Game** (fixed, 60 min, max 1 player, not active): no prices.

## API (Sanctum, admin token)

- `GET /api/admin/game-types`: every type with its rates, ordered by `sort_order`.
- `PATCH /api/admin/game-types/{gameType}/active` with `{ is_active }`: tick or untick a type.
- `PUT /api/admin/game-types/{gameType}` with `{ name, billing_interval_min, pricing_mode, max_players, rates: [{ duration_min, players, price }] }`: save a card. This replaces all of the type's rates in one transaction. Validation: interval 1–1440, max players 1–10, players 1…max_players, duration 1–1440, price 0–1,000,000, no repeated (duration, players) pair.

## Front end (existing MVC layout)

- `models/admin/rateCardModel.js`: API calls, plus pure helpers for turning rows into a grid and back, and for moving the fixed rows when the interval changes.
- `controllers/admin/useRateCardController.js`: loading, search, tick/untick, and per-card draft, save and error state.
- `views/admin/RateCardView.jsx`: the two cards. Styles go in `admin.css`, matching the existing dark admin theme.

## Calls made by the builder

- Ticking saves at once. Card edits are saved with each card's Save button. Unticking throws away unsaved edits on that card.
- Lowering Max Players drops prices for player counts above it when the card is saved.
- Blank price cells aren't saved.
- If the billing interval changes while a card is on Fixed, its fixed prices move to the new interval. A custom row already at that duration is overwritten.
