# Visual 210 phase 5 evidence gates
Before release: apply overlay on latest integrated P4 with `python apply-p5.py <path>`;
run `node --test tests/p5-contracts.cjs`, syntax checks of the three changed
legacy JS files, and native browser tests on Chromium and WebKit. Native 440×956,
440×770 and 375×812; reduced motion and standard. Do not claim physical phone.
Screens must be taken in actual app, not an isolated SVG preview.

| # | actual journey / assertion / screenshot |
|---|---|
| 201 | Select each of 7 authentic classes, enter fight, cast existing attack, capture real native rig canvas frames before/windup/strike/recovery; verify source bitmap does not merely shift. |
| 202 | Play actual owned epic *_x_bigaoe using sufficient energy, positive damage only. Capture real hero effect and final UI; zero damage / rejected card must not show cue. |
| 203 | Same native receipt; capture arena accent at impact; no actual arena asset or destruction altered. |
| 204 | Existing map at floor 1, 101, 250; show authentic current tier and actual record; no hidden dock or button targets. |
| 205 | Roster selected hero, creation female preview, stats hero: open actual full art with ⤢ button, Escape/close and focus restore; no profile change. |
| 206 | Seven classes × three branches × male/female: compare actual same-point joint pose and frames where real rigs available, distinguish branches; preserve hand/weapon attachment and boots. |
| 207 | Actual ordinary victory (reward and continue) and genuine player death (death confirmation remains); capture actual result. |
| 208 | Select actual talent, crafting, gear, lore, trophy and bag sections; capture original distinct illustration where section exists. |
| 209 | Same accepted epic attack, sequential native frames show hero and arena impact cue; fast battle and reduced motion skip enhancement. |
| 210 | Native roster → map; actual existing gate completes before noninteractive short intro, then map controls respond. Capture three frames; reduced motion must not show intro. |

Scope note: this implementation adds conservative joint direction to existing real
mesh rigs (not a new 2.5D asset creation pipeline); original vectors are intentionally
lightweight. Portrait animation is local illumination, not physical hair/cloth.
Arena accent is transient and cosmetic; no camera/engine/arena config manipulation.
These evidence items are planned gates, not purported captured screenshots.

## Native execution

The overlay installs `tests/p5-native.cjs`. Its fixture intercepts only the test
server's local UI script to seed genuine local engine objects and never changes
production. Browser inputs use the established native hit-tested harness.
Examples (set `TB_CAPTURE` to a separate directory for each run):

    TB_P5_MODE=rig TB_RIG_CLASS=assassin TB_RIG_BRANCH=bleed TB_RIG_GENDER=male TB_EVIDENCE=1 TB_BROWSER=chromium node tests/p5-native.cjs
    TB_P5_MODE=scenes TB_EVIDENCE=1 TB_BROWSER=chromium node tests/p5-native.cjs
    TB_P5_MODE=outcomes TB_EVIDENCE=1 TB_BROWSER=chromium node tests/p5-native.cjs

Run rig class matrix with 7 classes; branch and gender can each be supplied for
all 42 comparisons, using independent processes. Use same fixture on WebKit for
actual gates but harness screenshot report is Chromium by design. Contract checks
all 42 pose profiles; native rig harness samples real canvas frames and checks
distinct content hashes, plus native clips. No browser binaries or actual hero
art are present in the sparse local checkout, so the browser tests require a
complete fresh integration checkout and native CI/browser environment.

Screenshot / clip globs and captions:
- `201-*-idle.png`, `clips/201-*/**`: штатный боевой суставной риг до и во время атаки.
- `202-*-impact.png`, `clips/202-*/**`: сверхприём реальной эпической карты.
- `203-*-environment.png`: реакция арены на настоящий нанесённый урон.
- `204-floor-*.png`: Башня, текущий этаж и фактический рекорд.
- `205-roster-portrait.png`: живой портрет выбранного героя.
- `206-*-rig.json` + `clips/201-*/**`: фактические кадры и сравнение специализаций.
- `207-victory.png`, `207-defeat.png`: фактические результат и поражение.
- `208-*.png`: оригинальное оформление разделов.
- `209-*-recovery.png`, same native attack clips: восстановление после эффектов.
- `210-tower-entry.png`, `clips/210-tower-intro/**`: открытие Башни.
