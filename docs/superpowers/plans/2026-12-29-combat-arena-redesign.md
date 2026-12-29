# Combat arena redesign implementation plan

> **For agentic workers:** Use superpowers:subagent-driven-development or superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Deliver compact, coherent portrait combat across all existing battle surfaces.

**Architecture:** Add scoped UI and text-free artwork around existing production DOM/actions, using reversible layout moves, independent mode adapters, and authoritative engine preview functions. Integrate exact reviewed source blobs once contracts settle; do not rewrite game rules.

**Tech Stack:** Existing HTML/CSS/JS PWA; Chromium/Playwright, Sharp, Pixelmatch, Axe, Fast-check, FFmpeg where relevant. Gemini/Cloudflare Qwen as supplementary reviews, not functional evidence.

**Spec:** docs/superpowers/specs/2026-12-29-combat-arena-redesign.md

## Global constraints
- Base v1916 main 49f3f59cf841ecc97628d47bdc9ddc874000831c. No unrelated B4 audit carryover.
- Existing combat actions, card collections, rewards, account/saves and actual art identities unchanged; synthetic local fixtures only, no live matchmaking/cloud mutation.
- Primary portrait 440x956,440x770,375x812,390x844. Test short 568x320 and desktop guards. No physical iPhone claim.
- Show truthful forecasts, no fabricated next HP/intent/damage; no paid services.
- All combat modes must use coherent visual style or explicit mode-specific safe adaptations.

## Review focus
- Long card names/effects at narrow and short sizes, touch scroll cannot cast; actual target tap can play.
- 1..7+ enemies, elite/boss/invulnerable phases, dead actor filtering and selected target never ambiguous.
- Random/conditional/multi-hit/AoE/DOT/familiar/phase effects must not promise a guaranteed exact result; preview is side-effect-free.
- Potion cooldown, class resource, goal/abort, retain, match timers and read-only training inspectors remain usable.
- Loaded original art, transparent frames, reduced motion; no permanent inaccessible overlays, no scroll trapping, no background account writes.

## Task 1 — shared PvE layout and real controls
Owner visual_combat, branch redesign/combat-arena-core. Modify pve-perspective.js; create combat-reference-redesign.css. Consumes actual arena/engine DOM and shared text-free asset paths. Produces scoped tb-redesign-combat, command row, reversible mount/resize behavior.
- [ ] Capture fully loaded before states from v1916 at primary viewports, 1/3/7+ enemies.
- [ ] Verify missing target design/geometry and record expected real controls.
- [ ] Add scoped presentation, no duplicate gameplay handlers.
- [ ] Run native taps, target/drag/swipe, end-turn, potion/goal/pause and save-invariant tests, including desktop/landscape guard.
- [ ] Commit exact source/patch and full native comparison.

## Task 2 — card list and inspection
Owner visual_character, branch redesign/combat-arena-card-modes. Consume same #cardHand/[data-card-play] and toggle slot; no cloned controls.
- [ ] Red test missing toggle; prove vertical swipe/drag conflict in baseline.
- [ ] Add presentation-only list toggle and reflow original nodes; explicit scroll vs grip separation; preserve existing full inspection/retain behavior.
- [ ] Test actual native touch list scroll (no card cast), tap and explicit drag (existing behavior), no state mutation from toggle/hold, long content/close and read-only challenge.
- [ ] Commit narrow patches and proof.

## Task 3 — text-free raster assets
Owner visual_shop_account, branch redesign/combat-arena-assets. Produce assets/ui/arena-redesign/ and asset manifest.
- [ ] Inspect existing approved assets; generate missing visual ornaments only.
- [ ] Crop transparency and optimize WebP with dimensions, alpha/hash/size verification; no screenshot composite, baked text or private data.
- [ ] Review contact sheet and actual at small UI scale, then commit exact assets.

## Task 4 — forecast accuracy
Owner lira_motion_upgrade, branch redesign/combat-arena-forecast. Consume existing previewCardOutcome/tacticalForecast; produce a narrow presentation contract and tests (not engine changes).
- [ ] Identify existing forecast limitations; Qwen suggests independent criteria for crit/multi-hit, conditional poison/bleed, multiple attacks, phase and AoE.
- [ ] Tests on actual deterministic direct and uncertain cases; property test where useful. Preview changes no RNG/engine/player state.
- [ ] Implement conservative qualifiers/unknown display only where supported, test incoming shared block and missing forecast.
- [ ] Commit narrow helper/patch and report exact native/engine proof.

## Task 5 — modes and compatibility
Visual_community: redesign/combat-arena-pvp; visual_map_world: redesign/combat-arena-world; visual_shop_account after assets: redesign/combat-arena-bosses. Native mode-specific fixture tests; preserve mechanics and real timers/rewards.
- [ ] Gather fully loaded v1916 baselines for PvP/draft/ranked/friend, all world modes/challenges/training and guild/daily/world bosses.
- [ ] Adapt style/shared controls and true labels only; world boss no fake hand, ranked no opponent future prediction.
- [ ] Verify actual action/return/retry and state invariants for each mode; before/after.
- [ ] Commit reviewed separated blobs.

## Task 6 — integrated review and deployment
Root: redesign/combat-arena-integration, base 49f3f59.
- [ ] Merge exact validated paths and unique shared patches, no duplicate stylesheet or conflicting locale rules; verify source hashes, parse JS/CSS, bump coherent release/SW tags.
- [ ] Compose linked staged runtime. Re-run all mode matrices and inspect same-state real screenshots. Full art load, UI hit test, list/hold/drag, forecast, keyboard, reduced motion. Axe findings verify actual accessibility and avoid false claims. Gemini independent review on synthetic public test screenshots, no private upload; assess critique and repair genuine issues.
- [ ] Verify before/after via Pixelmatch where useful, no hidden buttons/overlap, no UI state mutations from presentation actions. Verify unchanged cloud saves/reward flows without accessing actual player data.
- [ ] Publish main one fast-forward lease ONLY after reviewed tests; require Pages & Equipment workflow successful and served exact bytes (documented pinned minifier/rewrite only).
- [ ] Report real results with polished before/after and limitations, tools actually used; stop backup automation when full verified outcome is delivered.
