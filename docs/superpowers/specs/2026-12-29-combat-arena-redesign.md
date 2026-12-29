# TowerBound combat arena redesign — specification

## Goal
Rebuild the portrait combat presentation around the owner's approved direction (dark gothic, spacious arena, readable five-card hand, gold target clarity). Match the visual hierarchy, not the mockup's fictitious combat values. User authorized the redesign of **every** combat mode and explicitly prioritized quality over speed.

## Layout and interactions
- Top: compact real floor/mode/title, goal/progress only when authoritative; existing pause and available potion controls accessible, cooldown/disabled meanings preserved.
- Field: real existing background, hero left, enemies right. Adapt 1–7+; each visible actor needs current numeric health, actual intention/status, targetable hit region; gold feedback on selected valid target. No static screenshot overlay. Do not invent intentions for PvP or noncard world-boss modes.
- Hero health, shield/block and class resource grouped near hero; use available real state, no assumed resource.
- Command strip: existing real energy, honest projected direct incoming loss when available, toggle compact list mode; optional context/large detail through an existing disclosure, not permanent panels.
- Hand: five simultaneously on standard portrait when possible, overflow scrolls within hand; strong original card art, clear cost/name/brief. List mode uses original actual cards with cost/name/effect and scroll confined to its region. Touch vertical scroll never casts a card; explicit grip preserves drag path; normal tap/target behavior unchanged. Hold/inspect reveals full details without covering target or needed controls; preserve retain-next-turn where available, challenge read-only peek.
- Footer: existing draw/end/discard, clear tap targets, safe-area padding; no obstructing navigation.
- Aesthetic: text-free, transparent optimized original raster ornaments; existing hero, enemy, card, background identities preserved. Lightweight transform/opacity, no infinite CPU-heavy compositing, reduced-motion preference.

## Forecast truth
Existing engine remains authoritative. Show exact direct HP projection only when actual existing preview can establish it, otherwise clearly qualified range/approximate/unknown. Never imply guaranteed lethal from crit/conditional/multi-hit/AoE/phase/DOT/familiar effects. Combined incoming directly follows existing ordered hit forecast with shared block and shields; do not treat unavailable or challenge-gated forecast as zero. PvP hides unavailable future outcome. No RNG advance, state or save mutation caused by preview/hold/toggle.

## Scope and guardrails
v1916 main 49f3f59cf841ecc97628d47bdc9ddc874000831c is base. Old B4 audit paused; no unrelated polish cherry-picks without independent evidence. Cover story, elite/boss/NG+, Living Tower Reality/Reflection/destroy portal, Echo, vault/short expeditions, training/rematch/weekly/puzzle/compare, Endless normal and four challenges, Arena AI/draft/ranked/friendly/PvP, guild/daily/world bosses. Specialized modes retain their actual rules and controls; world boss must not be made a card game. No live player account/save/reward writes or real matchmaking. Verify portrait 440x956,440x770,375x812,390x844, short 568x320 and desktop; portrait primary, existing short/desktop working layout preserved where appropriate. Actual physical iPhone not claimed unless tested. No paid services. Publish main only after independently inspected native before/after and actual behavior/regression evidence, successful workflows and exact served files.
