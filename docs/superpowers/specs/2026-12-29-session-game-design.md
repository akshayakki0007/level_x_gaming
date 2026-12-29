# Game being played on a session — design

**Why:** staff want the bill and invoice to show which game the customer played on each station. Reports, Live Session View
and other screens are out of scope.

## Approaches

- **A. Free text with suggestions from Game List (chosen).** Like the customer name box: typing suggests games for the
  station's platform; any text is allowed (PC has no games listed yet). Stored as typed.
- B. Pick only from Game List (foreign key). Consistent spelling, but blocks unlisted games; consistency only matters for
  reports, which aren't wanted.

## Design

- **DB:** new migration adds nullable `game_sessions.game_name` (string, 100).
- **API:** `PATCH /api/admin/sessions/{id}` accepts `game_name` (nullable string, max 100, trimmed; empty → null).
  `GET /api/admin/stations` returns `session.game_name` and, per station type, `games` (names from Game List for that
  game type, hidden ones included — staff only).
- **Dashboard:** a running station card gets a "Game being played (optional)" input next to Customer details. From 2
  letters it shows matching names from the station type's games (filtered in the browser — the list is small). Saves on
  blur or when a suggestion is picked.
- **Bill / invoice:** each invoice item carries `game`; the item line reads `PS5 · GTA V · 2:00 pm – 3:00 pm · 1:00:00 played`.
  Stored in the invoice's `items` JSON, so Daily Revenue reprints show it. No game → line unchanged.
- **Tests:** API tests for saving/clearing `game_name` and for `game` in invoice preview/created invoice.

Left to the builder: exact styling (reuse the customer box's `st-suggest` list).
