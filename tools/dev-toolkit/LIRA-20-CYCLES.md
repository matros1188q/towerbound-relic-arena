# Lira: 20 sequential animation quality passes

Baseline `9fbe876b803b7820bd587248dc7b4bdfd69af9e9` (TowerBound v1905, Lira v1903), isolated branch `lira-motion-20-pass-v1903`. Each accepted change has its own commit; the 20 improvements are runtime quality changes, not QA/build checkpoints. User-approved source portraits, four moods, costume, 395 original recordings, 16 MFA cue buckets, dialogue state and layout are unchanged. Test browser Chromium 158, emulated mobile viewports; not physical iPhone Safari. Controlled stress poses isolate geometry; original Russian speech was also played through the actual game launcher.

| # | Improvement | Observed baseline → result (four original portraits unless stated) |
|---|---|---|
| 1 | Eyelid timing independent of 24fps torso | 4–5 distinct blink phases → 12; full closure preserved, 24fps body |
| 2 | Correct overlapping face patches | Blink changed 42 smirk/18 laugh central mouth pixels → 0/0, other moods unchanged |
| 3 | Damped speech respiration | Rapid A/D changes: median breath velocity jump 0.774–1.181 → 0.052–0.057; 90th pct 0.841–1.235 → 0.220–0.223 |
| 4 | Asymmetric quiet breathing | inhale/exhale ~2.17/2.17s → ~1.75/2.33s + ~7 resting body frames; amplitude retained |
| 5 | Upper eyelid leads closure | Upper/lower travel 1:1 → ~2.13:1; native close-up review; no mouth ROI overwrite |
| 6 | Local micro-saccades | Static before blink → 30–84 changed pixels per eye, eight eyes; no whole-face movement |
| 7 | Texture-authentic common transitions | B→D max per-frame mouth RGB RMS 9.23–14.46 → 5.64–9.13; seven pairs, exact A/X |
| 8 | Respiratory effort follows original PCM | fixed D, quiet/loud residual difference ~0.002–0.008 → ~0.028–0.032; original D instances intensity 0–0.782 |
| 9 | Speech expiration phase | sustained phrase: exhale share 59–60% → ~78%, duration 2.33 → ~3.9s |
| 10 | Delayed shoulder girdle | zero phase lag → 200ms peak lag; 5963–7019 changed raster pixels in isolated field stress; peak .978 |
| 11 | Local cape-fold inertia | previously static local cape ROI → 2127–3462 changed pixels under isolated sway |
| 12 | Lower loose-lock inertia | previously static local lower hair ROI → 2148–2973 changed pixels; no face/hairline motion |
| 13 | Prefer speech pause for blink | controlled pause: 0–3/12 frames in pause → 12/12; wait bounded to 360ms |
| 14 | Reflex closure faster than reopening | observed 67/83ms → 50/100ms, full closure |
| 15 | Eight more substantial transition pairs | eligible exact corpus transition coverage 84.56% → 97.37%; D→G RMS 9.69–15.20 → 5.96–9.57; original 28 intermediate visible pixels/alpha exact |
| 16 | Local chin/jaw follow-through | A→D→A, unchanged exact lip keys; outside atlas jaw ROI RMS 0 → 1.02–14.67 → 0 |
| 17 | Subtle cheek shape follows spread | fixed D with ±.85 spread: local ROI RMS 0 → 0.25–1.21; no whole-face distortion |
| 18 | Rare bounded double blink | controlled random: one blink → two 383ms apart, then ordinary long interval (12% feature probability) |
| 19 | Approximate acoustic emergency fallback | 17 original clips: train9/holdout8. Native WebAudio 456 holdout points: 112→145 exact categories (24.6→31.8%); X 37/37, no guessed A. ~0.05ms/sample. Only when exact MFA missing; not accurate speech recognition. |
| 20 | Compact exact first-load mouth atlas | controlled full delay 950ms: audio-to-visible-mouth lag 491–510 → 7–16ms, then full quality. 65,356B temporary texture, min SSIM .99967 at 22×18 mobile mouth patch; A still exact. |

## Invariants and check commands

- `node tests/lira-motion-quality.test.cjs`: 395 recordings, **71,660** original cue boundaries/midpoints exactly matched v1903 (10,836 A/X, 22,762 short cue samples), no fallback on matching metadata. A/X level 0. New atlas hashes and local patch boundaries fixed.
- `node tests/lira-live-portrait.test.cjs`, `node tests/lira-phonetic.test.cjs`, `node tests/lira-mouth-atlas.test.cjs`, `node tests/lira-viseme-coverage.test.cjs` preserve prior assertions.
- `CHROMIUM_PATH=/path/to/chromium LIRA_QA_OUT=/path/to/recordings node tests/lira-live-portrait-browser.cjs` uses real game code, isolated local QA hero, native launcher and original audio-matched recorded lines. The primary 440×956 recording showed **21/21** required closures across four moods, 0 JS errors, exact card geometry, normal audio cancellation/close, reduced-motion 375×812. Additional 440×770 and 390×844 (two moods each): 14/14 required closures each, 0 JS errors. Longer sample 12.5s, not an invalid four-second excerpt. Native run `LIRA_EXTRA_VIEWPORTS=1` enables both sizes. All normal samples used exact phonetic cues, `voiceWasPCM:false`. Body cadence 24fps, RAF ~57–60fps on this Chromium host; no claim about physical phone.
- `python tools/dev-toolkit/lira-mouth-atlas.py --transitions --out assets/lira/mouth-transitions-v2.webp` and `--compact --out assets/lira/mouth-rig-preview-v1.webp`: reproducible from approved v1903 originals. New WebPs 248,074B and 65,356B; original atlas exact SHA256 unchanged. They load only during Lira dialogue; preview only if full texture slow, transition sheet after full quality.
- `python tools/dev-toolkit/lira-acoustic-fallback.py --root . --out /tmp/lira-acoustic-model.json`: fixed training/holdout IDs, no external model or voice synthesis. Native validation used actual original MP3 decoded by WebAudio. Exact cue lookup precedes fallback, always.
- No music, new voice, synthetic teeth, character redesign, save/mode/economy changes. Tested browser viewport and controlled timing, not human-perfect photorealistic facial animation.
