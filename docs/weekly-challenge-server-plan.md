# Weekly challenge: future verified shared standings

The implemented weekly challenge is deterministic for the UTC-Monday date and
runs the same level-one Assassin, equipment (none), encounter, shuffled deck and
random generator. It stores a personal best only in browser storage, per signed-in
account (or anonymous local profile). It is not a server-verified public rank.
Attempts from different rule versions must never be compared.

To add authoritative shared standings, use authenticated server functions:
1. `start_weekly_challenge`: determine Monday and ruleset on the server, require
   authenticated caller, issue attempt ID and seed with canonical challenge
   manifest. Store owner, ruleset version, expiry, attempt status.
2. `submit_weekly_challenge`: accept an attempt ID and bounded sequence of
   canonical card-instance and target actions + end-turn events. Verify owner,
   replay every command using the server-pinned card rules/RNG/state,
   derive victory, turn count, remaining HP and score on server. Reject unknown
   commands, illegal turns, post-finish actions, expired weeks and replayed
   attempt IDs. Never accept client-computed score, HP, or outcome.
3. In a single transaction finalize the attempt, and update the user's best only
   if higher. Unique (week, ruleset version, user_id), server-derived submitted_at.
   Tie-break equal scores by earlier verified finish. Keep attempts private;
   provide a limited public standings view with opt-in display names. RLS denies
   client insert/update/delete; API only. No account or character progression
   reward side effects.
4. Before deployment, run the exact shared ruleset against a private staging
   backend and verify known legal/illegal traces, duplicate requests, account
   switches, UTC boundary, termination, rate limits and public access controls.

No SQL executed against live data. The current client-only game engine cannot
validate a public score authoritatively until this server replay is implemented.
