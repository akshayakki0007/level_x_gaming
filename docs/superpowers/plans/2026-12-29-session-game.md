# Game Being Played on a Session — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Staff type the game a customer is playing on a running station (with suggestions from Game List); it prints on the bill and invoice.

**Architecture:** New nullable `game_sessions.game_name`, set through the existing `PATCH /api/admin/sessions/{id}`. `GET /api/admin/stations` sends each type's game names; the browser filters them as staff type. `BillingController::invoiceItem` adds `game` to each item, which `InvoicePaper` prints.

**Tech Stack:** Laravel 13 (PHPUnit, SQLite in-memory for tests), React 19 + Vite, `node:test` for pure JS models.

**Spec:** `docs/superpowers/specs/2026-12-29-session-game-design.md`

## Global Constraints

- `game_name`: nullable string, max 100, trimmed; empty → `null`. Free text — never validated against Game List.
- Suggestions: from 2 typed letters, games of the station's own game type only, hidden games included, at most 6.
- Invoice item sub-line: `{type_name} · {game} · {time range} · {played} played`; no game → exactly today's line.
- Run PHP via `D:\wamp64\bin\php\php8.4.27.1\php.exe` from `api/`.

## Review Focus

1. Customer switches game mid-session → staff overwrite the box; last value wins and prints (Task 1 test: second PATCH replaces).
2. Clearing the box → saved as `null`, bill shows no game (Task 1 test: `''` → null).
3. Session that goes back from Billing ("Continue") → keeps its game (Task 2 test).
4. Old invoices without `game` in their stored items → print unchanged, no "undefined" (Task 3: `InvoicePaper` guards on `it.game`).
5. Game type with no games (PC) → box still accepts any text, no suggestion list (Task 3 test: `matchGames([], 'cs')` → `[]`).

---

### Task 1: Store `game_name` on the session and send game suggestions

**Files:**
- Create: `api/database/migrations/2026_12_29_100000_add_game_name_to_game_sessions.php`
- Modify: `api/app/Models/GameSession.php` (`$fillable`)
- Modify: `api/app/Models/GameType.php` (add `games(): HasMany`)
- Modify: `api/app/Http/Controllers/Admin/StationController.php` (`update`, `present`, `presentSession`, `typeRelations`)
- Test: `api/tests/Feature/StationApiTest.php`

**Interfaces:**
- Produces: `session.game_name: string|null` in every station payload; `type.games: string[]` (names, sorted by name) in every station payload; `PATCH /api/admin/sessions/{id}` accepts `game_name`.

- [ ] **Step 1: Write the failing tests** in `StationApiTest`:

```php
public function test_game_name_is_saved_trimmed_replaced_and_cleared(): void
{
    $this->signIn();
    $id = $this->start($this->station())->json('station.session.id');
    $this->patchJson("/api/admin/sessions/$id", ['game_name' => '  GTA V '])->assertOk()->assertJsonPath('station.session.game_name', 'GTA V');
    $this->patchJson("/api/admin/sessions/$id", ['game_name' => 'Tekken 8'])->assertJsonPath('station.session.game_name', 'Tekken 8');
    $this->patchJson("/api/admin/sessions/$id", ['game_name' => ''])->assertJsonPath('station.session.game_name', null);
    $this->patchJson("/api/admin/sessions/$id", ['game_name' => str_repeat('x', 101)])->assertStatus(422)->assertJsonValidationErrors('game_name');
}

public function test_stations_list_their_types_games_including_hidden_ones(): void
{
    $this->signIn();
    $this->station();
    $ps5 = $this->type('ps5');
    $ps5->games()->update(['is_visible' => false]); // hidden on the website, still suggested
    $games = $this->getJson('/api/admin/stations')->json('stations.0.type.games');
    $this->assertContains('GTA V', $games);
    $this->assertNotContains('Gran Turismo 7', $games); // a steering-wheel game
    $this->assertSame($games, collect($games)->sort()->values()->all());
}
```

- [ ] **Step 2: Run, expect FAIL**

Run: `D:\wamp64\bin\php\php8.4.27.1\php.exe artisan test --filter="game_name|types_games"` (from `api/`)
Expected: FAIL (unknown column / missing `games` key).

- [ ] **Step 3: Implement**
  - Migration: `string('game_name', 100)->nullable()->after('note')` on `game_sessions`; `down` drops it.
  - `GameSession::$fillable` += `'game_name'`. `GameType::games()` → `hasMany(Game::class)`.
  - `update`: rule `'game_name' => ['sometimes', 'nullable', 'string', 'max:100']`; add `'game_name'` to the existing trim loop with `customer_name`, `customer_phone`, `note`.
  - `typeRelations()` += `'games' => fn ($q) => $q->orderBy('name')`; `present()` type += `'games' => $t->games->pluck('name')->values()`; `presentSession()` += `'game_name' => $s->game_name`.

- [ ] **Step 4: Run the whole `StationApiTest`, expect PASS**

Run: `D:\wamp64\bin\php\php8.4.27.1\php.exe artisan test tests/Feature/StationApiTest.php`

- [ ] **Step 5: Commit** — `git add` the files above; message `Session game: store the game being played and send each type's games`.

---

### Task 2: Game on the invoice item

**Files:**
- Modify: `api/app/Http/Controllers/Admin/BillingController.php` (`invoiceItem`, `presentPending`; the Continue path near line 51 must not clear `game_name`)
- Test: `api/tests/Feature/BillingApiTest.php`

**Interfaces:**
- Consumes: `game_name` from Task 1.
- Produces: each invoice item (preview, created, stored `items` JSON) has `game: string|null`; pending billing rows have `game_name`.

- [ ] **Step 1: Write the failing tests** in `BillingApiTest` (uses the existing `played()` helper; its `$customer` array is passed straight to PATCH):

```php
public function test_the_game_played_is_on_the_invoice_item(): void
{
    $a = $this->played(60, [], ['game_name' => 'GTA V']);
    $b = $this->played(60);
    $body = ['session_ids' => [$a, $b], 'adjustment' => ['type' => 'flat', 'value' => 0]];
    $items = $this->postJson('/api/admin/invoices/preview', $body)->assertOk()->json('invoice.items');
    $this->assertSame(['GTA V', null], [$items[0]['game'], $items[1]['game']]);
    $this->postJson('/api/admin/invoices', [...$body, 'payment_mode' => 'cash'])->assertCreated()->assertJsonPath('invoice.items.0.game', 'GTA V');
}

public function test_continue_keeps_the_game(): void
{
    $a = $this->played(30, [], ['game_name' => 'Tekken 8']);
    $this->postJson("/api/admin/billing/$a/continue")->assertOk();
    $this->assertSame('Tekken 8', GameSession::find($a)->game_name);
}
```

(Import `App\Models\GameSession` if the test file lacks it.)

- [ ] **Step 2: Run, expect FAIL** — `artisan test --filter="game_played|keeps_the_game"`; expected: missing `game` key.
- [ ] **Step 3: Implement** — `presentPending()` += `'game_name' => $s->game_name`; `invoiceItem()` += `'game' => $p['game_name']` (after `type_name`). Leave Continue's field reset list untouched unless the test shows it clears the game.
- [ ] **Step 4: Run `BillingApiTest` and `RevenueReportApiTest`, expect PASS.**
- [ ] **Step 5: Commit** — message `Session game: print the game on the invoice`.

---

### Task 3: Dashboard game box and printed line

**Files:**
- Modify: `src/models/admin/stationSession.js` (add `matchGames`)
- Test: `src/models/admin/stationSession.test.js`
- Create: `src/controllers/admin/useGameBox.js`
- Modify: `src/controllers/admin/useStationsController.js` (add `saveGame`)
- Modify: `src/views/admin/StationsView.jsx` (new `GameBox`, rendered just above `CustomerBox` on a running card)
- Modify: `src/views/admin/InvoicePaper.jsx` (sub-line)
- Modify: `README.md` (add `game_name` to the `PATCH /api/admin/sessions/{id}` list)

**Interfaces:**
- Consumes: `st.type.games: string[]`, `st.session.game_name` (Task 1); `it.game` (Task 2).
- Produces: `matchGames(names: string[], query: string, limit = 6): string[]` — case-insensitive `includes`, names starting with the query first, `[]` under 2 trimmed characters or on exact single match; `useGameBox(session, games, save) → { value, setValue, suggestions, pick(name), blur(), closeSuggestions() }`; `c.saveGame(st, game_name)`.

- [ ] **Step 1: Write the failing test** in `stationSession.test.js`:

```js
test('matchGames: 2+ letters, case-insensitive, prefix matches first, at most 6', () => {
  const names = ['Tekken 8', 'GTA V', 'Street Fighter 6', 'Ghost of Tsushima', 'NBA 2K25']
  assert.deepEqual(matchGames(names, 'g'), [])
  assert.deepEqual(matchGames(names, 'gh'), ['Ghost of Tsushima', 'Street Fighter 6'])
  assert.deepEqual(matchGames([], 'cs'), [])
  assert.equal(matchGames(Array.from({ length: 9 }, (_, i) => `Game ${i}`), 'game').length, 6)
  assert.deepEqual(matchGames(names, 'gta v'), []) // already exactly typed: nothing to suggest
})
```

- [ ] **Step 2: Run, expect FAIL** — `node --test src/models/admin/stationSession.test.js` (from repo root): `matchGames` is not exported.
- [ ] **Step 3: Implement `matchGames`; run the test, expect PASS.**
- [ ] **Step 4: Implement the UI**
  - `useGameBox`: mirrors `useCustomerBox`'s name field (local value, suggestions on change, save on blur only if changed from `session.game_name ?? ''`, sends `value.trim() || null`), but filters `games` with `matchGames` locally — no API call.
  - `saveGame(st, game_name)` in the stations controller: `edit(st, { game_name }, { game_name })`, same as `saveCustomer`.
  - `GameBox`: one `<input>` (placeholder `Game being played (optional)`, `maxLength={100}`, `autoComplete="off"`, `aria-label={\`Game on ${st.name}\`}`) with the `st-suggest` list markup copied from `CustomerBox` (`onMouseDown` preventDefault, `aria-label="Matching games"`). Key the component on `st.session.id` so a new session starts empty.
  - `InvoicePaper`: `{[it.type_name, it.game, timeRange(...).replace(' - ', ' – '), `${formatClock(it.played_seconds)} played`].filter(Boolean).join(' · ')}`.
- [ ] **Step 5: Verify** — `npm run lint` clean; `node --test src/models/admin/*.test.js` passes; with WAMP running and `php artisan migrate` done, on http://localhost:5173/admin start a PS5 station, type `gt` → `GTA V` suggested, pick it, Done, open the bill → line shows `PS5 · GTA V · …`; a station with no game shows the old line.
- [ ] **Step 6: Commit** — message `Session game: dashboard game box with suggestions; game on the printed bill`.
