# System Usage Report Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reports → System Usage: a day/month/range session log with four summary figures and CSV export.

**Architecture:** One Laravel admin endpoint returns rows + summary for a date span in shop time. A pure JS model handles dates, formatting and CSV; a React controller hook holds state; a view draws the page in the admin's dark style.

**Tech Stack:** Laravel 11 + Sanctum, PHPUnit; React 19 + Vite, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-27-system-usage-report-design.md`

## Global Constraints
- Day boundaries, start/end times and peak hour use `config('app.shop_timezone')`.
- Range cap: 366 days.
- No new npm or composer dependencies.
- No commits unless the user asks (the working tree holds their uncommitted work).

## Review Focus
- A session that runs past midnight belongs to the day it started; peak hour spreads it into later hours.
- A day with no sessions: figures show `0 hrs`, `0`, `—`, `—`; the log shows an empty message.
- Range with `from` after `to`: the server refuses with a 422; the UI swaps them before asking.
- Running/paused sessions: End Time shows `—`, Duration counts up to now.
- A station deleted after the session: the row is gone (cascade), so no orphan rows to guard.

---

### Task 1: API `GET /api/admin/reports/usage`

**Files:**
- Create: `api/app/Http/Controllers/Admin/UsageReportController.php`
- Modify: `api/routes/api.php` (inside the `auth:sanctum` admin group)
- Test: `api/tests/Feature/UsageReportApiTest.php`

**Interfaces:**
- Produces: `GET /api/admin/reports/usage?from=YYYY-MM-DD&to=YYYY-MM-DD` →
  `{ from, to, stations: int, summary: { played_seconds, sessions, avg_seconds, peak: { hour: 0-23, seconds } | null }, rows: [{ id, station, game_type, started_at, ended_at|null, played_seconds, status }] }`; `started_at`/`ended_at` are ISO-8601 in shop time; rows sorted by `started_at`.

- [ ] Tests: needs login (401); only sessions started that shop day; played seconds exclude pauses; running session counted; summary values; peak hour picks the hour with most play and spreads across hours; `from > to` → 422; range > 366 days → 422.
- [ ] Run `php artisan test --filter=UsageReportApiTest` → FAIL.
- [ ] Implement controller + route.
- [ ] Run again → PASS.

### Task 2: JS model `src/models/admin/usageReport.js`

**Files:**
- Create: `src/models/admin/usageReport.js`, `src/models/admin/usageReport.test.js`

**Interfaces:**
- Produces: `fetchUsage(from, to)`; `todayIso()`; `periodFor(mode, anchor, rangeTo)` → `{from, to}`; `shiftAnchor(mode, anchor, step)`; `fmtHours(sec)` → `"1.25 hrs"`; `fmtAvg(sec)` → `"25m 5s"`; `fmtClock(sec)` → `"00:25:12"`; `fmtTime(iso)` → `"11:08 pm"`; `fmtPeak(peak)` → `"18:00 – 19:00"`; `statusLabel(s)`; `usageCsv(rows)` → CSV string with BOM.

- [ ] Tests for each formatter, period/shift for date + month + range (including month-end and leap year), CSV header and escaping.
- [ ] `node --test src/models/admin/usageReport.test.js` → FAIL, implement, → PASS.

### Task 3: Controller hook + view + wiring

**Files:**
- Create: `src/controllers/admin/useUsageReportController.js`, `src/views/admin/UsageReportView.jsx`
- Modify: `src/views/admin/DashboardView.jsx` (route `system-usage`), `src/models/admin/sections.js` (`soon: false` → drop `soon`), `src/styles/admin.css` (`.ur-` styles)

- [ ] Build; `npx vite build` passes; all `node --test src/models/admin/*.test.js` pass.
