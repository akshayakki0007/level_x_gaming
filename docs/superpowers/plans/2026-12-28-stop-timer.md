# Stop Timer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Staff can set a play-time limit on a running station session; the dashboard warns 1 minute before, the session pauses exactly at the limit (enforced by the server), and staff can add more time.

**Architecture:** A nullable `game_sessions.stop_after_min` column holds the limit in minutes of played time. `GameSession::applyStopLimit()` pauses a running session whose limit is reached, back-dating `paused_at` to the exact moment; every read of an active session calls it first. The React dashboard computes time left from the existing 1-second tick, raises alerts once per session, and drives the switch, popup and banners.

**Tech Stack:** Laravel 13 (PHP 8.4, PHPUnit, SQLite in tests), React 19 + Vite, `node --test` for pure JS models.

**Spec:** `docs/superpowers/specs/2026-12-28-stop-timer-design.md`

## Global Constraints

- Limit is minutes of *played* time (pauses excluded); `null` = no limit; valid values 1–1440.
- Setting a limit must be more than the minutes already played, else 422 with message `Choose more than N minutes.` (N = whole minutes played, rounded down).
- At the limit the session is `paused` (never `done`), with `paused_at = started_at + paused_seconds + stop_after_min×60 s`.
- Warning at **60 seconds** left; time-up at 0. Each alert fires once per session per limit value.
- Spoken line: `"{station name}, time is up"`. Warning text: `"{station name}: session ending in 1 minute"`.
- Popup preset buttons exactly: `30 min`, `60 min`, `90 min`; title `Stop timer` (set) / `Add time` (add).
- Follow the existing MVC split: pure logic in `src/models/admin/*.js` (tested), state in `src/controllers/admin/*`, drawing in `src/views/admin/*`.

## Review Focus

- Session already past its limit when the dashboard first loads (page was closed): card must show "Time up" immediately, and played time/cost must stop at the limit, not at "now". → Task 1 test `test_reading_stations_pauses_at_the_exact_limit_moment`, Task 2 test `stop state is up once played reaches the limit`.
- Done pressed on a session that passed its limit while nobody looked: bill must use the limit, not the extra minutes. → Task 1 test `test_finish_after_the_limit_bills_only_up_to_the_limit`.
- Limit set while the session is paused, then resumed: the countdown continues from played time, not wall time. → Task 2 test `time left ignores paused time`.
- 30-second refresh / second device: alerts must not repeat for the same session and limit. → Task 3 keyed by `${session.id}:${stop_after_min}`; checked in the Task 4 manual run.
- Billing "Continue" on a finished session that had a reached limit: it must not re-pause instantly. → Task 1 test `test_continue_from_billing_clears_the_limit`.

---

### Task 1: API — store, validate and enforce the limit

**Files:**
- Create: `api/database/migrations/2026_12_28_600000_add_stop_after_min_to_game_sessions.php`
- Modify: `api/app/Models/GameSession.php` (fillable, casts, new method)
- Modify: `api/app/Http/Controllers/Admin/StationController.php` (index, update, resume, finish/pause via `mustBeActive`, presentSession)
- Modify: `api/app/Http/Controllers/LiveController.php` (apply limit before presenting)
- Modify: `api/app/Http/Controllers/Admin/BillingController.php` (`continue` clears `stop_after_min`)
- Test: `api/tests/Feature/StationApiTest.php`

**Interfaces:**
- Produces: station JSON `session.stop_after_min: int|null`; `PATCH /api/admin/sessions/{id}` accepts `stop_after_min` (null | int 1–1440); `POST .../resume` → 422 `{errors: {session: ['Time is up. Add time or turn off the stop timer first.']}}` when at the limit.
- Produces (PHP): `GameSession::applyStopLimit(): bool` — true when it just paused the session.

- [ ] **Step 1: Write the failing tests** (in `StationApiTest`, using the existing `signIn`, `station`, `start`, `later` helpers; session id from `start(...)->json('station.session.id')`)

```php
public function test_stop_limit_is_saved_and_returned(): void
// PATCH stop_after_min=60 → 200, station.session.stop_after_min === 60; PATCH null → null.

public function test_stop_limit_must_be_more_than_played_minutes(): void
// later(45); PATCH 30 → 422, errors.stop_after_min[0] === 'Choose more than 45 minutes.'; PATCH 1441 → 422; PATCH 46 → 200.

public function test_reading_stations_pauses_at_the_exact_limit_moment(): void
// start at 18:00, PATCH 30, later(50); GET /stations → session.status 'paused',
// session.paused_at === '2026-12-28T12:59:59.000Z' style iso of 18:30 IST (12:30Z), paused_seconds 0.

public function test_resume_is_refused_at_the_limit(): void
// as above then POST resume → 422 errors.session[0] === 'Time is up. Add time or turn off the stop timer first.'
// PATCH 60 then resume → 200, status 'running'.

public function test_finish_after_the_limit_bills_only_up_to_the_limit(): void
// ps5 rate 1P, interval 60; PATCH 60, later(150); POST finish → played_seconds 3600, intervals 1.

public function test_live_view_shows_the_session_paused_at_the_limit(): void
// enable live view on the station; PATCH 30, later(40); GET /api/live/{token} → session.status 'paused'.

public function test_continue_from_billing_clears_the_limit(): void
// PATCH 30, later(40), finish, POST /api/admin/billing/{id}/continue; GET /stations → status 'running', stop_after_min null.
```

Use the rate-card setup the existing finish/billing tests in this file already use for prices.

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd api && D:/wamp64/bin/php/php8.4.27.1/php.exe artisan test --filter=StationApiTest`
Expected: the 7 new tests FAIL (unknown column / missing key); existing tests PASS.

- [ ] **Step 3: Migration** — `$table->unsignedSmallInteger('stop_after_min')->nullable()->after('paused_seconds');` with a `down()` that drops it.

- [ ] **Step 4: `GameSession::applyStopLimit(): bool`** — add `stop_after_min` to fillable and casts (`integer`). If `status === 'running'`, limit not null and `playedSeconds() >= limit*60`: set `paused_at = started_at->copy()->addSeconds(paused_seconds + limit*60)`, `status = 'paused'`, save, return true; else false.

- [ ] **Step 5: StationController**
  - `index()`: call `applyStopLimit()` on each loaded active session before presenting.
  - `mustBeActive()`: call `$session->applyStopLimit()` before the check (covers update/pause/resume/finish/destroy).
  - `station()`: apply on the session it loads.
  - `update()`: rule `'stop_after_min' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:1440']`; when an integer is given and `<= intdiv(playedSeconds(), 60)`, throw `ValidationException::withMessages(['stop_after_min' => "Choose more than {$played} minutes."])`; assign.
  - `resume()`: if paused, limit not null and `playedSeconds() >= limit*60` → `ValidationException` `session` message from Interfaces.
  - `presentSession()`: add `'stop_after_min' => $s->stop_after_min`.

- [ ] **Step 6: LiveController** — call `$s?->applyStopLimit()` after loading the session. **BillingController::continue** — add `'stop_after_min' => null` to the update.

- [ ] **Step 7: Run migration and tests**

Run: `cd api && D:/wamp64/bin/php/php8.4.27.1/php.exe artisan migrate && D:/wamp64/bin/php/php8.4.27.1/php.exe artisan test`
Expected: migration runs; all tests PASS.

- [ ] **Step 8: Commit** — `git add api/ && git commit -m "Stop timer API: per-session play limit, paused exactly at the limit"`

---

### Task 2: Pure helpers — time left and stop state

**Files:**
- Modify: `src/models/admin/stationSession.js`
- Test: `src/models/admin/stationSession.test.js`

**Interfaces:**
- Produces: `remainingSeconds(s, now): number | null` — `null` when no session or no `stop_after_min`; else `max(0, limit*60 − playedSeconds(s, now))`.
- Produces: `stopState(s, now): 'none' | 'counting' | 'warning' | 'up'` — `none` without a limit; `up` at 0; `warning` at 1–60 s; else `counting`.
- Produces: `WARN_SECONDS = 60`, `STOP_PRESETS = [30, 60, 90]`.
- Produces: `formatLeft(sec): string` — `'32:10'` under an hour, `'1:05:00'` from an hour.

- [ ] **Step 1: Write the failing tests**

```js
test('time left counts played time down from the limit', () => {
  assert.equal(remainingSeconds(session(), min(10)), null)
  assert.equal(remainingSeconds(session({ stop_after_min: 30 }), min(10)), 1200)
  assert.equal(remainingSeconds(session({ stop_after_min: 30 }), min(45)), 0)
  assert.equal(remainingSeconds(null, min(1)), null)
})
test('time left ignores paused time', () => {
  assert.equal(remainingSeconds(session({ stop_after_min: 30, paused_seconds: 600 }), min(25)), 900)
})
test('stop state is up once played reaches the limit', () => {
  const s = session({ stop_after_min: 30 })
  assert.equal(stopState(session(), min(5)), 'none')
  assert.equal(stopState(s, min(10)), 'counting')
  assert.equal(stopState(s, min(29)), 'warning')
  assert.equal(stopState(s, T0 + 29 * 60000 - 1000), 'counting') // 61 s left
  assert.equal(stopState(s, min(30)), 'up')
})
test('time left reads as m:ss or h:mm:ss', () => {
  assert.equal(formatLeft(1930), '32:10')
  assert.equal(formatLeft(59), '0:59')
  assert.equal(formatLeft(3900), '1:05:00')
})
```

- [ ] **Step 2: Run to verify failure** — `node --test src/models/admin/stationSession.test.js` → FAIL (not exported).
- [ ] **Step 3: Implement** the four exports above in `stationSession.js`.
- [ ] **Step 4: Run to verify pass** — same command → all PASS.
- [ ] **Step 5: Commit** — `git add src/models/admin/stationSession.* && git commit -m "Stop timer: time-left helpers"`

---

### Task 3: Controller and announcer — actions and one-time alerts

**Files:**
- Create: `src/models/admin/announce.js` (browser sound; no unit test)
- Modify: `src/models/admin/stationsModel.js` (no new endpoint — reuse `updateSession`)
- Modify: `src/controllers/admin/useStationsController.js`

**Interfaces:**
- Consumes: `remainingSeconds`, `stopState` (Task 2); `updateSession`, `resumeSession`; `notify` from `dialogs.js`.
- Produces from `announce.js`: `beep(times = 1): void` (Web Audio, 880 Hz, 180 ms each, silent if AudioContext unavailable), `speak(text): void` (`speechSynthesis`, `lang 'en-IN'`, no-op if unsupported).
- Produces on the controller return object:
  - `stopStateOf(st): 'none'|'counting'|'warning'|'up'`, `leftOf(st): number|null`
  - `stopDialog: null | { st, mode: 'set' | 'add' }`, `openStop(st)`, `openAddTime(st)`, `closeStop()`
  - `setStopLimit(st, minutes): Promise<boolean>` — PATCH `stop_after_min = minutes`
  - `addTime(st, minutes): Promise<boolean>` — PATCH `stop_after_min = current + minutes`; if the session was `up`, then `resume`
  - `clearStopLimit(st)` — PATCH `stop_after_min = null`
  - `resume(st)` — when `stopStateOf(st) === 'up'`, opens Add time instead of calling the API

- [ ] **Step 1: `announce.js`** — the two functions above; reuse one lazily created `AudioContext`.
- [ ] **Step 2: Controller actions** — use `act()` for the PATCH/resume calls so busy/error handling matches the other buttons; the popup stays open and shows the API error when a call fails (return `false`).
- [ ] **Step 3: One-time alerts** — fired keys kept in `sessionStorage` (key `levelx-stop-alerts`, JSON array, so a refresh does not repeat them): keys `` `${s.id}:${s.stop_after_min}:warn` `` / `` `:up` ``. In an effect on `[now, stations]`: for each station with a session, on `warning` not yet fired → `beep()`, `notify({ title: 'Session ending soon', message: '{name}: session ending in 1 minute', tone: 'warning' })`; on `up` not yet fired → `beep(2)`, `speak('{name}, time is up')`, `notify({ title: 'Time is up', message: '{name} has been paused.', tone: 'warning' })`, and call `load()` once so the server records the pause. A session first seen already `up` at page load announces once if its key was never fired in this browser tab.
- [ ] **Step 4: Check** — `npm run lint` → no errors; `node --test src/models/admin/*.test.js` → PASS.
- [ ] **Step 5: Commit** — `git add src/ && git commit -m "Stop timer: dashboard actions and alerts"`

---

### Task 4: View — switch, popup, banners

**Files:**
- Create: `src/views/admin/StopTimer.jsx` (`StopTimerSwitch`, `StopTimerDialog`)
- Modify: `src/views/admin/StationsView.jsx` (switch above the card, banners, dialog host)
- Modify: `src/styles/admin.css` (new `.stp-*` rules next to the `.st-*` block)

**Interfaces:**
- Consumes: controller members from Task 3; `STOP_PRESETS`, `formatLeft` (Task 2); `Modal` from `Modal.jsx`.
- `StopTimerSwitch({ st, c })`: label `Stop timer` + switch (reuse `.rc2-switch` markup); disabled without a session; checked when `stop_after_min` is set; turning on → `c.openStop(st)`; turning off → `c.clearStopLimit(st)`; when on, a button `{formatLeft(left)} left` → `c.openAddTime(st)`.
- `StopTimerDialog({ c })`: renders when `c.stopDialog` is set. Mode `set`: title `Stop timer`, text `Select or enter minutes. Timer will stop and announce when reached.`; mode `add`: title `Add time`, text `Minutes to add to {name}.` Preset buttons `30 min`/`60 min`/`90 min` select a value; `Custom minutes` number input (1–1440, placeholder `e.g. 45`); **Set** (set) / **Add** (add) disabled until a value is chosen; **Cancel** closes. Shows the controller error for that station.
- Banners inside the card, above the controls: `warning` → amber `Session ending in {formatLeft(left)}`; `up` → red `Time up` with **Add time** (`c.openAddTime`) and **Done** (`c.finish`).

- [ ] **Step 1: Build `StopTimer.jsx`** with the two components above.
- [ ] **Step 2: Wire into `StationsView.jsx`** — `StopTimerSwitch` at the top of `.st-cell` (right-aligned row above the card); banners; one `<StopTimerDialog c={c} />` in `StationsView`.
- [ ] **Step 3: CSS** — switch row, popup preset grid (3 columns), amber/red banners; keep the card readable at 320 px (wrap the switch row).
- [ ] **Step 4: Check** — `npm run lint` and `npm run build` → no errors.
- [ ] **Step 5: Manual run in the dev server** (`http://localhost:5173/admin`): start a session, set custom `1` minute → banner "Session ending in 0:59" + beep straight away; at 0 → paused, red banner, spoken line, alert once; refresh page → still paused, no second announcement; Add time 30 → running again with `30:00 left`-ish; switch off → limit gone; Resume while time-up opens Add time.
- [ ] **Step 6: Commit** — `git add src/ && git commit -m "Stop timer: switch, popup and banners on the Dashboard"`
