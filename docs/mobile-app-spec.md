# Level X Esport Arena: Mobile App Spec

One React Native (Expo) app with two sides:

- **Customer side** (default, no login needed to browse): live station availability, prices and offers, game list, booking a slot, and, after a phone-number login, their loyalty credits, visit history and invoices.
- **Staff side** (behind the existing admin login): a phone version of the admin panel for running the café: stations and timers, billing, customers, Win Back, reports.

The app talks to the existing **Laravel API** of the café (`/api`). The staff side uses endpoints that already exist. The customer side needs new endpoints, listed in **Part B**. Build Part B in the Laravel project before (or alongside) the customer screens.

---

## How to use this spec

- Build in the phases in [Section 9](#9-phases-and-acceptance). Each phase ends in a working app.
- Where this spec gives a JSON field name, use exactly that name: it is what the API sends or expects.
- Endpoints marked **NEW** do not exist yet (Part B). Everything else exists today.
- Don't invent features that aren't here. Online payment is out of scope (customers pay at the counter).

---

# Part A: The mobile app

## 1. The café

| | |
|---|---|
| Name | Level X Esport Arena (from the API: `shop_name`) |
| Place | Jail Road, Nashik, Maharashtra, India |
| Phone | +91 87935 75629 |
| Email | levelxesportarena@gmail.com |
| Instagram | https://www.instagram.com/levelx.nashik/ |
| Hours | Every day, 12 PM – 10 PM |
| Stations | PS5 consoles, PS4 Zone, racing simulators (Steering Wheel), PC. The real list comes from the API. |
| Currency | Indian rupees, shown as `₹1,250.00` (`en-IN` formatting) |
| Time zone | Asia/Kolkata. The API sends times in UTC ISO-8601 (`2027-01-02T10:30:00.000Z`). Show them in Asia/Kolkata. |
| Phone numbers | 10-digit Indian mobile numbers, no `+91` (e.g. `9876543210`) |

## 2. Tech stack

- **Expo** (latest SDK), **TypeScript**, **Expo Router** (file-based navigation).
- **TanStack Query** for API calls, caching and polling.
- **expo-secure-store** for login tokens (never AsyncStorage for tokens).
- **expo-camera** to scan station QR codes.
- **expo-notifications** for push notifications (Phase 4).
- **expo-linking** to open WhatsApp, phone calls and Google Maps.
- Fonts with **expo-font**: `Chakra Petch` (headings) and `Exo 2` (body text), both from Google Fonts.
- Build with **EAS Build** for Android first (most customers are on Android), then iOS.

Config:

- `EXPO_PUBLIC_API_URL`: the API base including `/api`, e.g. `https://levelx.example.com/api`. In development: `http://<PC's LAN IP>/cafe/api/public/api` (WAMP) so a phone on the same Wi-Fi can reach it.

## 3. Talking to the API

- Every request: `Accept: application/json`; with a body, `Content-Type: application/json`.
- Logged-in requests: `Authorization: Bearer <token>`.
- There are two separate tokens, each kept in secure storage under its own key:
  - `staff_token`: from `POST /api/admin/login`. Lasts 12 hours.
  - `customer_token`: from `POST /api/app/auth/verify-otp` (**NEW**). Lasts 30 days.
- Use the staff token only for `/api/admin/*` and the customer token only for `/api/app/me*` and `/api/app/bookings*`.

Errors:

| Status | Meaning | What the app does |
|---|---|---|
| 401 | Token missing or expired | Clear that token and go to that side's login screen |
| 403 | Not allowed | Show the `message` |
| 404 | Not found | Show the `message` or "Not found" |
| 422 | Validation error: `{ "message": "...", "errors": { "field": ["message", ...] } }` | Show each `errors[field][0]` under its input; otherwise show `message` |
| 429 | Too many attempts | "Too many attempts. Please wait a minute and try again." |
| No response | Server unreachable | "Can't reach the café server. Check your internet." with a Retry button |

Timers: station timers tick on the phone, but use the server's clock. Responses from `/api/admin/stations` and `/api/live/{code}` include `now` (server time). Keep `offset = serverNow - Date.now()` and compute time played with `Date.now() + offset`.

Time played for a session = `(now or paused_at) − started_at − paused_seconds`. A paused session doesn't tick.

## 4. Look and feel

Dark esports style, matching the website.

| Token | Value | Use |
|---|---|---|
| background | `#070a14` | Screen background |
| background-2 | `#0d1324` | Tab bar, headers |
| card | `#111830` | Cards |
| card-2 | `#162040` | Raised cards, inputs |
| line | `rgba(255,255,255,0.10)` | Borders and dividers |
| primary | `#2563eb` | Buttons, active tabs (white text on it) |
| primary-light | `#60a5fa` | Links, highlights, focus rings |
| gold | `#fbbf24` | Prices, credits, offers |
| green | `#4ade80` | Free / success / "came back" |
| red | `#ef4444` | Errors, delete, "busy" |
| text | `#ffffff` | Main text |
| muted | `#aab3c9` | Secondary text |
| dim | `#7d87a3` | Hints, labels |

- Corner radius 16 for cards and 10 for inputs and buttons.
- Headings in Chakra Petch (bold, slightly spaced capitals for small labels). Body text in Exo 2.
- Minimum touch target 44×44. Support Android's back button and system font scaling.
- Every list has a loading state (skeleton), an empty state (friendly line), and an error state (message + Retry). Lists support pull-to-refresh.

## 5. Navigation

```
App start
├─ Customer side (default)          bottom tabs
│  ├─ Home
│  ├─ Live        (availability + scan QR)
│  ├─ Book
│  ├─ Rewards     (needs customer login)
│  └─ Profile     (customer login / account, "Staff login" link)
└─ Staff side (after staff login)   bottom tabs
   ├─ Stations
   ├─ Billing
   ├─ Customers
   ├─ Reports
   └─ More        (Win Back, Bookings, Rate card view, Log out, "Switch to customer app")
```

- The app opens on the customer side, unless a valid `staff_token` is stored and the last side used was staff.
- "Staff login" sits at the bottom of Profile, small, so customers don't mistake it for their own login.
- Deep links: `levelx://live/{code}` and `https://<domain>/live/{code}` open the Live station screen (these are the links in the station QR codes).

---

## 6. Customer side

### 6.1 Home

- Header: logo, café name, "Open now · closes 10 PM" or "Closed · opens 12 PM" (from shop hours).
- **Offer banner** (gold): the weekly offer from `GET /api/app/shop` (**NEW**) `offers[]`, e.g. "Monday – Friday, 12 PM – 5 PM: 50% off PS4, PS5 & racing".
- **If logged in**: a credits card: "You have **120 credits**", and "Redeem ₹100 at the counter" when `credits >= rules.redeem_at`, otherwise "**30 more** to unlock ₹100 off". If `winback_offer` is set: "Welcome back offer: **+30 bonus credits** if you play before 9 Jan".
- **Availability strip**: one chip per station type: "PS5 · 2 of 3 free" (from 6.2). Tap → Live tab.
- Buttons: **Book a slot**, **Call**, **WhatsApp us** (`https://wa.me/918793575629`), **Directions** (Google Maps link).
- **Games**: horizontal list per platform from `GET /api/games` (exists): `platforms[]: { slug, name, tag, games: [[name, genre], ...] }`. "See all" opens a searchable game list.

### 6.2 Live

**Availability** (no login): `GET /api/app/availability` (**NEW**), polled every 15 seconds while the screen is open.

```json
{
  "now": "2027-01-02T10:30:00.000Z",
  "types": [
    { "id": 2, "name": "PS5", "slug": "ps5", "total": 3, "free": 1,
      "next_free_at": "2027-01-02T10:45:00.000Z" }
  ]
}
```

Show a card per type: big "1 free" in green (or "All busy" in red), "of 3 stations", and when all are busy and `next_free_at` is set, "One should be free around 4:15 PM". `next_free_at` is only known when a running session has a stop timer; otherwise hide that line.

**Scan station QR**: a button opens the camera. QR codes contain a URL ending in `/live/{code}` (16 letters/digits). Read the code and open the Live station screen.

**Live station screen**: `GET /api/live/{code}` (exists, public), polled every 5 seconds.

```json
{
  "now": "...", "shop": "Level X Esport Arena",
  "station": { "name": "PS5 1", "type": "PS5" },
  "session": {
    "status": "running",            // or "paused"
    "players": 2, "interval_min": 60, "rate": 250, "is_happy_hour": false,
    "accessories": [{ "id": 1, "name": "Extra controller", "billing": "fixed", "price": 50, "qty": 1 }],
    "started_at": "...", "paused_at": null, "paused_seconds": 0, "ended_at": null
  }
}
```

- `session: null` → "This station is free. Ask the staff to start your session."
- Otherwise show a big timer (HH:MM:SS), "Paused" badge when paused, players, the rate ("₹250 per 60 min"), a "Happy hour" badge, and the **amount so far**:
  `intervals = max(1, ceil(played_seconds / (interval_min × 60)))`, amount = `rate × intervals` + each accessory (`fixed`: `price × qty`; `per_interval`: `price × qty × intervals`).
  Label it "Estimated. The counter has the final bill."
- 404 → "This QR code is not valid. Please ask the staff." 403 → "Live view is switched off for this station."
- Remember the last scanned station for 12 hours so the customer can reopen it from Live.

### 6.3 Prices

`GET /api/app/prices` (**NEW**, public). Reached from Home and from Book.

```json
{
  "types": [
    { "id": 2, "name": "PS5", "slug": "ps5", "billing_interval_min": 60, "max_players": 4,
      "prices": [{ "day": 1, "players": 1, "price": 150 }],
      "happy_hours": { "is_enabled": true, "starts_at": "12:00", "ends_at": "17:00", "days": [1,2,3,4,5],
                       "prices": [{ "day": 1, "players": 1, "price": 75 }] },
      "accessories": [{ "name": "Extra controller", "billing": "fixed", "price": 50 }] }
  ]
}
```

- `day`: 1 = Monday … 7 = Sunday.
- A tab per type. A table: rows = players (1…max), columns = "Today" and "Weekend" (or a day picker). Prices are per `billing_interval_min` minutes ("per hour" when 60).
- Happy hours shown as a highlighted row: "12 PM – 5 PM, Mon–Fri: ₹75".

### 6.4 Book a slot

Customers must be logged in to book (6.5). Bookings are requests: the café confirms them.

1. Pick a **station type** (from prices).
2. Pick a **date**: today + next 6 days.
3. Pick **players** (1 … `max_players`) and **duration** (30 min, 1 h, 2 h, 3 h).
4. Pick a **start time**: `GET /api/app/bookings/slots?game_type_id=2&date=2027-01-03&duration_min=60` (**NEW**):

   ```json
   { "slots": [{ "starts_at": "2027-01-03T06:30:00Z", "free": 2 }, { "starts_at": "...", "free": 0 }] }
   ```

   30-minute grid inside opening hours. `free: 0` slots are shown disabled.
5. Review: type, date, time, duration, players, estimated price (from prices), "Pay at the counter". Optional note (max 200 characters).
6. `POST /api/app/bookings` (**NEW**) `{ game_type_id, starts_at, duration_min, players, note }` → `201 { booking }`.
7. Success screen: "Request sent. We'll confirm shortly."

**My bookings** (from Book and Profile): `GET /api/app/bookings` (**NEW**): upcoming first, then past.
`booking: { id, game_type: { id, name }, starts_at, duration_min, players, note, status, created_at }`, `status`: `pending` | `confirmed` | `cancelled` | `arrived` | `no_show`.
Pending or confirmed bookings more than 1 hour away can be cancelled: `DELETE /api/app/bookings/{id}` (**NEW**).

### 6.5 Customer login (phone + one-time code)

1. Enter 10-digit mobile number (numeric keypad, digits only, max 10).
2. `POST /api/app/auth/request-otp` (**NEW**) `{ phone }` → `{ sent: true, expires_in: 300 }`. Show a 6-box code input with a 30-second "Resend code" countdown.
3. `POST /api/app/auth/verify-otp` (**NEW**) `{ phone, code, name? }`:
   - Known customer → `{ token, customer }`.
   - New number → `422` with `errors.name` ("Tell us your name"). Show a name field and send again with `name`.
4. Save `customer_token`. Go back to where the customer started (e.g. Rewards or the booking review).

Log out: `POST /api/app/auth/logout` (**NEW**), then delete the token.

### 6.6 Rewards (logged in)

`GET /api/app/me` (**NEW**):

```json
{
  "customer": { "id": 7, "name": "Ravi Kumar", "phone": "9876543210", "visits": 12, "spent": 2400.0, "credits": 120,
                "member_since": "2026-12-27T10:00:00Z" },
  "credit_rules": { "per_visit": 10, "redeem_at": 100, "rupees": 1 },
  "winback_offer": { "bonus_credits": 30, "expires_at": "2027-01-09T18:29:59Z" }
}
```

- Big credits number (gold) and a progress bar to `redeem_at`. How it works: "Earn 10 credits every paid visit. From 100 credits, get ₹1 off per credit (up to ₹100 a bill). Ask at the counter."
- Win-back offer card when `winback_offer` is not null.
- **Credit history**: `GET /api/app/me/credits` (**NEW**): `entries[]: { date, credits, label }`, newest first, e.g. `+10 Visit INV-20270102-0003`, `-100 Redeemed INV-...`, `+30 Win-back bonus`.
- **Visits**: `GET /api/app/me/invoices?page=1` (**NEW**): `invoices[]: { number, paid_at, stations[], played_seconds, total, credits_earned, credits_redeemed }`, 20 per page, infinite scroll. Tap → invoice.
- **Invoice**: `GET /api/app/me/invoices/{number}` (**NEW**): the same receipt the counter prints (see 7.2 "Invoice"). Buttons: Share (PDF) and Close.

### 6.7 Profile

- Logged out: "Log in with your phone" card, then shop info (hours, address, phone, Instagram, email) and app version.
- Logged in: name (edit: `PUT /api/app/me` **NEW** `{ name }`), phone (read-only), notification settings (Phase 4), My bookings, Log out.
- Bottom: small "Staff login" link.

---

## 7. Staff side

Existing endpoints. Staff log in with the admin panel's email and password.

### 7.1 Staff login

- `POST /api/admin/login` `{ email, password }` → `{ token, user: { id, name, email } }`. 5 attempts per minute.
- `GET /api/admin/me` → `{ user }` (check on app start). `POST /api/admin/logout`.
- Tokens last 12 hours. On 401, return to staff login with "Your session ended. Please log in again."

### 7.2 Stations (staff home)

`GET /api/admin/stations`, polled every 5 seconds while open:

```json
{
  "now": "...",
  "stations": [{
    "id": 1, "name": "PS5 1",
    "type": { "id": 2, "name": "PS5", "slug": "ps5", "billing_interval_min": 60, "max_players": 4,
              "rates": [{ "players": 1, "price": 150 }], "is_happy_hour": false,
              "accessories": [{ "id": 1, "name": "Extra controller", "billing": "fixed", "price": 50 }],
              "games": ["EA FC 25", "GTA V"] },
    "session": null
  }]
}
```

`session`, when running or paused: `{ id, status, players, interval_min, rate, is_happy_hour, customer_id, customer_name, customer_phone, note, game_name, accessories: [{id,name,billing,price,qty}], started_at, paused_at, paused_seconds, stop_after_min, ended_at, amount }`.

Screen: a grid of station cards (2 columns on phones), grouped by type. Each card shows name, status (Free green / Running blue / Paused amber), timer, players, amount so far (same formula as 6.2), customer name, game.

Actions on a card:

| Action | Call |
|---|---|
| Start | `POST /api/admin/stations/{id}/sessions` `{ players }` |
| Pause / Resume | `POST /api/admin/sessions/{id}/pause` · `/resume` |
| Finish (goes to Billing) | `POST /api/admin/sessions/{id}/finish` |
| Reset (discard, not billed; confirm first) | `DELETE /api/admin/sessions/{id}` |
| Edit session | `PATCH /api/admin/sessions/{id}` with any of: `players`, `accessories: [{id, qty}]`, `customer_name`, `customer_phone` (10 digits), `note`, `game_name` (max 100, suggestions from `type.games`), `stop_after_min` (1–1440 or null), `elapsed_seconds` (0–86400) |

The edit sheet has: players stepper, accessories with quantity steppers, customer phone (when 10 digits, look up the customer with `GET /api/admin/customers?search={phone}&limit=6` and fill the name), name, game (autocomplete), note, "Stop after" minutes, "Edit timer" (HH:MM). Start/Finish/Pause respond with the updated `station`; replace that card.

### 7.3 Billing

`GET /api/admin/billing` → `{ sessions: [...], revenue_today }`. Each session:
`{ id, station, type_name, game_name, players, interval_min, intervals, rate, started_at, ended_at, played_seconds, accessories, play_amount, accessories_amount, amount, customer_id, customer_name, customer_phone }`.

- List of finished sessions waiting to be billed, with checkboxes. "Today: ₹12,450" at the top.
- Per session: **Continue** (back to its station: `POST /api/admin/billing/{id}/continue`), **Edit play charge** (`PATCH /api/admin/billing/{id}` `{ play_amount }`), **Reset** (`DELETE /api/admin/billing/{id}`, confirm first).
- **Generate bill** for the selected sessions, in a sheet:
  - Customer phone + name (with the same lookup as 7.2; show visits, spent and credits of a found customer, and "Win Back offer: +30 bonus credits when this bill is paid" when the customer has `winback_offer`).
  - Discount or price increase: flat ₹ or %, optionally on accessories too.
  - "Redeem credits" switch, shown when the customer has `credits >= credit_rules.redeem_at` (both from the customer lookup response).
  - Preview: `POST /api/admin/invoices/preview` with
    `{ session_ids: [...], adjustment: { type: "flat"|"percent", value, accessories: bool }, redeem_credits: bool, customer_name, customer_phone }` → `{ invoice }`.
  - Pay: choose **Cash / UPI / Card** → `POST /api/admin/invoices` with the same body plus `payment_mode: "cash"|"upi"|"card"` → `201 { invoice }`.

**Invoice** (the receipt, used by billing, reports and the customer app): `{ id, number, shop_name, date: "02/01/2027", time: "16:30", customer_name, customer_phone, items: [{ station, type_name, game, started_at, ended_at, played_seconds, lines: [{ label, amount }] }], gaming_total, accessories_total, subtotal, adjustment, credits_redeemed, credit_discount, credits_earned, credits_balance, total, payment_mode, paid }`. `date` and `time` are already in shop time. A preview has no `id` and `paid: false`.
Show: shop name, number, date and time, billed to, each item with its lines, discount and "Credits redeemed (100)", **TOTAL**, "Paid by UPI", then "Credits earned +10" and "Credit balance 130" for customers.
Buttons: **WhatsApp** (opens `https://wa.me/91{phone}?text=<invoice as text>`; no emoji in the text, the link breaks them), **Share PDF** (render the receipt to PDF with `expo-print` and share with `expo-sharing`), **Done**.

### 7.4 Customers

- `GET /api/admin/customers?search=` → `{ customers: [...], stats: { total, new_this_month }, default_credit, credit_rules }`. Customer: `{ id, name, phone, credit_limit, created_at, visits, credits, played_seconds, spent, winback_offer }`.
- Searchable list (name or phone) with sort (name, visits, credits, spent). Tap a row → customer sheet.
- Add / edit: `POST /api/admin/customers` · `PUT /api/admin/customers/{id}` `{ name, phone, credit_limit }` (phone: 10 digits, unique). Delete: `DELETE /api/admin/customers/{id}` (confirm).
- History: `GET /api/admin/customers/{id}/sessions` → `sessions[]: { id, station, players, started_at, ended_at, played_seconds, amount, note }`.
- Credits: `GET /api/admin/customers/{id}/credits` → `adjustments[]: { id, credits, note, created_at }`; add or remove: `POST /api/admin/customers/{id}/credits` `{ credits, note }` (whole number, negative removes, not below zero).
- Buttons on the customer sheet: **Call** (`tel:`), **WhatsApp** (`https://wa.me/91{phone}`).

### 7.5 Win Back (More → Win Back)

- `GET /api/admin/winback?days=14` → `{ days, settings: { after_days, bonus, valid_days, message }, shop_name, customers: [...], stats: { sent, returned, bonus_given, revenue }, recent: [...] }`.
  Customer: `{ id, name, phone, visits, spent, credits, last_visit_at, days_away, offer }`; offer: `{ id, bonus_credits, days_away, sent_at, expires_at, returned_at, invoice_number, status: "sent"|"returned"|"expired" }` or null.
- Filter chips: 7 / 14 / 30 / 60 / 90+ days. Stats row: Messaged, Came back (%), Bonus credits given, Bills from comebacks (last 30 days).
- **WhatsApp** button per customer:
  1. Build the message from `settings.message`, replacing `{name}` (first name), `{days}` (`days_away`), `{bonus}` (`settings.bonus`), `{expiry}` (today + `valid_days`, e.g. "9 Jan"), `{shop}` (`shop_name`).
  2. Open `https://wa.me/91{phone}?text={encoded message}` right away.
  3. Then `POST /api/admin/winback/{customer_id}/offers` `{ bonus_credits: settings.bonus, valid_days: settings.valid_days }` → `201 { offer }`, and update the row. If this fails, say "WhatsApp opened, but the offer wasn't saved. The bonus won't be added. Try again."
  When the offer is still open, the button says "Send again".
- Settings sheet: days away (1–365), bonus (1–1000), offer lasts (1–60 days), message (max 700) with a live preview → `PUT /api/admin/winback/settings`.

### 7.6 Reports

Tabs: Today · Revenue · Usage · Expenses.

- **Revenue**: `GET /api/admin/reports/revenue?from=YYYY-MM-DD&to=YYYY-MM-DD` → `{ from, to, summary: { total, cash, online, invoices, bill_amount, discounts }, invoices: [...] }`. Day / week / month pickers. Summary cards and the invoice list; tap → invoice (7.3). Correct customer or payment mode: `PUT /api/admin/invoices/{id}` `{ customer_name, customer_phone, payment_mode }`. Delete (sessions go back to Billing; confirm): `DELETE /api/admin/invoices/{id}`.
- **Usage**: `GET /api/admin/reports/usage?from=&to=` → `{ from, to, stations, summary: { played_seconds, sessions, avg_seconds, peak: { hour, seconds } }, rows: [{ id, station, game_type, started_at, ended_at, played_seconds, status }] }` (one row per session). Show the summary, a "busiest hour" card, and time played per station (add up `rows` by `station`).
- **Expenses**: `GET /api/admin/reports/expenses?month=YYYY-MM` → `{ revenue, income, expenses, net, margin, entries, categories }`. Add / edit / delete entries: `POST /api/admin/ledger-entries` `{ kind: "income"|"expense", title, category_id, amount, entry_date: "YYYY-MM-DD", payment_type, cash_amount, online_amount, notes }` (`payment_type`: `cash`, `online` or `split`; `cash_amount` and `online_amount` only for `split`), `PUT|DELETE /api/admin/ledger-entries/{id}`. New category: `POST /api/admin/ledger-categories` `{ kind, name }`.

Revenue and usage take whole shop days: `from` and `to` are required, `to` on or after `from`, at most 366 days.

### 7.7 Bookings (More → Bookings, Phase 3)

- `GET /api/admin/bookings?date=YYYY-MM-DD` (**NEW**) → `{ bookings: [{ id, customer: { id, name, phone }, game_type: { id, name }, starts_at, duration_min, players, note, status }] }`.
- Day view as a timeline per station type. A badge on the More tab shows the number of `pending` bookings.
- Actions: Confirm, Cancel, Arrived, No-show → `PATCH /api/admin/bookings/{id}` (**NEW**) `{ status }`. "Arrived" offers to start a station for them (7.2 Start, then fill in their phone).
- Call / WhatsApp the customer.

---

## 8. Security and privacy

- Tokens only in expo-secure-store. Delete them on logout.
- The customer side never calls `/api/admin/*`.
- Never show another customer's name or phone on the customer side (availability and live views carry no customer details).
- HTTPS only in production builds; the API URL comes from config, not user input.
- Android: no `usesCleartextTraffic` in release builds (allowed only in development for the WAMP address).
- Don't log tokens, codes or phone numbers to the console in release builds.

## 9. Phases and acceptance

**Phase 1: Staff app (uses only existing endpoints)**
- Staff login and logout; Stations with live timers and all actions; Billing with preview, pay, WhatsApp and PDF; Customers; Win Back.
- Done when: staff can run a full shift from the phone: start a station, add an accessory, finish, bill with a discount and credits, send the invoice on WhatsApp, and the same invoice appears in the web admin's Daily Revenue.

**Phase 2: Customer app, browse and login**
- Needs Part B items B1–B4.
- Home, Live (availability, QR scan, live station), Prices, Games, customer login, Rewards, invoices, Profile.
- Done when: a customer logs in with their phone, sees the same credit balance as Customer Details in the admin, opens last visit's invoice, and scans a station QR code to watch the timer.

**Phase 3: Bookings**
- Needs Part B item B5. Customer booking flow and My bookings; staff Bookings screen.
- Done when: a booking made in the app shows as pending for staff, staff confirm it, and the customer sees "Confirmed".

**Phase 4: Push notifications**
- Needs Part B item B6. Notifications: booking confirmed or cancelled, booking reminder 1 hour before, win-back offer (in addition to WhatsApp), "10 minutes left" when a stop timer is about to end on the customer's station.
- Done when: each notification arrives on a real Android phone and opens the right screen.

Reports (7.6) can go in Phase 1 or later, as time allows.

## 10. Out of scope

Online payments, wallet top-ups, chat, tournaments, reviews, multi-branch support, staff accounts with different permissions (there is one admin login today).

---

# Part B: Backend changes (Laravel, `api/` folder)

Build these in the existing Laravel 13 project, following its conventions: controllers in `app/Http/Controllers`, money as decimals, times stored in UTC and shown in `config('app.shop_timezone')`, feature tests in `tests/Feature` for every endpoint, and the README's API list kept up to date.

All new customer endpoints live under `/api/app`.

### B1. Customer login by one-time code

- Add `Laravel\Sanctum\HasApiTokens` to `App\Models\Customer`. Customer tokens get the ability `customer`; admin tokens keep `admin`.
- New middleware (or ability check) so `/api/app/me*` and `/api/app/bookings*` accept only tokens of a `Customer` with ability `customer`, and `/api/admin/*` accepts only `User` tokens with ability `admin`. Test both directions.
- Table `customer_otps`: `id`, `phone` (10), `code_hash`, `attempts` (tinyint), `expires_at`, `created_at`.
- `POST /api/app/auth/request-otp` `{ phone }`: 6-digit code, hashed, valid 5 minutes, at most 5 wrong tries. Limits: 1 per 30 seconds and 5 per hour per phone, 20 per hour per IP. Always answer `{ sent: true, expires_in: 300 }` (don't reveal whether the number is a customer).
- `POST /api/app/auth/verify-otp` `{ phone, code, name? }`: right code → delete it; find the customer by phone, or create one when `name` is given (otherwise `422 errors.name`). Returns `{ token, customer }`. Token: 30 days.
- `POST /api/app/auth/logout`: revokes the current token.
- Sending the code: a small `OtpSender` interface with drivers chosen by `OTP_DRIVER` in `.env`:
  - `log` (development): writes the code to the Laravel log.
  - `msg91` or `twilio` (SMS). Note: SMS to Indian numbers needs a DLT-registered sender ID and template.
  - `whatsapp` (WhatsApp Cloud API with an approved authentication template).

### B2. Customer account

- `GET /api/app/me` → `{ customer: { id, name, phone, visits, spent, credits, member_since }, credit_rules, winback_offer }`. Reuse `Customer::withCredits()`, `VisitCredits::rules()` and the open `WinbackOffer` (as `CustomerController` does).
- `PUT /api/app/me` `{ name }` (1–100 characters).
- `GET /api/app/me/credits` → `entries[]` merged from invoices (`visit_credits` as "+10 Visit {number}", `credits_redeemed` as "-100 Redeemed {number}") and `credit_adjustments` ("+30 {note}"), newest first, at most 100.
- `GET /api/app/me/invoices?page=` → this customer's invoices, 20 per page, newest first.
- `GET /api/app/me/invoices/{number}` → `Invoice::receipt()`; 404 when the invoice isn't this customer's.

### B3. Public info (no login, throttle 60/min)

- `GET /api/app/shop` → `{ shop_name, phone, email, address, maps_url, instagram, hours: { opens: "12:00", closes: "22:00" }, offers: [{ title, sub, price }] }`. Store these in `settings` (or config) so they can change without an app update.
- `GET /api/app/prices` → game types that have stations, with day prices, happy hours and accessories (same data as `RateCardController::index`, without staff-only fields).
- `GET /api/games` already exists.

### B4. Availability (no login, throttle 120/min)

- `GET /api/app/availability` → per game type with stations: `total` (stations not offline), `free` (no running or paused session), `next_free_at` (earliest end among running sessions that have `stop_after_min`: `started_at + paused_seconds + stop_after_min`; null if none). Plus `now`. No customer data.

### B5. Bookings

- Table `bookings`: `id`, `customer_id` (FK, cascade), `game_type_id` (FK), `starts_at`, `ends_at`, `players`, `note` (200, nullable), `status` (`pending|confirmed|cancelled|arrived|no_show`), timestamps; index on `(game_type_id, starts_at)`.
- Rules: start on a 30-minute grid, inside opening hours, between now + 30 minutes and 7 days ahead; `duration_min` in 30/60/120/180; players 1…`max_players`; at most 2 open bookings per customer.
- A slot's `free` = stations of that type (not offline) − pending and confirmed bookings overlapping it. Refuse a booking when `free` is 0 (lock while checking, as billing does).
- Customer: `GET /api/app/bookings/slots`, `GET|POST /api/app/bookings`, `DELETE /api/app/bookings/{id}` (own bookings, pending/confirmed, more than 1 hour ahead → `cancelled`).
- Staff: `GET /api/admin/bookings?date=`, `PATCH /api/admin/bookings/{id}` `{ status }`.
- Add a "Bookings" page to the web admin too (the sidebar already has a "Bookings · Soon" entry).

### B6. Push notifications

- Table `device_tokens`: `id`, `customer_id` (nullable), `user_id` (nullable), `expo_token` (unique), `platform`, `last_seen_at`.
- `POST /api/app/devices` `{ expo_token, platform }` (customer token) and `POST /api/admin/devices` (staff token); `DELETE` on logout.
- Send through the Expo Push API from a queued job. Events: booking status changed; booking reminder (scheduled command every 5 minutes); win-back offer recorded; stop timer 10 minutes before the end for a session linked to a customer; new booking (to staff).

### B7. CORS and hosting

- Native apps don't send an `Origin` header, so CORS doesn't affect them. If an Expo web build is used, add its address to `CORS_ALLOWED_ORIGINS`.
- The API must be served over HTTPS in production.
