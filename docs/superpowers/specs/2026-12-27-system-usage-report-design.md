# System Usage report — design

**Approved:** 2026-12-27 (small change: short design)

## Intent
Reports → System Usage shows, day by day, which station was used, for which game type, when, for how long, and its status. It's the first page in the Reports group and replaces that group's "coming soon" page. It follows the user's reference screenshot.

## Goals
- Date / Month / Range picker. ‹ › step one day (Date) or one month (Month); **Today** jumps back to today.
- Four figures: Total playtime (hrs), Total sessions ("of N stations"), Avg duration (e.g. `25m 5s`), Peak hour (`18:00 – 19:00`, hours played in it).
- Session log columns: Station · Game Type · Start Time · End Time · Duration (`HH:MM:SS`) · Status (Running / Paused / Completed), plus a record count.
- **Refresh** reloads; **Export** downloads a CSV of the log.

## Non-goals
- The "Usage charts" section (user asked for the session log only).
- Revenue figures (separate reports).

## Decisions
- A session belongs to the period it **started** in, using the shop's time zone (`app.shop_timezone`). Running and paused sessions are included.
- Duration = played seconds (pauses excluded): stored `played_seconds` when done, otherwise `GameSession::playedSeconds()`.
- Peak hour = the clock hour (shop time) holding the most played time. Each session's played time is spread across hours from its start time onward, by wall clock (my call: pauses are not mapped to their exact hours).
- "of N stations" = number of stations (resources) set up.
- Range is capped at 366 days (my call: keeps the query bounded).
- Dark admin styling, matching the other admin pages, not the light screenshot.

## Approaches
1. **New admin endpoint + MVC page (chosen):** `GET /api/admin/reports/usage?from=YYYY-MM-DD&to=YYYY-MM-DD` returns rows and summary; React model/controller/view like the other admin pages. Matches how every other admin page works.
2. Reuse the Customers sessions endpoint: rejected, it is per customer and only done sessions.
3. Compute everything in the browser from a raw list: rejected, it duplicates the server's played-seconds logic.

## Left to the builder
File names, CSS class prefix, how the date inputs look.
