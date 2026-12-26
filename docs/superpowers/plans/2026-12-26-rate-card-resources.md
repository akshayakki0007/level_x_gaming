# Rate Card Resources Implementation Plan

**Goal:** Add Resource form + list on the Rate Card page, stored in MySQL.
**Spec:** docs/superpowers/specs/2026-12-26-rate-card-resources-design.md
**Tech:** Laravel 13 + Sanctum (api/), React 19 + Vite (src/, MVC folders).

## Task 1: Tables + API
- Migration `2026_12_26_100000_create_resources_tables.php`: `game_types`, `resources` as in spec; seeds PS4 (`ps4`, "PlayStation (PS4)", "PS4"), PS5 (`ps5`, "PlayStation (PS5)", "PS5"), Wheel (`steering-wheel`, "Steering Wheel", "Wheel"), PC (`pc`, "PC/System Game", "PC"), sort 1–4.
- Models `GameType` (hasMany resources), `Resource` (belongsTo gameType).
- `Admin\ResourceController`, routes under `auth:sanctum`:
  - `GET /api/admin/resources` → `{types:[{id,slug,name,short_label}], resources:[{id,game_type_id,number,name,is_active}]}` ordered by type sort, number.
  - `POST /api/admin/resources` `{game_type_id (exists), quantity int 1..10}` → 201 `{resources:[created]}`; numbers continue from max; in a transaction.
  - `DELETE /api/admin/resources/{resource}` → 204.
- Tests `ResourceApiTest`: guest 401; list returns 4 seeded types; add PS5×3 makes PS5-1..3; adding 2 more makes PS5-4..5; after deleting PS5-2, next add gives PS5-4 (max+1); quantity 0/11 and unknown type → 422; delete removes row.
- Run: `php artisan test` → all pass.

## Task 2: Screen
- `src/models/admin/resourcesModel.js`: `listResources()`, `addResources(gameTypeId, quantity)`, `deleteResource(id)`, pure `groupByType(types, resources)` → `[{type, items}]` only types with items, in type order.
- `groupByType` tested with `node --test "src/models/admin/*.test.js"`.
- `src/controllers/admin/useRateCardController.js`, `src/views/admin/RateCardView.jsx`; DashboardView renders it for `rate-card`; `sections.js` rate-card `soon: false`; styles in admin.css.
- Run: tests, `npx oxlint src`, `npm run build`; check in browser.

## Review Focus
- Double-click Add → button disabled while saving.
- Quantity typed as blank/decimal → blocked client-side and 422 server-side.
