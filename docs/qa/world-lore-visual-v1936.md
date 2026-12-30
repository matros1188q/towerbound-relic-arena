# World/lore rare-state audit — v1936

Baseline commit 50ca12e22ddb63b790a47cf8b38177da431ecd1f. Isolated local Playwright Chromium 131, actual v1936 Pages index and packed CSS; source assets fetched at exact commit. Local QA-created floor 241 level-100 assassin, empty ordinary refuge and no owned familiars; no real user saves or cloud calls (stub). Synthetic progression is not real player progress. Audio/video requests blocked intentionally.

## Verified baseline coverage
375×812 RU: actual late map, last floors list, selected floor241 route, reality/reflection, faction page, route exit, progression, lore, long diary, shards, empty ordinary home, room plan, empty den, empty familiars. 0 exceptions, 0 acquisition failures. 440×770 RU: journal scrolled to bottom (scrollTop224, client505, scrollHeight729; last content bottom589.39 vs viewport end623.34) and ordinary home plan all six approved art thumbnails loaded. Cold plan temporarily showed blank thumbnails before public art fetched, not a warm visual failure. 375×667 startup login displayed credential inputs and sign-in/register controls; no real login attempted. 440×770 EN late map/route/reflection/faction captures preserved. EN contains previously existing Russian copy (preview localization, not modified). Gemini live run 52718251774 job 163157247262 flagged possible goal-strip overlap; on warm display the goal/consequence were visibly contained, no obvious clipping; this advisory did not justify changing existing route sizing or artwork.

## Confirmed duplicate daily reward alert
The summary/calendar link and immediate claim both had exactly the same title/ARIA label “Забрать награду дня”. Hide the summary dot only while the direct enabled claim also carries the mark; preserve calendar link, claim and all other badges. Only one CSS rule added in visual-audit-map-world.css (base 284dc335731167b52ca3dc210c19d748a51da25d, candidate d46724500e044e9262250b40c9cfbf4da7b8b812). No JS, asset, gameplay, state, service worker or index changed.

| Native viewport/locale | ready dots | calendar | claim silver | streak | after dots / button | other alerts | JS errors/assets failures |
|---|---:|---:|---:|---:|---|---|---|
|375×812 RU|1|28 days pre/post|100→210|1|0 / disabled|retained|0/0|
|440×770 RU|1|28 days pre/post|100→210|1|0 / disabled|retained|0/0|
|440×770 EN|1|28 days pre/post|100→210|1|0 / disabled|retained|0/0|
|1440×900 RU|1|28 days pre/post|100→210|1|0 / disabled|retained|0/0|

Actual native tap/click on calendar summary before and after direct claim. Baseline 440×770 ready state had 2 exact duplicate dots. Claim processed existing 110 silver through existing resolver; no production DB or remote writes. Comparison screenshot in accompanying evidence: before ready / candidate ready / claimed.

Reproduction: tests/world-lore-visual-v1936.cjs; run against complete local source checkout with Playwright, WIDTH/HEIGHT/LANGUI and MODE=after; for pinned packed audit provide TB_PAGES_INDEX, TB_CACHE, TB_PATCH (the exact appended CSS), TB_BROWSER path. Optional TB_ALLOW_FETCH enables acquisition of public pinned assets; otherwise all other networks blocked. Browser test is not a physical iPhone Safari run. No WebKit executable was restored after cloud reset. 
