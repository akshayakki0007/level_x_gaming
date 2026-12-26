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
