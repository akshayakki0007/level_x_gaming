# Rate Card (fixed pricing) — design

**Why:** the owner sets the price of each game type in the admin panel instead of in code.

**What (follows the owner's screenshot, fixed pricing only):** Shop Setup → Rate Card shows one card per game type that has at least one station in Manage Resources (fetched from the API). Each card:
- "Fixed Pricing" label (no Custom pricing, no mode switch — owner's decision).
- "Pricing help with AI assistance" box with "Tell me your prices" — disabled, "coming soon" (builder's call; owner didn't choose).
- Game Type Name (renames the type everywhere), Billing Interval (min, 1–1440).
- Stations line: the type's stations from Manage Resources.
- Collapsible "FIXED PRICING · PRICES & SETTINGS — The same rate for every N min played. Most shops use this.": Max players (1–10) and one price (₹) per player count; Save per card.
- 🗑 clears the card's prices (confirm). Stations are not touched.

**Approaches:** one rates table keyed by (type, players) — chosen; storing prices as JSON on game_types — rejected, harder to query later for bookings.

**Tables:**
- `game_types` + `billing_interval_min` (default 60), `max_players` (default 1).
- `game_type_rates` (id, game_type_id FK cascade, players, price decimal(10,2), timestamps; unique (game_type_id, players)).
- Seeded from the website's prices: PS5 60 min 1–4 players ₹150/250/400/500; PS4 ₹100/200/350/450; Steering Wheel 60 min 1 player ₹120; PC 1 player, no prices.

**Builder's calls:** blank price boxes aren't saved; lowering Max players drops higher prices on save; changing the interval keeps the prices (they are "per interval"). Manage Resources' info line changes to "Add a station here and its game type appears in Rate Card for pricing."

## Update — tabs (owner's request, approved)

- Removed: AI assistance box, "Fixed Pricing" tab label. Game Type Name is read-only.
- "Prices & Settings" now has three tabs (from the owner's screenshots; Grace Period and Bonus Time left out):
  1. **Day Pricing** — Mon–Sun × player columns; + Add Player / × on last column (replaces Max players box); Copy Mon → All; weekend rows highlighted.
  2. **Accessories** — name, billing (Fixed Price = once per session, Per Interval = every billing interval), price; add/remove rows.
  3. **Happy Hours** — ON/OFF, from–to time, day buttons; price grid for the selected days. Settings are kept while OFF.
- One Save per card stores all tabs. 🗑 clears day and happy-hour prices only.
- Tables: `game_type_rates` + `day` (unique type/day/players; existing prices copied to all 7 days); `game_type_accessories`; `game_type_happy_hours` (one per type, `days` JSON); `game_type_happy_hour_rates`.
