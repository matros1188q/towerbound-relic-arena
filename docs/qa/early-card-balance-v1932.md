# v1932 — early card balance audit (floors 1–50)
Base: `00bfce7f2a73948bfcf0d43ccc02bb0fd87b9017` / tree `6cfa607b234d75e143be6729439423fee66aeaa9`. **No production gameplay changes, deployments, cloud/database/user-save interactions**. Audits are local synthetic character records and test-mode native card resolvers; not human playthroughs and not a physical iPhone test.

## Decision
Do not rebalance blindly. All 21 branches could win the sampled floor-50 encounter in the current actual UI card resolver, all 9 targeted early/mid proxy failures cleared. The 16-turn boss deadline is real pressure; one initially less favorable random stream caused a genuine deadline death at floor 50 despite 100% HP immediately before the final enemy turn. With a reset equal seed, both basic and focused policies won on the same earned fixture. This supports retaining the mechanic and observing more player/seed outcomes rather than buffing every class, or removing the timer. Monitor actual damage, deck quality, deadline losses and exact encounter seed, particularly bishop healing/buffs, ice dragon, shaman dark gods, and sword/shield.

## Method and limitations
- All 21 class/branch combinations, seeds 17/43/89, normal difficulty, fresh engine/account, actual default 15-card starter deck per class, choose specialization only when level >=5. Every opened floor uses the real map generator and standard route; cache/treasure rewards, ordinary engine first-clears, loot/auto-equip and XP are earned only after simulated victories. Seed reset per floor makes rewards and route comparable across branches. Reward offers use exact current reward RNG/rules and a bounded transparent card valuation; optional gifts, risky events, reflections, living objectives, online buffs, paid boosts, farming, and optional mode changes are not modeled. Merchant heal and rest/upgrade policy use their public game values. No injected combat stats or artificial XP.
- Conservative run: no equipment card syncing, specialization grant or talent spending; deliberately conservative but **not** faithful to live card inventory. Earned run: exact equipment card sync, branch starter grant/lock behavior, available talent points spent per the existing QA priority order, real reward cards only. Gear is auto-equipped through the engine; legal specialization talents are allocated only after unlock.
- These two model runs use the deployed `simulateAutoCardStage` implementation via a narrow test-only closure export, with real card selection, costs, hands, draw/discard, damage, statuses and block. The ordinary first-clear rewards are granted outside that model through the production engine. This is not the publicly available AutoBattle entrypoint (which explicitly rejects new floors and bosses) and not the native manual resolver.
- Reconciliation revealed manual `loadBattleEnemy` multiplies cardEnemyStats HP by DeckSynergy normal/boss **2.8**, elite **2.2**, and manual enemy strike uses damage scaling .65/.70/.75. The native boss10/50 initial HP in exact seed examples was 624/1845, not model 223/659. The deliberately pessimistic manual-pressure proxy applies those coefficients and stops boss simulation at 16 turns. It still lacks native manual phase transitions, adds, reactive card/skill mechanics, adaptation, and card formulas; **proxy failures are warning signals, not measured player failure rates**.
- Native checks instantiate the modeled earned pre-boss fixture, then execute real deployed `beginExpeditionBattle`, `resolveCardPlay`, target selection and end-turn logic in isolated Chromium 440×956 using existing `__TB_BALANCE_TEST_MODE` and synchronous turn option. A direct normal card resolver bypasses the 220ms card-selection fly-out; `__TB_BALANCE_SYNC_TURNS` skips the native enemy queue timers but executes all enemy turns and damage synchronously. End-turn counts and RNG are preserved; wall-clock or animation speed is not being measured. A small nonproduction adapter reads native forecast, sets test fixture and deterministic RNG; no actual combat rules altered. Focused policy prioritizes living boss, uses forecast damage/status/draw/energy, uses block proportionately to danger/HP, and potion only below 40% HP; it does not grant resources or bypass turn costs/deadlines. Native fixtures are from the earned model, not naturally earned through UI. Local cached visual dependencies and blocked audio/media; no visual acceptance claim, phone hardware or cloud checks.
- Exact file git blobs: core `ad55970f87abf64644c98a7aa57f5106fb439552`, UI `217e59f6faa6dc98ff190baf8238fe56d42eff78`, balance bundle `cc3d848faf8ad2fc048d3bd484c8ffda97916636`, deck synergy `fab29b3de2a66bb7478b2b3a99f2fa76e654cea8`.
- First previous observed 30-minute play test reached level11 on floor5 (XP6590); modeled median floor5 is level10 XP4213, model floor10 median level12 XP8938. Different route nodes, bonus rewards, choice/order, per-fight rolls and actual elapsed human-like clicks prevent direct equivalence. There is no wall-clock progression-speed claim here.


## Full model summary
| Mode | Runs | 50 reached | Fights | Card actions | Failure floor counts |
| --- | --- | --- | --- | --- | --- |
| conservative | 63 | 63 | 8610 | 74082 | {} |
| earned | 63 | 63 | 8610 | 77547 | {} |
| manual-pressure-proxy | 63 | 35 | 7834 | 148341 | {10: 4, 20: 3, 40: 3, 50: 18} |

### Earned-model milestone curve (all 63 runs)
| Floor | Runs reaching | Lvl min | Lvl median | Lvl max | XP median | Silver median | HP median % | HP min % | Final rounds median | Final rounds max | Unscaled enemy HP median | Unscaled enemy damage median |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 5 | 63 | 10 | 10 | 10 | 4213 | 364 | 98.8 | 92.3 | 2 | 4 | 73 | 9 |
| 10 | 63 | 11 | 12 | 12 | 8938 | 603 | 94.5 | 84.6 | 4 | 8 | 223 | 23 |
| 15 | 63 | 13 | 13 | 14 | 13399 | 810 | 97.3 | 83.0 | 3 | 5 | 180 | 26 |
| 20 | 63 | 15 | 15 | 15 | 17931 | 1066 | 95.4 | 84.0 | 4 | 9 | 303 | 50 |
| 25 | 63 | 16 | 16 | 16 | 22940 | 1332 | 98.5 | 85.2 | 3 | 7 | 211 | 52 |
| 30 | 63 | 17 | 17 | 18 | 27494 | 1598 | 98.6 | 84.6 | 4 | 9 | 307 | 88 |
| 35 | 63 | 18 | 19 | 19 | 32368 | 2020 | 98.5 | 84.9 | 3 | 6 | 254 | 88 |
| 40 | 63 | 20 | 20 | 20 | 37591 | 2392 | 93.7 | 72.3 | 5 | 9 | 464 | 138 |
| 45 | 63 | 20 | 21 | 21 | 42167 | 2856 | 92.3 | 50.0 | 6 | 11 | 531 | 131 |
| 50 | 63 | 21 | 22 | 22 | 47721 | 3826 | 94.7 | 80.1 | 6 | 12 | 659 | 203 |

### Per specialization — seed 17/43/89, and actual native floor50
| Class | Branch | Earned clears | Pressure highest per seed | Native turns ended | Native cards | Native HP | Native result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| assassin | bleed | 3 | 50,50,49 | 10 | 36 | 7140/7191 | 50 |
| assassin | execution | 3 | 50,50,50 | 11 | 44 | 5040/6970 | 50 |
| assassin | poison | 3 | 50,50,50 | 6 | 27 | 6941/7652 | 50 |
| bishop | buffs | 3 | 9,49,49 | 13 | 48 | 6892/7191 | 50 |
| bishop | exorcism | 3 | 50,49,49 | 10 | 41 | 6607/6736 | 50 |
| bishop | healing | 3 | 19,9,9 | 14 | 48 | 7482/7482 | 50 |
| destroyer | fists | 3 | 50,50,50 | 4 | 14 | 5388/6585 | 50 |
| destroyer | greatsword | 3 | 50,50,50 | 6 | 18 | 5411/6849 | 50 |
| destroyer | wand_shield | 3 | 50,50,50 | 6 | 16 | 6299/8130 | 50 |
| dragonkin | black_dragon | 3 | 49,39,49 | 14 | 53 | 6734/6734 | 50 |
| dragonkin | fire_dragon | 3 | 49,49,49 | 11 | 44 | 6105/6971 | 50 |
| dragonkin | ice_dragon | 3 | 19,9,19 | 11 | 36 | 7054/7109 | 50 |
| duelist | dual_swords | 3 | 50,49,50 | 13 | 50 | 4848/6718 | 50 |
| duelist | rapier | 3 | 49,50,50 | 5 | 19 | 5803/6409 | 50 |
| duelist | sword_shield | 3 | 49,50,50 | 14 | 51 | 4313/7349 | 50 |
| elemental | darkness | 3 | 50,50,50 | 3 | 24 | 5755/7116 | 50 |
| elemental | earth | 3 | 50,49,50 | 8 | 35 | 6610/6993 | 50 |
| elemental | water | 3 | 50,50,50 | 3 | 37 | 6959/6959 | 50 |
| shaman | dark_gods | 3 | 49,39,39 | 12 | 40 | 6271/6845 | 50 |
| shaman | nature | 3 | 49,50,49 | 12 | 46 | 7217/7217 | 50 |
| shaman | spirits | 3 | 50,49,50 | 8 | 32 | 6970/7215 | 50 |

### Actual targeted native early/mid risk probes
| Case | Turns ended | Cards played | HP remaining/max | Highest |
| --- | --- | --- | --- | --- |
| bishop-healing-43-10 | 14 | 46 | 3415/3415 | 10 |
| bishop-healing-89-10 | 13 | 42 | 3248/3248 | 10 |
| bishop-healing-17-20 | 9 | 32 | 4034/4034 | 20 |
| bishop-buffs-17-10 | 10 | 35 | 3310/3310 | 10 |
| dragonkin-ice_dragon-43-10 | 7 | 21 | 3243/3243 | 10 |
| dragonkin-ice_dragon-17-20 | 6 | 19 | 3727/3834 | 20 |
| dragonkin-ice_dragon-89-20 | 8 | 23 | 3175/3834 | 20 |
| shaman-dark_gods-43-40 | 9 | 31 | 5749/5888 | 40 |
| dragonkin-black_dragon-43-40 | 13 | 45 | 5779/5779 | 40 |

### Native comparison and limitations
| Case | Policy | Turns ended | Cards | HP at result | Highest | Outcome |
| --- | --- | --- | --- | --- | --- | --- |
| assassin-bleed-17-10 | initial random stream | 8 | 30 | 3267/3312 | 10 | win |
| assassin-bleed-17-50 | initial random stream | 16 | 52 | 0/7191 | 49 | deadline loss |
| assassin-bleed-17-50 | False | 10 | 38 | 6863/7191 | 50 | win |
| assassin-bleed-17-50 | True | 10 | 36 | 7140/7191 | 50 | win |


Native focused floor50: 21/21 clear, total 759 accepted card actions / 194 end turns, range 3–14 end turns (winning final player turn is not counted), no JS exceptions. Focused targeted earlier: 9/9 clear. One initial unseed-reset defeat is preserved in logs, not discarded. Same-earnings fixed-seed A/B (17*10000+50) both won: basic 38 cards / 10 end turns / HP6863; focused 36 cards / 10 end turns / HP7140. Initial stream after boss10 had 52 cards /16 end turns / death by timer; HP7191 immediately before final end turn.


## Reproduction
From a checkout of this base with Node 24, run from a separate writable directory:
```bash
TB_ROOT=/path/to/game CONSERVATIVE=1 OUTPUT=conservative-results.json node /path/to/game/tests/early-card-curve-audit.cjs
TB_ROOT=/path/to/game TALENTS=1 FIXTURES=1 OUTPUT=curve-earned-results.json node /path/to/game/tests/early-card-curve-audit.cjs
TB_ROOT=/path/to/game TALENTS=1 MANUAL_PRESSURE=1 OUTPUT=curve-pressure-results.json node /path/to/game/tests/early-card-curve-audit.cjs
# Playwright/Chromium installed; use actual repo checkout or set TB_BROWSER executable.
TB_ROOT=/path/to/game TB_OUTPUT="$PWD" FOCUSED=1 CASES=assassin-bleed-17-50,bishop-healing-17-50 node /path/to/game/tests/early-card-native-boss-audit.cjs
```
For a full native run use the case IDs in the report tables (comma separated). The native helper writes a detailed result JSON in `TB_OUTPUT`; can pass `RESULT_NAME` for batches. Optional `TB_PLAYWRIGHT_PATH` or `TB_BROWSER` select local installations. Portable model reruns for seed17 were validated against the tested local adapter; the portable browser path is the same tested resolver code with configurable asset/environment paths. Both scripts are QA-only and should never be loaded by game runtime. Compact per-floor model CSV (gzip compressed) and exact native outcome JSON evidence accompany this report.

