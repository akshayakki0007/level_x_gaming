# Manage Resources — design

**Why:** the shop owner records each gaming station (machine) in the cafe, so later screens (Live Sessions, Bookings, public view) know which station is which and in what order to show them.

**Where:** Shop Setup → Manage Resources. (First built on the Rate Card page; moved here on request. Rate Card is "coming soon" again.)

**Screen (follows the owner's reference screenshot):**
- Collapsible card "Add New Resource (Manual Setup)": Resource Name*, Game Type* (PS4, PS5, Steering Wheel, PC/System Game), How many (1–10, default 1), info line "Missing a game type? Enable more in Rate Card" (links to Rate Card), Add Resource / Cancel.
- How many = 1 → one station with the typed name. How many > 1 → "<name> 1", "<name> 2"… using the lowest numbers not already taken.
- "All Resources (N)" with Select all → "Delete selected (n)". Hint: drag by ⠿ or use arrows; order is used on the Dashboard and public view.
- Each row: ˄ position ˅, ⠿ drag handle, checkbox, name, type badge, status (● Idle), ID, Edit (inline name + type), Delete (confirm).

**Approaches considered:** one row per machine (chosen) vs one count per type (can't tell which machine is busy).

**Tables:**
- `game_types` (id, name, slug unique, short_label, sort_order, timestamps; seeded with the 4 types).
- `resources` (id, game_type_id FK cascade, name varchar(50) unique, status enum idle/busy/offline default idle, sort_order, timestamps).
- Status is always idle until Live Session View exists.

**Owner's calls:** Rate Card back to coming soon; How many kept (default 1); names unique; status stored; order saved.
**Left to the builder:** styling follows the admin panel's existing dark theme; exact API shape; error copy.
