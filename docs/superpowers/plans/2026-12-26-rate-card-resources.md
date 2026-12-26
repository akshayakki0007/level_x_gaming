# Manage Resources Implementation Plan

**Spec:** docs/superpowers/specs/2026-12-26-rate-card-resources-design.md

## Task 1: Table + API
- Table is empty and unpushed: roll back `2026_12_26_100000_create_resources_tables`, change `resources` to (game_type_id, name unique, status enum default idle, sort_order), migrate again.
- Routes (auth:sanctum): GET/POST `/admin/resources`, PUT `/admin/resources/order` {ids}, POST `/admin/resources/bulk-delete` {ids}, PUT/DELETE `/admin/resources/{resource}`.
- Tests: guest 401; list types + resources in sort order; add one by name; duplicate name 422; add ×3 "PS5" → PS5 1..3 filling free numbers; quantity/name/type validation; new rows go to the end; update name/type (unique ignoring self); reorder; bulk delete; delete; 404.

## Task 2: Screen
- Pure helper `moveItem(list, from, to)` in `src/models/admin/resourceOrder.js`, node-tested; remove `resourceGroups.js`.
- `useResourcesController`, `ResourcesView` on the `resources` page; rate-card back to `soon`.
- Run tests, oxlint, build; smoke test against MySQL.
