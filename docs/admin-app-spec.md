# Level X Esport Arena: Admin Mobile App Spec

A React Native (Expo) app for the **owner and staff** of Level X Esport Arena. It is the phone version of the web admin panel (`/admin`): run stations and timers, bill customers, manage customers and credits, send Win Back offers, see reports, and change the shop setup.

It uses the café's existing **Laravel API** (`/api/admin/*`). **No backend changes are needed**: every endpoint in this spec already exists.

---

## How to use this spec

- Build in the phases in [Section 12](#12-phases-and-acceptance). Each phase ends in a working app.
- Where this spec gives a JSON field name, use exactly that name: it is what the API sends or expects.
- Don't invent features or endpoints that aren't here. If something seems missing, leave it out and note it.
- The web admin panel stays. Both can be used at the same time: they share the same data.

---

## 1. The café

| | |
|---|---|
| Name | Level X Esport Arena (the API sends `shop_name` where needed) |
| Place | Jail Road, Nashik, Maharashtra, India |
| Stations | PS5 consoles, PS4 Zone, racing simulators (Steering Wheel), PC. The real list comes from the API. |
| Currency | Indian rupees, shown as `₹1,250.00` (`en-IN` formatting, 2 decimals) |
| Time zone | Asia/Kolkata. The API sends times in UTC ISO-8601 (`2027-01-02T10:30:00.000Z`). Show them in Asia/Kolkata. |
| Phone numbers | 10-digit Indian mobile numbers, no `+91` (e.g. `9876543210`). WhatsApp links add `91` in front. |
| Days of week | `1` = Monday … `7` = Sunday |

## 2. Tech stack

- **Expo** (latest SDK), **TypeScript**, **Expo Router** (file-based navigation).
- **TanStack Query** for API calls, caching, polling and refetch on focus.
- **expo-secure-store** for the login token (never AsyncStorage).
- **expo-print** + **expo-sharing** to make and share invoice PDFs and report PDFs.
- **expo-file-system** + **expo-sharing** for Excel (CSV) exports.
- **react-native-qrcode-svg** to show station QR codes (Live View).
- **expo-linking** to open WhatsApp and phone calls.
- **expo-haptics** for a short tap on Start / Finish / Pay.
- **expo-keep-awake** on the Stations screen (optional setting), so a counter phone or tablet stays on.
- Fonts with **expo-font**: `Chakra Petch` (headings) and `Exo 2` (body), both from Google Fonts.
- Build with **EAS Build**: Android first, iOS later. Works on phones and tablets (tablets show two columns where noted).

Config:

- `EXPO_PUBLIC_API_URL`: the API base including `/api`, e.g. `https://levelx.example.com/api`.
  In development: `http://<PC's LAN IP>/cafe/api/public/api` (WAMP), so a phone on the same Wi-Fi reaches it.
- `EXPO_PUBLIC_SITE_URL`: the website address, e.g. `https://levelx.example.com`. Used to build station QR links (`{SITE_URL}/live/{token}`).

## 3. Talking to the API

- Every request: `Accept: application/json`; with a body, `Content-Type: application/json`.
- After login: `Authorization: Bearer <token>`.
- Keep one API client that adds these headers, parses JSON, and turns errors into one error type with `message`, `status` and `errors`.

Errors:

| Status | Meaning | What the app does |
|---|---|---|
| 401 | Token missing or expired | Delete the token, go to Login: "Your session ended. Please log in again." |
| 404 | Not found (e.g. deleted elsewhere) | Show the `message` or "This was deleted.", then refresh the list |
| 422 | Validation: `{ "message": "...", "errors": { "field": ["message", ...] } }` | Show `errors[field][0]` under each input; otherwise show `message` in an alert |
| 429 | Too many attempts | "Too many attempts. Please wait a minute and try again." |
| 5xx | Server error | "Something went wrong on the server." with Retry |
| No response | Server unreachable | A red bar at the top: "Can't reach the café server". Keep showing the last data; retry automatically |

Live timers: the phone ticks every second but uses the server's clock. `GET /api/admin/stations` returns `now` (server time). Keep `offset = Date.parse(now) − Date.now()` and use `Date.now() + offset` as "now".

- Time played = `(paused_at ?? now) − started_at − paused_seconds` (seconds). A paused session doesn't tick.
- Billing intervals = `max(1, ceil(played_seconds / (interval_min × 60)))`.
- Amount so far = `rate × intervals` + accessories (`fixed`: `price × qty`; `per_interval`: `price × qty × intervals`). `rate` can be `null` when the Rate Card has no price for that many players: show "No price set".

## 4. Look and feel

Dark esports style, matching the website and web admin.

| Token | Value | Use |
|---|---|---|
| background | `#070a14` | Screen background |
| background-2 | `#0d1324` | Tab bar, headers |
| card | `#111830` | Cards |
| card-2 | `#162040` | Raised cards, inputs |
| line | `rgba(255,255,255,0.10)` | Borders and dividers |
| primary | `#2563eb` | Main buttons, active tab (white text) |
| primary-light | `#60a5fa` | Links, highlights, focus rings |
| gold | `#fbbf24` | Prices, credits, happy hour |
| green | `#4ade80` / `#16a34a` | Free station, paid, success, WhatsApp buttons |
| amber | `#fbbf24` | Paused, waiting |
| red | `#ef4444` | Errors, delete, reset |
| text | `#ffffff` | Main text |
| muted | `#aab3c9` | Secondary text |
| dim | `#7d87a3` | Hints, labels |

- Corner radius 16 for cards, 10 for inputs and buttons. Minimum touch target 44×44.
- Headings in Chakra Petch; small labels in capitals with letter spacing. Body text in Exo 2. Numbers and timers in tabular figures.
- Every list: skeleton while loading, a friendly empty state, an error state with Retry, pull-to-refresh.
- Destructive actions (Reset, Delete) always ask first, in a dialog that names what will be lost, with a red confirm button.
- Forms: show server errors under the field, disable the Save button while saving, keep the keyboard from covering inputs.

## 5. Navigation

```
Login
└─ Main (bottom tabs)
   ├─ Stations     (the Dashboard: station cards)
   ├─ Billing      (badge = sessions waiting to be billed)
   ├─ Customers
   ├─ Reports
   └─ More
      ├─ Win Back
      ├─ Shop Setup
      │  ├─ Rate Card
      │  ├─ Manage Resources (stations)
      │  ├─ Manage Snacks
      │  └─ Live Session View (QR codes)
      ├─ Game List
      ├─ Settings (keep screen on, default credit limit)
      └─ Log out
```

- The Billing badge comes from `GET /api/admin/billing` (`sessions.length`), refreshed with the Stations poll.
- On tablets, Stations and Billing can show side by side.
- Android back button: closes sheets first, then goes back.

---

## 6. Login

- Screen: logo, "Admin login", email, password (show/hide), **Log in**.
- `POST /api/admin/login` `{ email, password }` → `{ token, user: { id, name, email } }`. Wrong details → `422 errors.email`. Limit 5 tries a minute (429).
- Save the token in secure storage. On app start, if a token exists: `GET /api/admin/me` → `{ user }`; 401 → Login.
- Tokens last **12 hours** (one shift). Log out: `POST /api/admin/logout`, then delete the token.
- Show the admin's name and email at the top of More.

---

## 7. Stations (home tab)

`GET /api/admin/stations`, polled **every 5 seconds** while the screen is open (and refetched when the app comes back to the foreground):

```json
{
  "now": "2027-01-02T10:30:00.000Z",
  "stations": [{
    "id": 1, "name": "PS5 1",
    "type": {
      "id": 2, "name": "PS5", "slug": "ps5", "billing_interval_min": 60, "max_players": 4,
      "rates": [{ "players": 1, "price": 150 }, { "players": 2, "price": 250 }],
      "is_happy_hour": false,
      "accessories": [{ "id": 1, "name": "Extra controller", "billing": "fixed", "price": 50 }],
      "games": ["EA FC 25", "GTA V"]
    },
    "session": null
  }]
}
```

When a station has a running or paused session, `session` is:

```json
{
  "id": 91, "status": "running", "players": 2, "interval_min": 60, "rate": 250, "is_happy_hour": false,
  "customer_id": 7, "customer_name": "Ravi", "customer_phone": "9876543210",
  "note": null, "game_name": "EA FC 25",
  "accessories": [{ "id": 1, "name": "Extra controller", "billing": "fixed", "price": 50, "qty": 1 }],
  "started_at": "...", "paused_at": null, "paused_seconds": 0, "stop_after_min": 120,
  "ended_at": null, "amount": null
}
```

`status`: `running` or `paused`. A session paused because its stop timer was reached has `status: "paused"` and played minutes ≥ `stop_after_min`: show "Time's up" in red.

### Screen

- Filter chips at the top: All · one per type (PS5, PS4, …) · Free · Busy.
- Station cards: 2 columns on phones, 3–4 on tablets. Each card:
  - Name, type, status pill: **Free** (green) / **Running** (blue) / **Paused** (amber) / **Time's up** (red).
  - When busy: big timer `HH:MM:SS`, players ("2P"), amount so far, customer name, game, a "Happy hour" badge, and the stop timer ("Stops at 6:30 PM" or "20 min left").
  - When free: the 1-player rate ("₹150 / 60 min") and a **Start** button.
- Empty (no stations): "No stations yet. Add them in Shop Setup → Manage Resources." with a button there.

### Actions

| Action | Call | Notes |
|---|---|---|
| Start | `POST /api/admin/stations/{id}/sessions` `{ players }` | Ask players (1…`max_players`, default 1) in a small sheet |
| Pause | `POST /api/admin/sessions/{id}/pause` | |
| Resume | `POST /api/admin/sessions/{id}/resume` | |
| Finish | `POST /api/admin/sessions/{id}/finish` | Confirm with the final amount; the session moves to Billing |
| Reset | `DELETE /api/admin/sessions/{id}` → 204 | Discards the session, not billed. Confirm: "Reset PS5 1? 1:12:05 of play will be thrown away and not billed." |
| Edit | `PATCH /api/admin/sessions/{id}` | See below |

Start, Pause, Resume and Finish respond with `{ now, station }` (Finish also with `session`). Replace that station's card with the returned `station` straight away, without waiting for the next poll.

### Session sheet (tap a busy card)

Shows the timer and amount live, and lets staff change:

| Field | Sent as | Rules |
|---|---|---|
| Players | `players` | 1…`max_players`; the rate changes with it |
| Accessories | `accessories: [{ id, qty }]` | From `type.accessories`; quantity steppers; send the whole list |
| Customer phone | `customer_phone` | 10 digits or empty |
| Customer name | `customer_name` | max 100 |
| Game | `game_name` | max 100; suggestions from `type.games` |
| Note | `note` | staff-only note |
| Stop after | `stop_after_min` | minutes of play, 1–1440, or `null` to switch off. Must be more than the minutes already played. Raising it after "Time's up" resumes play. Quick buttons: +30 min, +1 h, Off |
| Edit timer | `elapsed_seconds` | 0–86400, entered as HH:MM, for when staff forgot to press Start |

Send only the changed fields in one `PATCH`. It responds with the updated station.

**Customer lookup** (used here and in Billing): when the phone reaches 3+ digits, call `GET /api/admin/customers?search={digits}&limit=6` (debounced 250 ms) and show matches whose phone starts with the digits. At 10 digits: an exact match shows "Found: Ravi · 12 visits · 120 credits" and fills the name; no match shows "New customer: add a name to save them". A new customer is saved by the API once a name is given.

---

## 8. Billing

`GET /api/admin/billing` → `{ sessions: [...], revenue_today }`. Poll with the Stations screen (every 5 s while Billing is open; every 30 s otherwise for the badge).

Session waiting to be billed:

```json
{
  "id": 91, "station": "PS5 1", "type_name": "PS5", "game_name": "EA FC 25", "players": 2,
  "interval_min": 60, "intervals": 2, "rate": 250,
  "started_at": "...", "ended_at": "...", "played_seconds": 4325,
  "accessories": [{ "id": 1, "name": "Extra controller", "billing": "fixed", "price": 50, "qty": 1 }],
  "play_amount": 500, "accessories_amount": 50, "amount": 550,
  "customer_id": 7, "customer_name": "Ravi", "customer_phone": "9876543210"
}
```

### Screen

- Top: "Today's revenue ₹12,450" (tap to hide or show, remembered).
- List of sessions with a checkbox each: station, type, game, start–end time, time played, players, amount, customer.
- Row actions (swipe or ⋯ menu):
  - **Continue**: the customer is still playing: `POST /api/admin/billing/{id}/continue` → `{ session_id }`. Puts it back on its station (the time it sat finished isn't billed). 422 if that station already has another session.
  - **Edit charge**: `PATCH /api/admin/billing/{id}` `{ play_amount }` → `{ session }` (play charge only; accessories stay).
  - **Reset**: `DELETE /api/admin/billing/{id}` (confirm; not billed).
- Selecting a session that has a customer fills the bill's customer fields if they're empty.
- Bottom bar: "2 selected · ₹1,100" and **Generate bill**.

### Bill sheet

1. **Customer**: phone + name, with the lookup from Section 7. For a found customer show Visits, Spent, Credits, Credit limit, and:
   - "Earns 10 credits for this visit. 30 more needed to redeem." or, when `credits >= credit_rules.redeem_at`, a **Redeem 100 credits (₹100 off)** switch. (`credit_rules` comes in the customer lookup response: `{ per_visit, redeem_at, rupees }`.)
   - When the customer has `winback_offer` (not null): "Win Back offer: +30 bonus credits when this bill is paid." (green).
2. **Discount / price increase**: a ₹ / % toggle and an "Also on accessories" switch. Sent as `adjustment: { type, value, accessories }`:
   - `type: "percent"`: a **discount** of 0–100, no sign (`10` = 10% off). There is no percentage increase.
   - `type: "flat"`: rupees, **negative = discount, positive = increase** (`-50` = ₹50 off, `20` = ₹20 more). For flat, show a Discount / Increase toggle and send the sign from it.
   - A discount never takes the bill below ₹0.
3. **Totals** (live, from the preview): Gaming, Accessories, Subtotal, Discount, Credits redeemed, **Total**.
4. Preview: `POST /api/admin/invoices/preview`
   `{ session_ids: [91, 92], adjustment: {...}, redeem_credits: true|false, customer_name, customer_phone }` → `{ invoice }` (call again, debounced, when anything changes).
5. **Mark as paid**: choose **Cash**, **UPI** or **Card** → `POST /api/admin/invoices` with the same body plus `payment_mode: "cash"|"upi"|"card"` → `201 { invoice }`.
   Errors: 422 if a session was already billed or reset elsewhere ("These sessions were billed or changed on another device": refresh).
6. After paying: show the invoice (below) with WhatsApp / PDF / Done. Done clears the selection and refreshes Billing.

### Invoice

Used after paying, in Reports, and from a customer's history.

```json
{
  "id": 310, "number": "INV-20270102-0003", "shop_name": "Level X Esport Arena",
  "date": "02/01/2027", "time": "16:30",
  "customer_name": "Ravi", "customer_phone": "9876543210",
  "items": [{ "station": "PS5 1", "type_name": "PS5", "game": "EA FC 25",
              "started_at": "...", "ended_at": "...", "played_seconds": 4325,
              "lines": [{ "label": "Base (2P) × 2 units (60 min)", "amount": 500 }, { "label": "Extra controller × 1", "amount": 50 }] }],
  "gaming_total": 500, "accessories_total": 50, "subtotal": 550,
  "adjustment_type": "flat", "adjustment_value": -50, "adjust_accessories": false, "adjustment": -50,
  "credits_redeemed": 100, "credit_discount": 100, "credits_earned": 10, "credits_balance": 30,
  "total": 400, "payment_mode": "upi", "paid": true
}
```

`date` and `time` are already in shop time. A preview has no `id` and `paid: false`. Print `lines[].label` as the API sends it.

Layout (like a printed receipt, white paper on the dark screen): shop name, "Invoice" and number, date and time, "Billed to Ravi (9876543210)", each item (station, type · game · start–end · time played, then its lines with amounts), a line for the discount ("Discount −₹50.00", or "Adjustment +₹50.00" for an increase) and "Credits redeemed (100) −₹100.00", **TOTAL**, "Paid by UPI", then "Credits earned +10" and "Credit balance 30" when the bill has a customer.

Buttons:

- **WhatsApp**: `https://wa.me/91{customer_phone}?text={invoice as text}` (no phone → `https://wa.me/?text=...`, pick the contact in WhatsApp). The text: `*Level X Esport Arena*`, `Invoice INV-… · 02/01/2027 16:30`, `Billed to …`, each item with its lines, discount and credits lines, `*Total: ₹400.00*`, `Paid by UPI. Thank you!`, credits lines. **No emoji** (the link breaks them).
- **PDF**: render the receipt as HTML with `expo-print` (`printToFileAsync`), name it `INV-20270102-0003.pdf`, share with `expo-sharing` (staff pick WhatsApp there to send the file).
- **Print**: `Print.printAsync` with the same HTML (for a Wi-Fi or Bluetooth printer).

---

## 9. Customers

`GET /api/admin/customers?search=` →

```json
{
  "customers": [{ "id": 7, "name": "Ravi", "phone": "9876543210", "credit_limit": null,
                  "created_at": "...", "visits": 12, "credits": 120, "played_seconds": 52000, "spent": 2400,
                  "winback_offer": null }],
  "stats": { "total": 152, "new_this_month": 18 },
  "default_credit": 0,
  "credit_rules": { "per_visit": 10, "redeem_at": 100, "rupees": 1 }
}
```

- Top: search (name or phone), stats cards (Total customers, New this month), **+ Add**.
- List rows: avatar initial, name, phone, visits, credits (gold), spent. Sort menu: Name, Registered, Visits, Credits, Played, Spent, Credit limit (tap again to reverse).
- Credit limit shown is the customer's own, else `default_credit`; `0` or none = "No limit".
- Export: **Excel** (CSV with columns Customer, Phone, Registered, Visits, Credits, Played, Spent (₹), Credit limit (₹); phone written as `="9876543210"` so Excel keeps it as text; UTF-8 with BOM) and **PDF** (a table via expo-print). Share the file.

### Customer sheet (tap a row)

- Header: name, phone, **Call** (`tel:+91…`), **WhatsApp** (`https://wa.me/91…`).
- Stats: visits, time played, spent, credits, credit limit, registered date.
- **History**: `GET /api/admin/customers/{id}/sessions` → `sessions[]: { id, station, players, started_at, ended_at, played_seconds, amount, note }` (newest first, up to 200). `station: null` = "Deleted station".
- **Credits**: `GET /api/admin/customers/{id}/credits` → `adjustments[]: { id, credits, note, created_at }` (hand-made changes, newest first).
  **Add credits**: `POST /api/admin/customers/{id}/credits` `{ credits, note }` → `201 { customer }`. `credits`: whole number, not 0, −100000…100000; negative removes, never below the current balance. `note`: optional reason, max 200.
- **Edit**: `PUT /api/admin/customers/{id}` `{ name, phone, credit_limit }` → `{ customer }`.
- **Delete**: `DELETE /api/admin/customers/{id}` → 204. Confirm: "Their past sessions stay in the records."

Add: `POST /api/admin/customers` `{ name, phone, credit_limit }` → `201 { customer }`. `name` required (max 100); `phone` 10 digits and unique ("A customer with this mobile number already exists."); `credit_limit` optional ₹ amount (empty = shop default).

Default credit limit (More → Settings): `PUT /api/admin/customers/default-credit` `{ value }` (0 = no limit) → `{ default_credit }`.

---

## 10. Win Back (More → Win Back)

Customers who stopped coming, a WhatsApp offer for each, and whether they came back.

`GET /api/admin/winback?days=14` →

```json
{
  "days": 14,
  "settings": { "after_days": 14, "bonus": 30, "valid_days": 7,
                "message": "Hi {name}! We haven't seen you at {shop} for {days} days. Come back by {expiry} and get {bonus} bonus credits on your next visit. See you soon!" },
  "shop_name": "Level X Esport Arena",
  "customers": [{ "id": 7, "name": "Ravi Kumar", "phone": "9876543210", "visits": 12, "spent": 2400, "credits": 120,
                  "last_visit_at": "...", "days_away": 19, "offer": null }],
  "stats": { "sent": 12, "returned": 4, "bonus_given": 120, "revenue": 1850 },
  "recent": [{ "id": 3, "customer_id": 7, "customer_name": "Ravi Kumar", "customer_phone": "9876543210",
               "bonus_credits": 30, "days_away": 19, "sent_at": "...", "expires_at": "...",
               "returned_at": null, "invoice_number": null, "status": "sent" }]
}
```

`offer` (latest for that customer) has the same fields as a `recent` entry without the customer fields. `status`: `sent` (waiting), `returned` (came back and got the bonus), `expired`.

- Chips: 7+ / 14+ / 30+ / 60+ / 90+ days (plus the saved `after_days` if different). Omit `days` to use the setting.
- Line: "Offer: **+30 credits** if they pay a bill within 7 days".
- Stats (last 30 days): Messaged, Came back (with %), Bonus credits given, Bills from comebacks (₹).
- List: name, phone, last visit, days away, visits, spent, credits, offer status (Not messaged / Sent 2 Jan · until 9 Jan / Came back 5 Jan / expired), and a green **WhatsApp** button ("Send again" when the offer is still open).
- **WhatsApp button**:
  1. Build the message from `settings.message`: `{name}` = first word of the name, `{days}` = `days_away`, `{bonus}` = `settings.bonus`, `{expiry}` = today + `valid_days` as "9 Jan", `{shop}` = `shop_name`. Leave unknown `{…}` as typed.
  2. Open `https://wa.me/91{phone}?text={encodeURIComponent(message)}` immediately.
  3. Then `POST /api/admin/winback/{customer_id}/offers` `{ bonus_credits: settings.bonus, valid_days: settings.valid_days }` → `201 { offer }`. Update the row and refresh stats. On failure: "WhatsApp opened, but the offer wasn't saved. The bonus won't be added when they pay. Try again."
  A new offer replaces one still open. The bonus is added automatically when they pay a bill before it expires.
- **Recent offers** list below: sent date, customer, days away, bonus, result ("Came back · INV-…", "Waiting · until 9 Jan", "Expired").
- **Message & offer** settings sheet: Away for at least (1–365 days), Bonus credits (1–1000), Offer lasts (1–60 days), Message (max 700) with the placeholder list and a live preview using "Ravi Kumar" → `PUT /api/admin/winback/settings` `{ after_days, bonus, valid_days, message }` → `{ settings }`. Hint: "Avoid emoji: WhatsApp links can break them."

---

## 11. Reports

Tabs: **Revenue** · **Usage** · **Expenses**.

Revenue and Usage take whole shop days: `from` and `to` (`YYYY-MM-DD`) are required, `to` on or after `from`, at most 366 days. Date picker presets: Today, Yesterday, This week, This month, Last month, Custom.

### Revenue (daily and monthly)

`GET /api/admin/reports/revenue?from=2027-01-01&to=2027-01-31` →
`{ from, to, summary: { total, cash, online, invoices, bill_amount, discounts }, invoices: [...] }`.

Each invoice is the full invoice (Section 8) plus `stations[]`, `games[]`, `played_seconds`.

- Summary cards: Total, Cash, Online (UPI + card), Invoices, Bill amount, Discounts (discounts include redeemed credits).
- **Daily** view: invoice list (number, time, customer, stations, payment mode, total). Tap → invoice with WhatsApp / PDF / Print.
- **Monthly** view: one row per day (add up invoices by `date`), tap a day → that day's invoices.
- Invoice actions:
  - **Edit** customer or payment mode: `PUT /api/admin/invoices/{id}` `{ customer_name, customer_phone, payment_mode }` → `{ invoice }`. 422 when credits were redeemed and the phone changes ("Delete the invoice and bill it again").
  - **Delete**: `DELETE /api/admin/invoices/{id}` → 204; its sessions go back to Billing. Confirm first.
  - **Select several → Delete**: `POST /api/admin/invoices/bulk-delete` `{ ids: [...] }` → `{ deleted }`.
- Export: Excel (CSV) and PDF of the list shown.

### Usage (System Usage)

`GET /api/admin/reports/usage?from=&to=` →
`{ from, to, stations, summary: { played_seconds, sessions, avg_seconds, peak: { hour, seconds } | null }, rows: [{ id, station, game_type, started_at, ended_at, played_seconds, status }] }` (one row per session; `started_at`/`ended_at` already in shop time).

- Cards: Total time played, Sessions, Average session, Busiest hour ("6 PM – 7 PM").
- Time played per station (bar list, from `rows` added up by `station`), then the session list.
- Export: Excel and PDF.

### Expenses

`GET /api/admin/reports/expenses?month=2027-01` → `{ month, revenue, income, expenses, net, margin, entries, categories }`.

- Month picker. Cards: Gaming revenue, Other income, Expenses, Net (green or red), Margin %.
- Entry list: date, title, category, payment type, amount (income green, expense red). Filter: All / Income / Expense.
- Entry: `{ id, kind, title, category_id, category, amount, payment_type, cash_amount, online_amount, entry_date, notes }`.
- Add / edit: `POST /api/admin/ledger-entries` · `PUT /api/admin/ledger-entries/{id}` with
  `{ kind: "income"|"expense", title (max 120), category_id, amount (> 0), entry_date: "YYYY-MM-DD", payment_type: "cash"|"online"|"split", cash_amount, online_amount, notes (max 500) }`
  (`cash_amount` and `online_amount` only for `split`). Delete: `DELETE /api/admin/ledger-entries/{id}`.
- New category from the category picker: `POST /api/admin/ledger-categories` `{ kind, name (max 40, unique per kind) }`.

---

## 11b. Shop Setup (More → Shop Setup)

### Rate Card

`GET /api/admin/rate-card` → `{ types: [...] }` (only game types that have stations):

```json
{
  "id": 2, "slug": "ps5", "name": "PS5", "billing_interval_min": 60, "max_players": 4,
  "prices": [{ "day": 1, "players": 1, "price": 150 }],
  "accessories": [{ "id": 1, "name": "Extra controller", "billing": "fixed", "price": 50 }],
  "happy_hours": { "is_enabled": true, "starts_at": "12:00", "ends_at": "17:00", "days": [1,2,3,4,5],
                   "prices": [{ "day": 1, "players": 1, "price": 75 }] },
  "resources": [{ "id": 1, "name": "PS5 1" }],
  "live_stations": []
}
```

- A tab per type. Sections: **Billing** (interval minutes 1–1440, max players 1–10), **Prices** (grid: rows = players, columns = Mon…Sun; "Copy Monday to all days" helper), **Accessories** (name, billing `fixed` or `per_interval`, price; add/remove), **Happy hours** (on/off, from–to, days, their own price grid).
- Save the whole card: `PUT /api/admin/rate-card/{id}` with
  `{ billing_interval_min, max_players, prices: [{day, players, price}], accessories: [{name, billing, price}], happy_hours: { is_enabled, starts_at, ends_at, days, prices: [{day, players, price}] } }` → `{ type }`. Each list replaces the old one. `ends_at` must be after `starts_at`; happy-hour prices only for chosen days.
- **Clear prices**: `DELETE /api/admin/rate-card/{id}/prices` (confirm).
- When `live_stations` is not empty, the card is **view-only**: "PS5 1, PS5 2 have a session running. Finish them to change prices." (the API answers 422 otherwise).

### Manage Resources (stations)

`GET /api/admin/resources` → `{ types: [{ id, slug, name, short_label }], resources: [{ id, game_type_id, name, status, sort_order }] }`. `status`: `idle`, `busy`, `offline`.

- List in display order, grouped or filtered by type. **Add**: name (max 50, unique, case-insensitive) + type → `POST /api/admin/resources` `{ name, game_type_id }` → `201 { resources: [...] }`.
- **Rename**: `PUT /api/admin/resources/{id}` `{ name }` (the type can't change).
- **Reorder** by drag: `PUT /api/admin/resources/order` `{ ids: [...] }` (all ids in the new order).
- **Delete** one: `DELETE /api/admin/resources/{id}`; **delete several**: `POST /api/admin/resources/bulk-delete` `{ ids }`. A station with a running session can't be renamed or deleted (422 with the reason).

### Manage Snacks

`GET /api/admin/snacks` → `{ snacks: [{ id, name, sale_price, purchase_price }] }`.

- List with sale price and margin (when purchase price is set). Add: `POST /api/admin/snacks` `{ name (max 80, unique), sale_price, purchase_price? }` → `{ snack }`; edit `PUT /api/admin/snacks/{id}`; delete `DELETE /api/admin/snacks/{id}`.

### Live Session View (station QR codes)

`GET /api/admin/live-view` → `{ stations: [{ id, name, type: { id, name }, token, enabled, in_session }] }`.

- A card per station: QR code of `{EXPO_PUBLIC_SITE_URL}/live/{token}`, on/off switch, "In session" badge.
- Switch: `PUT /api/admin/live-view/{id}` `{ enabled }` → `{ station }`.
- **New code**: `POST /api/admin/live-view/{id}/regenerate` → `{ station }`. Confirm: "The old QR code stops working. Print the new one."
- **Share / Save QR**: save the QR as an image (capture the SVG to PNG) labelled with the station name, to print and stick on the station.

---

## 11c. Game List (More → Game List)

The games shown on the website's "Find your next game".

`GET /api/admin/games` → `{ game_types: [{ id, name, slug, short_label }], games: [{ id, game_type_id, name, genre, visible }] }`.

- Tabs per platform; search. Each game: name, genre, **Visible on website** switch.
- Add: `POST /api/admin/games` `{ game_type_id, name (max 100, unique per platform), genre? (max 60) }` → `{ game }`. Edit: `PUT /api/admin/games/{id}`. Show/hide: `PATCH /api/admin/games/{id}/visibility` `{ visible }`. Delete: `DELETE /api/admin/games/{id}`.
- These names are also the suggestions for "Game being played" on the Stations screen.

---

## 12. Phases and acceptance

**Phase 1: Run a shift** (Login, Stations, Billing, Invoice)
Done when staff can, from the phone only: start a station with 2 players, add an accessory, set a 60-minute stop timer, pause and resume, finish, bill it with a 10% discount and credits redeemed, mark it paid by UPI, send the invoice on WhatsApp and as a PDF, and the same invoice shows in the web admin's Daily Revenue with the same total.

**Phase 2: Customers, Win Back, Reports**
Done when: adding 50 credits to a customer on the phone shows the same balance in the web admin; a Win Back message opens in WhatsApp with the right name, days and date, and the offer shows as "Sent"; the revenue total for a month matches the web admin's Monthly Revenue.

**Phase 3: Shop Setup and Game List**
Done when: a price changed in the app's Rate Card is used by the next session started (in app and web); a new station added in the app appears on the Stations screen; a station's QR code scanned with a phone opens its live page.

## 13. Security

- The token only in expo-secure-store; deleted on logout and on 401.
- HTTPS only in production builds. Android: cleartext traffic allowed only in development builds (for the WAMP address).
- Don't log tokens, customer phone numbers or invoice data in release builds.
- Lock the app after 12 hours (token expiry); optionally ask for the phone's fingerprint/face unlock when the app is reopened (`expo-local-authentication`), as a setting.

## 14. Out of scope

Customer-facing features (bookings, customer login, rewards app), online payments, push notifications, offline billing, multiple staff accounts with different permissions (there is one admin login today), Snacks Report, Offers & Hours (not built in the web admin yet).
