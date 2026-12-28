# Focused golden replay: battle, arena, market, undo, save
Baseline: ded86da0e8c45ebabd237b9a8f0ccdec1853270c (v1876 + project skills).
Scope: selected high-risk game paths; not the historical multi-pass QA audit.
The runner creates isolated synthetic state, local HTTP fixtures and disposable
PGlite databases. It never uses production players, credentials, or saves.
No live game code is modified by this QA package.

## Run
With the already prepared Playwright + PGlite installed in a development-only
environment, run from repository root:

```sh
node tests/run-focused-golden.cjs --list
node tests/run-focused-golden.cjs arena-logic market-sql undo-sql cloud-logic
node tests/run-focused-golden.cjs battle-chromium battle-webkit battle-firefox
node tests/run-focused-golden.cjs arena-chromium market-chromium undo-chromium undo-webkit cloud-firefox
```

All cases can also be run in one invocation. Set `TB_GOLDEN_REPORT` to an
optional JSON path for timings, explicit PASS/FAIL, golden checkpoints and
capture failures. Set `TB_GOLDEN_ARTIFACTS` to opt in to local PNGs. Set
`CHROMIUM_PATH` or `TB_CHROMIUM_PATH`, `PLAYWRIGHT_BROWSERS_PATH`,
`TB_PGLITE_MODULE` to the prepared dependency locations if required.
Use isolated Firefox home/cache/runtime dirs where the host requires it.
Browser setup failures are not gameplay passes. No screenshots of real data.

## Verified paths and acceptance
| Fixture | Native input and result |
|---|---|
| Battle, Chromium | 440×956 touch. One real Strike: 3→2 energy, 500→488 target HP, one receipt. Save/reload, actual roster switch to second hero and back, actual Play/Continue. One real Defend: 2→1 energy, second receipt, strike still counted once and HP unchanged. Other hero remains at 4242 silver. |
| Battle, WebKit | 440×956 WPE software-rendered browser, same touch replay and exact golden values. Functional PASS; screenshot capture suppressed after software compositor timeout in the initial attempt. |
| Battle, Firefox | 1440×900 desktop mouse, identical golden values, roster switch and reload. |
| Arena, Chromium | 440×956 native touch: 20 three-option legal draft picks, reopening preserves offer and collection, 5 actual matches of 20 turns each, W,W,L,L,L then done. Temporary practice run (zero ranked points); exact seeded draft and outcomes recorded in reviewed fixture. Independent real resolver and PGlite tests assert ten-fight ceiling, third loss, stale/forged drafts, graduated ranked points, unchanged legacy behavior, service-role-only pairing. No claim that a real remote PvP opponent was used. |
| Market, Chromium | Native 375×812 seller / 440×956 buyer; isolated actual weekly-ranked SQL replay qualifies claims. UI claims, lists, buys, reverses, re-lists, buys and redeems, material delta +10, 60 trading silver, desktop 1440×900 reopen. SQL negatives: duplicate request, stale CAS, expiry, authorization, consumed assets, exact delivery. Browser cloud transport is a test adapter to actual local RPCs. |
| Undo, Chromium & WebKit | 440×956 native touch on inventory; actual PGlite salvage, 10-minute receipt, native Undo returns identical item and restores 7 cores, no duplicate call. Chromium performs genuine reload and authoritative reread; WebKit performs authoritative reread in same document because the fixture adapter reported a pagehide fetch cancellation during its optional immediate reload (not a production cloud finding). SQL independently verifies exact 600000ms window, expired and stale requests, one-shot, insufficient refund resources, authorization and anti-resurrection. |
| Cloud, Firefox | Actual instrumented cloud client and browser storage; native quota archive and authenticated REST-shaped mock on loopback. Three source paths remote/local/equal including timeout/retry, token refresh, conflict preservation, reload, no overwrite of unchosen originals. Additional existing unit scenarios assert stale CAS circuit, write/read races, failed remote loads, account isolation and no cross-hero overwrite. New real SQL golden test loads current v1876 migration chain, writes hero switch from revision 1→2, rejects stale submissions twice with PT409 and empty overwrite, confirms exact second account and both preserved history revisions. |

These are representative browser paths, not all features on every browser.
No physical iPhone Safari or real Supabase network was tested. No timing is
represented as physical device performance. Known browser fixtures may need
host-specific WPE validation or Firefox isolated profile settings. Screenshots
are optional evidence; any unavailable capture is explicitly logged, while
state assertions remain required.

## Why these tools mattered
* High: local TowerBound browser-QA skill + web-game-playtest and Playwright
  reference workflows: observable before/input/after, deterministic fixtures,
  real hit-testing, context isolation, reload, exact evidence, failure logging.
* High: installed Playwright and PGlite: real Chromium/WebKit/Firefox UI inputs
  and tested SQL behavior in a disposable database without production access.
* Medium: reviewed harness/keiko patterns inspired immutable semantic golden
  receipts and separate fake clock/RNG logic checks. No extra engine or
  dependency was installed; no third-party test code was executed.
* Low / not used: Game Builder MCP is appropriate for isolated prototypes but
  existing battle/market/cloud fixtures are stronger evidence for this game.
