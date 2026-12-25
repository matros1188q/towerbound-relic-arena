# Arena tournament — implementation plan

**Goal:** Replace three-action PvP with 10 sequential simultaneous card duels using one locked 20-card account deck.

**Architecture:** A shared deterministic arena rules module implements finite hands/decks, simultaneous sealed plans, 15 second deadlines, card effects and bots. A private Supabase-backed coordinator owns real matchmaking and adjudication. UI reuses the established card/hero art and displays only own hand and public opponent information. Existing Tower combat, inventory and shop are isolated.

- [ ] Extract canonical card definitions from current runtime and talent configuration. Test catalogue coverage and mixed-class rules.
- [ ] Implement deterministic per-side mana/hand, play validation, support then simultaneous damage, status ticks and fatigue/ties. Verify non-recycling and one-time settlement.
- [ ] Implement ten-match run, generated bot deck from player's collection and same common resolver. Freeze hero/loadout once; no potions.
- [ ] Private server state, authenticated player matching ±15%, sealed turn plans, server deadlines and CAS settlement; transport returns redacted own-hand view only. Verify race, disconnect, account isolation and no double settlement.
- [ ] Build mobile deck-builder and arena UI; use actual CARD_DATABASE art, selected-card queue, countdown, round history and match progress. Native touch tests in both modes. Keep original combat and data unchanged.
- [ ] Publish only after real implementation verified; report actual limits of server/live tests.
