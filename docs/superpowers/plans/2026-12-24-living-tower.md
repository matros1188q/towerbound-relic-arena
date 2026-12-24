# Living Tower Implementation Plan
**Goal:** Replace floor exploration UI and give it deterministic alternate realms and a verified victory-driven branch.
**Architecture:** Extend version-4 expedition maps in an additive opt-in for compatible UI; use existing node selection/settlement APIs with a filtered available frontier. UI is a scoped renderer that uses existing game artwork and dispatches to real expedition handlers. No alternate damage engine.
**Spec:** docs/superpowers/specs/2026-12-24-living-tower-design.md
1. Add pure expedition API initialization, realm options, history and one-time fast-victory route; tests across 250 floors, migration, JSON round-trip, invalid selections and no loops.
2. Add scoped living-map markup/CSS; selected node confirmation, preserved special event and back controls, pending encounter recovery, actual route/log data; native three viewport tests plus browser flow.
3. Wire initiation and victory in existing UI without changing other resolvers; test defeat, restored snapshot, secret chain, portal, final and swift restrictions, bonus timing. Version index/SW and exact manifests; deployment only after checks.
