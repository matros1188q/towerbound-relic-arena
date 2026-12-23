# Roadmap 15 — specialization balance review

## Integrity first

Initial 630 balanced, 378 aggressive, 126 acquisition-budget results are invalid. The active area damage path treated already-recorded dead adds as fresh knockouts; the finish fallback then marked a healthy boss defeated. Concrete trace: execution, floor 30, seed 29, boss HP 1175 with shield 179, an AoE hit an add and reduced boss shield to 72, then boss HP became zero. At least 67/306 normalized balanced boss wins, 41/186 aggressive boss wins and 10/126 earned boss wins were suspicious in the old artifacts. Do not compare those numbers to the corrected balancing results as gameplay changes. The independent #15a kill/reward guard repairs that error; the corrected harness asserts HP-zero before every actual engine finish, sufficient accumulated damage on victory, matching paired enemy signatures and terminal outcomes. Training, auto, blockade, card preview and 84-fight regressions covered #15a.

## Conditions

- Baseline is #14 plus #15a, UI v1478 engine v70. SHA-256 UI 6db6595065006a23c241ab11b750e82ee46990a76d14bfe628503aaa9e5d373a; engine 19b1604793e9ccb199f2375c98eaba272c0b541b38151f342a3dffd2593a72b3; balance bundle 3b5cf8ef33e5690b586b0d96ef2681ebefc6db06880f88396e84f120c2cdcf0a.
- Actual production card/engine/UI code in fresh private VMs, no real save, no external calls. Same floor, deterministic seeds, separated engine/card random streams, neutral modifiers/relics/guild, equal stage-dependent 15-card template + legitimate equipment cards, actual item generator and equipment equip rules. Equal legal talent budget, greedily allocated core/own branch, fallback other branches only when unavailable. No loot progression in encounter snapshots.
- Normalized curve-anchor character levels 10,12,37,38,74,75 at floors 30,35,120,125,245,250; equipment common stage−6, mid epic/rare stage−10 refine +3, late 3 legendary/remaining epic stage−15 refine +6. Comparable reference budget, not evidence players obtain these naturally.
- Earned-budget sensitivity: mid 7 epic ilvl 60–120 + two rare 43/46 at +0; late epic ilvl 60–140 at +3, no legendary; early common ilvl 1–24 at +0. Reward-only calibration using actual engine XP, six seeds 11,29,47,71,101,131 and all preceding floors assumed cleared yields median baseline levels 15,16,29,30,45,45. Calibrated uses these levels and earned equipment; no claim it reproduces real full-tower routes.
- Normalized balanced: 21×6×5 (11,29,47,71,101); aggressive: 21×6×3 (29,71,131). Earned: 21×2×3 (120/250; 11,47,131). Calibrated balanced: 21×3×3 (30/120/250; 11,47,131). Calibrated aggressive holdout: nine relevant branches including within-class controls, 3×3 (29,71,151), distinct seeds from calibrated balanced. All corrected manifests have zero fixture issues. Pilot is deterministic heuristic, not optimal human deck building.

## Corrected results before adjustments

Each stage cell is wins/attempts / median winning turns / mean gross damage received in max-HP equivalents (healing can make gross >1). No win gives — winning turns. Losses include actual death and announced deadline.

| Dataset | Samples | Wins | 30 | 35 | 120 | 125 | 245 | 250 |
|---|---:|---:|---|---|---|---|---|---|
| Normalized balanced | 630 | 601/630 | 76/105 / 10.0 / 0.36 | 105/105 / 5 / 0.12 | 105/105 / 3 / 0.03 | 105/105 / 2 / 0.02 | 105/105 / 2 / 0.02 | 105/105 / 2 / 0.01 |
| Normalized aggressive | 378 | 363/378 | 48/63 / 10.5 / 0.33 | 63/63 / 5 / 0.11 | 63/63 / 3 / 0.03 | 63/63 / 2 / 0.02 | 63/63 / 1 / 0.01 | 63/63 / 2 / 0.01 |
| Earned bosses | 126 | 126/126 | — | — | 63/63 / 4 / 0.07 | — | — | 63/63 / 2 / 0.02 |
| Calibrated balanced | 189 | 170/189 | 60/63 / 8.0 / 0.12 | — | 55/63 / 8 / 0.45 | — | — | 55/63 / 5 / 0.45 |
| Calibrated aggressive subset | 81 | 62/81 | 27/27 / 8 / 0.07 | — | 18/27 / 7.5 / 0.56 | — | — | 17/27 / 4 / 0.59 |

| Class / branch | Normalized balanced | Normalized aggressive | Earned | Cal. early 30 | Cal. mid 120 | Cal. end 250 | Cal. aggressive |
|---|---:|---:|---:|---|---|---|---:|
| assassin / bleed | 25/30 | 15/18 | 6/6 | 3/3 / 8 / 0.09 | 0/3 / — / 1.01 | 1/3 / 7 / 0.95 | 3/9 |
| assassin / poison | 25/30 | 15/18 | 6/6 | 3/3 / 5 / 0.05 | 3/3 / 10 / 0.56 | 2/3 / 5.5 / 0.73 | 7/9 |
| assassin / execution | 28/30 | 18/18 | 6/6 | 3/3 / 12 / 0.12 | 3/3 / 5 / 0.20 | 3/3 / 4 / 0.13 | 9/9 |
| bishop / exorcism | 29/30 | 17/18 | 6/6 | 2/3 / 11.0 / 0.41 | 3/3 / 8 / 0.43 | 3/3 / 6 / 0.56 | — |
| bishop / healing | 29/30 | 18/18 | 6/6 | 3/3 / 9 / 0.12 | 3/3 / 9 / 0.42 | 3/3 / 5 / 0.35 | — |
| bishop / buffs | 27/30 | 17/18 | 6/6 | 3/3 / 11 / 0.11 | 3/3 / 7 / 0.37 | 3/3 / 6 / 0.53 | — |
| dragonkin / fire_dragon | 30/30 | 18/18 | 6/6 | 3/3 / 5 / 0.07 | 3/3 / 7 / 0.21 | 3/3 / 5 / 0.31 | — |
| dragonkin / ice_dragon | 30/30 | 18/18 | 6/6 | 3/3 / 7 / 0.01 | 3/3 / 11 / 0.19 | 3/3 / 7 / 0.11 | — |
| dragonkin / black_dragon | 30/30 | 18/18 | 6/6 | 3/3 / 7 / 0.06 | 3/3 / 11 / 0.62 | 3/3 / 7 / 0.50 | — |
| destroyer / fists | 30/30 | 18/18 | 6/6 | 3/3 / 6 / 0.08 | 3/3 / 4 / 0.10 | 3/3 / 3 / 0.09 | 9/9 |
| destroyer / greatsword | 30/30 | 18/18 | 6/6 | 3/3 / 9 / 0.11 | 3/3 / 7 / 0.48 | 2/3 / 6.0 / 0.72 | 9/9 |
| destroyer / wand_shield | 29/30 | 18/18 | 6/6 | 3/3 / 8 / 0.06 | 1/3 / 13 / 0.93 | 2/3 / 8.5 / 0.95 | 4/9 |
| elemental / darkness | 30/30 | 18/18 | 6/6 | 3/3 / 8 / 0.09 | 3/3 / 9 / 0.59 | 3/3 / 6 / 0.48 | 9/9 |
| elemental / water | 30/30 | 18/18 | 6/6 | 3/3 / 5 / 0.05 | 3/3 / 2 / 0.02 | 3/3 / 2 / 0.01 | 9/9 |
| elemental / earth | 30/30 | 16/18 | 6/6 | 3/3 / 10 / 0.03 | 0/3 / — / 1.00 | 0/3 / — / 1.01 | 3/9 |
| duelist / dual_swords | 28/30 | 17/18 | 6/6 | 3/3 / 11 / 0.15 | 3/3 / 4 / 0.11 | 3/3 / 3 / 0.07 | — |
| duelist / sword_shield | 27/30 | 17/18 | 6/6 | 2/3 / 13.5 / 0.43 | 3/3 / 12 / 0.58 | 3/3 / 7 / 0.53 | — |
| duelist / rapier | 29/30 | 18/18 | 6/6 | 3/3 / 9 / 0.03 | 3/3 / 7 / 0.13 | 3/3 / 4 / 0.18 | — |
| shaman / spirits | 29/30 | 18/18 | 6/6 | 3/3 / 7 / 0.06 | 3/3 / 8 / 0.48 | 3/3 / 5 / 0.35 | — |
| shaman / dark_gods | 30/30 | 18/18 | 6/6 | 3/3 / 4 / 0.02 | 3/3 / 9 / 0.55 | 3/3 / 6 / 0.50 | — |
| shaman / nature | 26/30 | 15/18 | 6/6 | 2/3 / 16.0 / 0.44 | 3/3 / 9 / 0.43 | 3/3 / 5 / 0.48 | — |

Late normalized and earned-anchor results saturate; do not identify fine-grained high-level deficits from their win rates. Calibrated data separates robust differences. Earth 3/9 vs sibling 9/9; bleed 4/9 vs higher-performing peers; wand+shield 6/9 vs siblings 9/9. Aggressive holdout 3/9,3/9,4/9 respectively; execution, water, darkness, fists and greatsword 9/9; poison 7/9. One-loss branches are insufficient evidence. No nerfs or global difficulty inflation. Resource pressure (unused energy per turn, no-affordable/no-useful turns) is captured per encounter in JSON; not primary adjustment criterion, due to role differences.

## Paired micro-adjustment decisions

| Candidate | Balanced before → after | Aggressive holdout before → after | Decision |
|---|---|---|---|
| Earth direct damage +4% | 3/9 → 4/9 (floor 250 seed47 gain) | 3/9 → 3/9; early mean turns 10 → 8.33, no lost wins | Apply |
| Wand+shield max HP +4% | 6/9 → 6/9, no lost wins | 4/9 → 6/9 (floor 120 and 250 seed151 gains) | Apply |
| Wand+shield direct damage +4% | 6/9 → 6/9 (gain mid, loss late) | not tested | Reject, paired loss |
| Bleed direct damage +4% | 4/9 → 4/9 | not tested | Reject, no win improvement |
| Bleed max HP +4% | 4/9 → 4/9 | 3/9 → 3/9 | Reject, no win improvement |

Bleed remains underpowered in this fixture; avoid an unsupported buff. A later paired pilot may test narrowly targeted bleed-scaling lifesteal or defense against the measured survival pressure without changing status mechanics today. Earth failure against phase deadlines still needs broader evidence; one gained win does not prove a full fix.

Change only configs/balance/classes.json and matching configs/balance/bundle.json fields: elemental.earth.damage_multiplier: 1.24 → 1.2646. Present direct-card formula applies the multiplier twice, ratio squared = 1.04007 (roughly +4.0% direct-multiplied component, not all status or flat damage). destroyer.wand_shield.max_hp_multiplier: 1.28 → 1.3312 = 1.04× final max HP before rounding. No other formulas, gear, loot, cards, resources, defense, or player saves altered. Source/bundle classes JSON deep equality verified.

## Reproduce

From a checkout of #15a before adjusting the config, Node 20+:

    TB_QA_OUT=/tmp/levels.json node tests/roadmap15-calibrate-levels.cjs
    TB_QA_OUT=/tmp/normal.json node tests/roadmap15-controlled-specializations.cjs
    TB_QA_PILOTS=aggressive TB_QA_SEEDS=29,71,131 TB_QA_OUT=/tmp/agg.json node tests/roadmap15-controlled-specializations.cjs
    TB_QA_MODE=earned TB_QA_STAGES=120,250 TB_QA_SEEDS=11,47,131 TB_QA_OUT=/tmp/earned.json node tests/roadmap15-controlled-specializations.cjs
    TB_QA_MODE=calibrated TB_QA_STAGES=30,120,250 TB_QA_SEEDS=11,47,131 TB_QA_OUT=/tmp/cal.json node tests/roadmap15-controlled-specializations.cjs
    TB_QA_MODE=calibrated TB_QA_STAGES=30,120,250 TB_QA_PILOTS=aggressive TB_QA_SEEDS=29,71,151 TB_QA_BUILDS=bleed,poison,execution,earth,water,darkness,wand_shield,fists,greatsword TB_QA_OUT=/tmp/holdout.json node tests/roadmap15-controlled-specializations.cjs

Use TB_QA_BUILDS to select probe branches; TB_QA_PROBE=bleed=1.2646,earth=1.2646,wand_shield=1.8560 for direct-damage probes or TB_QA_PROBE_FIELD=max_hp_multiplier TB_QA_PROBE=bleed=1.1648,wand_shield=1.3312 for HP probes. These only mutate the new in-memory config. For final config reruns omit probe options. Keep raw JSON outside repo. Fixed calibration snapshot tests/calibrated-levels.json.

## Final local verification

- final-63: 63 terminal, 59/63 wins, 0 fixture issues.
- final-candidates: 18 terminal, 10/18 wins, 0 fixture issues.
- final-holdout: 18 terminal, 9/18 wins, 0 fixture issues.
- 84 complete combat scenarios: 84 terminal, 83 wins, maximum 16 rounds. No assertion failure.
