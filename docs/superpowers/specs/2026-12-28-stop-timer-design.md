# Stop timer for station sessions: design

**Date:** 2026-12-28 · **Size:** small change (one column, session API, Dashboard station card)

## Why

Customers often pay for a fixed time (30 / 60 / 90 min). Staff shouldn't have to watch every clock: the dashboard
should warn them shortly before a station's time ends, stop the clock exactly at the chosen time so the customer is
never billed past it, and let staff add more time when the customer wants it.

## What staff see

- Above each station card, on the right: a **Stop timer** switch. It can only be used while that station has a
  session (running or paused).
- Turning it on opens the **Stop timer** popup: buttons **30 min / 60 min / 90 min**, a **Custom minutes** box,
  **Set** and **Cancel**. Cancel leaves the switch off.
- While a limit is set, the switch is on and shows the time left next to it (e.g. `32:10 left`). Clicking that
  opens the popup in **Add time** mode (same buttons; the minutes are added to the limit).
- Turning the switch off removes the limit (no confirmation; the session carries on as normal).
- **1 minute before the end:** the card shows an amber banner "Session ending in 0:59" and the dashboard plays a short
  beep once, with an on-screen alert naming the station.
- **Time up:** the session pauses automatically. The card shows a red "Time up" banner with **Add time** and
  **Done**. A beep and a spoken line ("PS5 2, time is up") play once. Pressing **Resume** while the limit is reached
  opens Add time instead (resuming would stop again at once).
- **Add time** on a session stopped by its limit adds the minutes and resumes it in one step.

```
                         Stop timer [on]  32:10 left
 ┌────────────────────────────────────────────┐
 │ ● PS5 2 - PlayStation (PS5)                │
 │ ┌────────────────────────────────────────┐ │
 │ │              00:27:50                  │ │
 │ └────────────────────────────────────────┘ │
 │ ⚠ Session ending in 0:42                   │   ← amber at ≤ 1 min; red "Time up · Add time · Done" at 0
 │ [Start] [Pause] [Done] [Reset]             │
```

## Decisions (agreed)

- Limit is stored **on the server** with the session (survives refresh, same on every device).
- At the limit the session **pauses** (not Done); staff then Add time or press Done.
- Warning **1 minute** before the end; admin can **add more time**.
- Alerts and sound happen only while the admin dashboard is open in a browser; that's accepted.

## Approaches considered

- **A. Limit on the server with the session (picked).** Server pauses the session at exactly the limit whenever it
  reads it, even if no dashboard was open, so billing never runs past the chosen time.
- B. Browser-only limit: lost on refresh / other devices; a closed tab means the session keeps billing.
- C. Scheduled server job pausing sessions: same result as A but needs a cron/task kept running on the WAMP PC.

## How it works

- **Database:** `game_sessions.stop_after_min` (unsigned small int, nullable): limit in minutes of *played* time
  (pauses don't count). Null = no limit.
- **API:**
  - `PATCH /api/admin/sessions/{id}` also takes `stop_after_min` (null, or integer 1–1440). It must be more than the
    minutes already played, otherwise 422 "Choose more than N minutes". Only for running/paused sessions.
  - Every station/session read (`GET /api/admin/stations`, the session endpoints, `GET /api/live/{code}`) first
    applies the limit: a *running* session whose played time has reached `stop_after_min` is set to `paused` with
    `paused_at` = the exact moment the limit was reached (`started_at + paused_seconds + limit`), not "now". So the
    played time, and the bill, stop at exactly the limit even if the page was closed.
  - Resume of a session at its limit answers 422 (the dashboard opens Add time instead).
  - The station JSON includes `stop_after_min`.
- **Dashboard:** the 1-second tick already in `useStationsController` computes time left per station. It triggers
  the 1-minute warning once and, at 0, shows the time-up state immediately and reloads stations so the server records
  the pause. Sound: Web Audio beep + `speechSynthesis` for the spoken line. A "warned / announced" flag per session
  stops repeats (also after the 30 s refresh).
- **Add time:** `PATCH stop_after_min = current + added`, then `resume` if the session was stopped by its limit.

## Non-goals

- No limit chosen at Start (it's set after the session starts, from the switch).
- No change to the customer's Live Session View page (it just shows the session paused at the limit).
- No server-side notifications (SMS, push) when time is up.

## Left to the builder

- Exact wording and styling of banners and popup, matching `admin.css`.
- Tests: pure time-left / auto-pause helpers in `stationSession.test.js`; PHP feature tests for the limit
  validation, auto-pause at the exact moment, and resume refused at the limit.
