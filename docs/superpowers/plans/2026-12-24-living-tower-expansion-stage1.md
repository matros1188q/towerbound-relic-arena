# Stage 1 — adaptive frontier
**Goal:** Make paths react to real room outcomes, risk and exploration history.
**Architecture:** New pure deterministic evolution module stores bounded serialized state under existing map.living. Run profile tied to run.id. Existing select/settlement engine handles all optional replacement nodes; no new reward engine.
**Spec:** docs/superpowers/specs/2026-12-24-living-tower-expansion.md
1. Pure evolution policy and 250-floor tests (route agent); reveal metadata and risk changes only for actual unopened choices.
2. Wire enableLiving, availableNodes, livingVictoryTarget and authoritative settlement wrapper; actual outcomes passed from rest, portal, cache, battle, merchant and recovery. Existing secret and gate constraints unchanged.
3. Show route intelligence summary and realm pressure in scoped new map view; preview and prediction from real available choices, conditional branches clear and clickable; no cosmetic fake.
4. Integrate native fixtures in existing game; verify save migration, duplicate reward, all floors, no hidden state mutation. Test Chromium sizes and fresh isolated WebKit paths. CAS main and verify Pages, notify.
