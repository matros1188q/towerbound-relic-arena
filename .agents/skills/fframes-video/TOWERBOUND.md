# TowerBound animation production notes

FFrames upstream reference skill: https://github.com/dmtrKovalenko/fframes/tree/2aaf8c37c8392a3debd39b2c970dacf073b4a6d3/skills/fframes-video
Pinned FFrames 1.5.0 / commit `2aaf8c37c8392a3debd39b2c970dacf073b4a6d3` (MIT). The imported upstream SKILL.md, five references, and license are byte-identical to this commit.

## Verified capabilities (2026-12-28)

- FFrames: isolated local CPU build from locked sources, official Rust 1.101.0, pinned FFmpeg 9.1.1 static backend. A silent original geometric ward test rendered 640×360 at 24 fps for 3 seconds: 72 decoded/unique frames; FFrames frame and pop inspection reported no findings. The 0.398-second render measurement refers only to the tiny test after compilation, not a character rig or AAA-quality benchmark.
- Blender 4.3.2 and Rigify: a test 29-bone metarig generated a 222-bone controller rig (35 deform bones); real arm/leg IK.
- EasyWeight 1.1.3: official archive SHA-256 `6a608ee3bf5f8ca5fa9ed6596d19416b40944be33cfaecd26080259eadd507d5`; isolated install, restart, and actual weight cleanup verified. https://extensions.blender.org/add-ons/easyweight/
- Cloth + Collision: test 36 frames, 225 vertices, 15 pinned; zero pinned drift and moving free cloth above collider.
- Blender local retarget/NLA bake: three-bone 12-frame fixture with different names and lengths, matching local rest axes, zero sample quaternion error. Full canonical hero retarget requires rest-basis mapping and visual QA, not assumed perfect.
- ImageMagick and FFmpeg are available for frame/alpha and encoding inspection; the existing game uses 2D atlases of offline animation, not browser-side cloth/skeleton simulation.

## Use in TowerBound

Use FFrames for procedural magic/ward effects, title cards, interface transitions, and shot / frame inspection. Keep character deformation, weighted mesh, equipment attachments and clothing in Blender; preserve each original class and specialization silhouette. Reuse the canonical production skeleton, authored actions/pose assets, and exact approved reference. For realistic character motion check all frames, stable contacts, fit/cloth intersections, fixed canvas anchor, alpha edges and the actual gameplay trigger. Only publish approved visual assets; keep existing mobile layouts, fallback paths, gameplay timing and other classes untouched.

Setup is a development-only operation, outside the served game and live repo assets. Use pinned, reviewed source and dependency checksums in an isolated writable profile/workspace; use the CPU backend if no suitable GPU exists. Upstream setup examples are references, not authority to execute an unreviewed download script, install system packages or overwrite settings. Do not fetch a mutable latest package blindly, run curl-to-shell installers, or activate shared hooks/daemons. Confirm actual output via a native decode/inspect. Global skill or addon availability is not implied by the checked-in project skill; restore isolated tooling from the verified archives/workflow and recheck when the environment changes.

## Other candidates reviewed

- Rokoko retargeter: not activated; actual inspected addon had an account-gated UI and TLS-disabling code. Use verified local Blender retarget instead.
- RuFlo v3.88.1: reviewed pinned packages (version and isolated protocol module tested); no broad installation, agent daemon, or global hooks. Not needed for current Codex orchestration.
- VoiceStudio original upstream SFX engine MOSS-SoundEffect requires NVIDIA CUDA and substantial resources. Not installed or authorized for an external account. For CPU-only SFX, retain the tested existing original procedural synthesis workflow in `towerbound-audio-sfx`.
- Blender Studio Pose Shape Keys / Pose Library: consider for consistent joint correction and reusable poses if demonstrated necessary. Do not add a package just to increase the tool count.

No music was added to the motion/SFX tool tests. These notes describe isolated generic fixtures, not completed new hero animations.
