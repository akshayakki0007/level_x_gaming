# Rate Card: Add Resources — design

**Why:** the shop owner needs to record how many machines of each type the cafe has (e.g. 3 × PS5), so later screens (Live Sessions, Bookings) know which station is busy.

**What:** on the Rate Card page, a "+ Add Resource" button opens an inline form: Type (PS4, PS5, Steering Wheel, PC/System Game) and How many (1–10). Add creates that many stations, listed below grouped by type ("PS5 (3): PS5-1 × PS5-2 × PS5-3 ×"). × deletes one station.

**Approaches considered:**
- One row per machine (chosen) — each station is addressable later by sessions/bookings.
- One count per type ("PS5 = 3") — simpler, but can't say which PS5 is busy.

**Decided (approved by the owner):**
- Tables: `game_types` (id, name, slug unique, short_label, sort_order, timestamps; seeded with the 4 types) and `resources` (id, game_type_id FK cascade, number, name, is_active default true, timestamps; unique (game_type_id, number)).
- Adding more continues numbering from the highest existing number for that type (PS5-4…). Gaps from deletions are not refilled.
- PC/System Game included as a 4th type.
- No pricing in this step.

**Left to the builder:** styling (match the admin panel), exact API shape, error copy.
