# TowerBound: verified visual lessons
This is project documentation, not a global instruction file. Inspired by adaptive skill and independent verifier approaches.
1. Reproduce in published baseline and same synthetic profile/viewport; do not score unrendered legacy CSS or missing images as defects.
2. Keep visual-only fixes scoped; record user-approved UI invariants and exact source/version. Never mutate real player saves to reproduce.
3. Check long valid content, not impossible fixture states: e.g. XP above max rejected as invalid; a legal 18-character wide nickname is an actual valid stress case.
4. Save matched original/candidate frames, inspect all affected pixels and geometry. Independent browser measurements beat a screenshot-only judgment.
5. For a fixed dock, scroll to the actual bottom and test hit targets rather than flagging normal content beneath a sticky element.
6. For long lists, measure last item visibility and active CTA clickability with a valid full 15-card deck and RU/EN localization.
7. Only publish tested integrated candidate; verify source hashes, build output/minification, public assets, CI and smoke startup.
8. Record a finding as accepted only after it passes the reproduction; retain source commit, actual test assertions, before/after evidence and limitations. Re-test prior fixes after each cycle.
