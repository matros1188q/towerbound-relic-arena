# Roster and startup rare-state visual audit — v1937

Baseline v1937 d9104e99256b328cfc00488eb6c042ba5d3a803c. Actual public index SHA256 477ee503d5a00256aedbc6f32c420180134d599cd2e822fbe1b6161d195334b2 and its packed styles, with pinned source scripts and unchanged cached public art. Chromium 131, local synthetic account/auth backend and isolated save, no real login/production database or user save. The startup path used mock sign-in success and mock wrong-password response only. No actual hero deleted.

## Native reproduction
At 375×667 with six heroes, the deletion preview was a fixed section ending y547.59375; the underlying Enter Tower center at x187.5 y556.359375 was still hit-testable. A real touchscreen tap moved to map (six characters remained). Returning to the roster reopened the stale selected preview with confirm enabled. Actual Tab from the preview focused the background trash button. On desktop 1440×900, the preview occupied 1440×720, an excessively wide blank panel. Screenshots compared at identical six-character fixture and selection.

## Scoped changes
Use an actual native dialog, opened via showModal; prior top-layer node is explicitly closed before rerender. Initial focus on the safe Cancel button, confirm remains disabled until choice, choice focus restored on rerender; Escape and Cancel clear pending selection and return focus to trash. Auth-change clears stale selection. Existing destructive logic and server guild checks unchanged. Dialog responsive (720px max, viewport-safe overflow, backdrop), dashboard/roster/hero art unchanged. Existing status toast is hosted within the top layer when roster modal open, so guild restriction remains visible. No broad dock positioning change. If showModal fails, cancel preview rather than risk exposing background.

Runtime blobs:
- rpg-rework-ui.js base d030a756c2950a0ec293cc45124c22fdea3a036b → c5e585e5081851ad0b38ccce81ee266d3f75fe53.
- visual-audit-map-world.css base d46724500e044e9262250b40c9cfbf4da7b8b812 → 9e2d4b9808249841e3751beef2fcd43495a1693b.

## Actual verification
| viewport | roster | initial focus/confirm | real background tap | 10 Tabs | Cancel & Escape | simulated guild block / attempts | JS exceptions/acquisition failures |
|---|---:|---|---|---|---|---|---|
|375×667 RU|6|Cancel/disabled|old play coordinate blocked|confined|focus restored|visible, 0|0/0|
|440×956 EN|6|Cancel/disabled|old play coordinate blocked|confined|focus restored|visible, 0|0/0|
|1440×900 RU|6|Cancel/disabled|outside/backdrop blocked|confined|focus restored|visible, 0|0/0|
|375×812 RU|7|Cancel/disabled|outside/backdrop blocked|confined|focus restored|visible, 0|0/0|

Actual local guard confirmation uses stub RPC returning leader and an explicit engine deletion tripwire, never real deletion. All roster IDs/names/class/gender/level/silver and active ID unchanged. Simulated auth refresh with seven heroes selected clears preview, preserves seven and reopens with confirm disabled. Short mobile dialog 351×433, desktop 720×299 (six heroes), full7 351×532; scrollable if needed. No false claim of physical Safari verification.

Other verified states: startup/login error and successful synthetic login, native first character creation (female shaman; direct name fill, class/gender switch), account, roster with long maximum-width names, map return, seven occupied slots; 375×667 RU, 375×812 RU, 440×770 EN, 1440×900 RU. Some initial cold female portraits were not decoded until public cache fetched; warm mobile showed all. One initial desktop run logged two acquisition failures on cold fixture; final clean desktop modal run had zero; no asset replaced. Gemini run52725137221 reviewed hero creation and flagged specialization text contrast; actual readable gold labels shown; no objective overlap, so no change. No world/story or approved art redesign in this pass; prior audited scopes unchanged.

Regression tests/roster-delete-modal-v1937.cjs runs against full local source checkout with Playwright, TB_OUT temporary output directory, WIDTH/HEIGHT/LANGUI, TB_BROWSER optional. Historical packed replay TB_CACHE, TB_PAGES_INDEX, TB_PATCH (exact appended rules), TB_UI and TB_INTEGRATED_ROOT. Network blocked except optional explicit TB_ALLOW_FETCH for pinned public assets. No real account data/remote calls. See accompanying before/after mobile/desktop comparison (and visible guild guard).
