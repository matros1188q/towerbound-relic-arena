# Weekly ranked tournament v2
Separate server-controlled tactical encounter, distinct from offline practice v1.
The online tournament uses the same fixed 12 card instances, player HP, energy,
enemy and stable seeded order for every entrant in the same UTC-Monday week.
No normal hero, gear, currency, loot, account save or season rating is changed.

The browser sends only card instance ID (1–12), or 0 to end the turn,
plus week, attempt and expected revision. PostgreSQL replays all accepted
commands from the canonical week, rejects illegal/post-finish actions, and
computes score. A player can resume on another device. A confirmed restart
only replaces the current tournament trace, never the best result.
Limit: 100 attempts/week, 6 turns, 64 actions/attempt. Played cards cannot
recirculate until the next turn. No rewards and no trust in client scores.
The leaderboard displays top 50 anonymous, rotating weekly pseudonyms, score
and turn; the owner gets personal rank. No game save or UUID is disclosed.
The UI explicitly says that offline v1 and online v2 are different rulesets.

## Local verification
Install pinned test-only dependencies outside the game repository:
```sh
npm install --prefix /tmp/tb-weekly-pg @electric-sql/pglite@0.6.4 linkedom@0.18.12
node tests/weekly-ranked-postgres.test.cjs
node tests/weekly-ranked-ui-runtime.test.cjs
```
The database test uses real PostgreSQL in WASM with synthetic auth accounts,
never the production database. It covers authorization, forbidden direct DML,
determinism, legal and illegal actions, scores, ties, stale revision, week
boundary, failure, restart, resume and 52 weekly seeds. The DOM test exercises
the exact browser dialog handlers against that isolated SQL migration, including
the missing-RPC and account-switch cases. Browser-native mobile test is in
`tests/weekly-ranked-browser.test.cjs`; requires installed Chromium and complete
asset checkout. No production test account or production leaderboard record
is needed for any of the local tests.

The private schema must not be added to PostgREST exposed schemas. The public
RPCs are SECURITY INVOKER and delegate only to the authenticated private
SECURITY DEFINER functions with explicit auth.uid checks, fixed search_path and
revoked default access. Direct table privileges are absent and RLS enabled.
Keep ruleset 2 immutable after release. For balance changes define a new ruleset
and separate leaderboard instead of changing the replay manifest mid-week.
