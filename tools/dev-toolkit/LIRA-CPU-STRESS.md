# Lira v1906: independent 4× CPU stress review

Baseline 068ccaf5f3ae10ddb4125116e9092440643edf9a. Chromium 158, 440×956 mobile viewport, native in-game launcher and original WebAudio playback, CDP `Emulation.setCPUThrottlingRate`. The measurement hook calls the actual canvas `drawImage` and samples the audio clock immediately after the draw. Latency is audio cue boundary → observed full atlas draw (not screen scanout); missed intervals excluded from percentiles and counted separately. Intermediate geometric poses counted separately. 50ms was a target suggested by external review, not a universal physiological limit. No physical iPhone/Safari claim. Runs isolated, 1× and 4×; actual source recordings and 16 MFA buckets unmodified.

| Condition | Full cues | A closures | Short A ≤60ms | p50/p95/max ms | First relevant shape p50/p95/max ms | Observed >50ms | RAF Hz |
|---|---:|---:|---:|---|---|---:|---|
| v1906 1× | 255/259 | 21/21 | 9/9 | 24.89/37.68/47.52 | 14.39/25.75/45.27 | 0 | 59.1–60.3 |
| candidate 1× | 257/259 | 21/21 | 9/9 | 23.37/36.07/45.84 | 5.54/24.66/45.20 | 0 | 57.5–60.3 |
| v1906 4× | 139/259 | 13/21 | 4/9 | 63.84/136.72/163.69 | 46.95/107.04/163.69 | 98 | 14.1–19.5 |
| candidate 4× | 215/259 | 19/21 | 8/9 | 25.16/75.59/165.38 | 15.14/64.98/134.80 | 23 | 31.2–48 |

4× full body commits on candidate 17.5–24fps, versus pure row-slicing experiment 4.5–10 fps; normal 1× preserves ~24fps. Improvement substantial but 44 cues were not observed as their full shape, one max outlier is worse, and 50ms not achieved universally. Long original `lowhp` (10.49s alignment): 59/110→88/110 full; 6/8→7/8 A. Main page CDP slowdown may leave dedicated Worker on an independent CPU budget. This is representative of off-main-thread architecture, not a guarantee of worker speed on a thermally constrained phone.

## Scope

Only the Lira portrait renderer changes: exact same full-resolution body raster, no degraded texture. Skip static body pixels (25–33% of bounding rectangle), cache identical face patches, take fresh audio sample before final atlas draw, bounded atomic body rows when needed, optional adaptive Worker after sustained missed deadlines (not a one-off mount burst). Worker only receives original frame/warp coefficients and captured motion, returns completed body buffer; no audio, DOM, saves, other UI. Fallback on unsupported/blocked Worker is exact atomic slices; worker terminates on pause/hidden/low-effects/reduced/close/replacement. Blob URL revoked after ready/termination/error. No crossfade (would risk ghosting); no forced breathing interruption from click.

## Verification

- `node tests/aaa-lira-body-worker.test.cjs`: four profiles × four poses; independent v1906 reference arithmetic versus row slices exact bytes.
- `node tests/lira-live-portrait.test.cjs`, `node tests/lira-motion-quality.test.cjs`, `node tests/lira-phonetic.test.cjs`, `node tests/lira-mouth-atlas.test.cjs`, `node tests/lira-viseme-coverage.test.cjs`: preserved exact original checks.
- `CHROMIUM_PATH=/path/to/chromium LIRA_QA_OUT=/tmp/qa LIRA_RATES=1,4 node tests/lira-throttle.cjs`: actual recorded voice and atlas draw timestamps. `LIRA_MOODS=smirk LIRA_RATES=4 LIRA_NO_WORKER=unsupported` or `blocked` exercises fallback. Both native fallback tests 6/6 A and 3/3 short, 0 JS errors, no worker created. Normal created/terminated 1/1; 4× 4/4.
- `CHROMIUM_PATH=/path/to/chromium node tests/lira-worker-stale.cjs`: 4× actual worker output parity annoyed (426,764 bytes, mismatch0 twice) and flirt (480,340 bytes, mismatch0); controlled native document.hidden visibility handler, visible resume, low-effects, real reduced-motion media query, close all clean. Captured original Worker callback + exact cloned buffer deliberately delivered after real close (0→0 canvas, no state/audio change), and after actual new flirt with original voice playing: panel/canvas/image identity preserved, 786,432 pixel bytes unchanged, same status and exact MFA source, playback time 1.133095→1.133095. Final 4 created / 4 terminated. No stale DOM/voice.
- `CHROMIUM_PATH=/path/to/chromium node tests/lira-transition.cjs`: eight native touch transitions across four emotions under 1×/4× baseline. 0 source overlaps, 0 stale canvas, 0 new cue mismatch, cold portrait pop-in 1–2 sampled frames. No crossfade introduced.
- Production Pages HTTP 200, no CSP header/meta; actual public-origin Blob Worker echoed a message and terminated in Chromium through environment HTTPS proxy. No account login, secret, or user data involved. Browser proxy CA was trusted by curl; ephemeral browser probe required proxy TLS exception.

External review suggestions from Gemini (4× measurement) and Qwen (delayed callback) were useful; measured findings, not claims by those models. Runtime and tests remain local to Lira. No other game mechanics, assets, voices, layout or storage changed.
