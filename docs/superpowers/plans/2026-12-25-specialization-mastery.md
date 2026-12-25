# Specialization mastery implementation plan

**Goal:** 21 conditional, distinct tactical moves.
**Architecture:** Extend combat-combos pure evaluator with one once-per-turn mastery rule per branch, evaluated with card and board context. Both UI and auto-battle use the result. Use existing persisted comboUsed, no new save schema.
**Spec:** docs/superpowers/specs/2026-12-25-specialization-mastery-design.md

1. Test every branch's positive/negative condition, off-branch and second-use rejection, legacy signatures, purity, cap, status consumption and armor spend.
2. Implement MASTERIES and evaluate. Add centralized cardContext helper for parity. 
3. Pass actual paid energy, card metadata, board state in manual and auto combat; pay armor only on accepted resolution before new armor. Add visible branch and battle instructions.
4. Test live UI test harness, manual battle matrix matched to baseline, auto and combat regression. Preserve all assets and player saves.
5. Bump changed resources and service worker, verify latest main CAS, publish and check page.
