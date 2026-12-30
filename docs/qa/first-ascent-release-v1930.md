# First ascent release QA (v1930)

## Baseline actual journey

Isolated native Chromium mobile viewport 440×956; new account fixture with local-only save path, no production database/network requests besides source/assets pinned to v1930. Season election read returns a valid local test receipt; no engine actions or hero progress injected after starting. No physical iPhone test, no real authentication/production save proof. Original audio/media requests were excluded from this QA path. Single continuous elapsed wall-clock run with native taps; deliberate intervals, no accelerators/time manipulation. The player chose Assassin, ordinary mode, original 15-card starter deck, no purchased boosts and no specialization. Automated input used actual visible controls, not engine progress mutations.

| Elapsed | Observed state |
|---|---|
| 0 | New hero level 1; XP 0; silver 100; max HP 375, power 125. |
| ~4 min | First ordinary battle finished +152 XP, +4 silver, weapon; 375/375 HP. Optional combat objective unlocked a cache. |
| ~5 min | Cache +59 XP/+35 silver/6 cores; subsequent treasure +16 XP/+6 silver/armor. |
| ~10 min | First floor completed, level 4, XP 1039, received elite trophy choices. |
| ~15 min | Second floor completed, level 6, XP 1933, silver 293, HP 1021. |
| 19m50s | Third floor completed, level 8, XP 3266, silver 442, HP 1562; selected route events and bought a real merchant heal. |
| ~25 min | Fourth floor completed, level 10, XP 4251, current floor 5. |
| 29m38s | Fifth-floor guardian Aureya Wax defeated, floor 6 unlocked, level 11. Victory +2051 XP, +57 silver, 50 cores, equipment auto-equipped, +3 refine stones and +2 healing potions. |
| 30m36s | Level 11, XP 6590, silver 691, highest 5, current 6, branch null, HP 2383/2628, bag 114 cores/3 refine stones/5 potions, campaignFirstGateReward stage5, no defeat. |
| 31m07s | After skipping the pending optional card reward and actual browser reload, exact JSON equality for level/xp/silver/progress/bag/gear/firstGateReceipt/playerHp. |

Over 310 native player actions (steps 0–309 counted separately from first hero creation, battle and earlier manually controlled event selections). No logged JS errors after setting up the local auth test stub. The initial preliminary fixture had an omitted auth callback; it was corrected before the tracked run. One sample cannot demonstrate retention or all-class balance. Existing reward pace was generous and first target reachable; no unsupported buff to economics or combat was made.

## Improvements

1. Existing map label gives meaningful short-term goal: guardian floor 5, checkpoint floor 10, then the unchanged tower progress label. Actual engine progress remains authoritative; malformed data and veteran accounts return original label. RU/EN copy, visible and accessible title. No layout or menu shift.
2. Existing starter deck modal adds two short practical sentences, without new modal or mandatory tutorial. Only before first floor clear; card contents and actions untouched.
3. Real loot display had orphan leading separator after removing rarity prefix (e.g. "· Убийца · Оружие"). Strip only that delimiter after existing rarity normalization; preserve item records and trailing slot behavior.

Source parent fb989a886bf0b5369c9a5a37d57d809a2eff51a0. Product commit ae8ea2c9f34e67c012760cde7fe8aad31ce0b2c3 only aaa-onboarding.js, rpg-rework-ui.js and tests/first-ascent-release.cjs. Red tests against base failed as expected; 21 candidate cases passed (including 3 separate malformed inputs). Actual local candidate 440×956 and 375×812 no clipping, starter button completely visible, preview/cancel exact same hero state. Short 440×770 synthetic native boundary states 4/5,5/6,9/10,10/11 and English0/1 verified; no clipped goal, 0 JS errors. Separate candidate actual first encounter 11 native accepted actions, reward +102 XP/+5 silver, loot "Убийца · Броня", no leading delimiter, no JS errors. Different random encounter and drop than baseline; not a controlled identical reward comparison.

## Screenshots (actual game)

- Native map before/after: libfile_7565414657f08191ad69578ddadaa9ef
- Native starter deck before/after: libfile_10324655b9b481919a9c4d9908f5f26b
- Native two separate loot labels: libfile_33593915a10081919d1f8ec80fe78088
- Baseline real first ascent guardian: libfile_07a6610dd1508191b02d9808ac378577
- Baseline real fifth-floor victory: libfile_9d4ce156be548191a9b908cbf6c0b6de

WebKit executable not available in selected environment. Native Chromium viewport is not a physical iPhone Safari run. No production DB/real player saves touched or claims of actual user retention.
