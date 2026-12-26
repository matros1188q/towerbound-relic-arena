# TowerBound: five living-floor soundscapes

Original procedural environmental Foley (not a soundtrack, no music composition,
no external recordings, no real-person voice). Rendered at 24 kHz stereo; 64 kbps
MP3 with encoder metadata for Safari/Chromium. Every file contains an 18-second
periodic design bracketed by 0.5-second guard audio at either end (19 seconds
total). The player only loops 0.5–18.5 s, and blends the last 45ms with the exact
preceding-start guard after decoding. This removes codec-boundary transients
without suppressing the actual sound at the seam. The source generator and
per-file decoded FFmpeg metrics/hashes are in this directory.

| Floors | Existing chapter | Environmental design |
| --- | --- | --- |
| 1–50 | Порог семи печатей | Stone hall air, swaying iron chains, sparse masonry |
| 51–100 | Пепельные владения | Dry hot gusts, sand and irregular ember crackle |
| 101–150 | Затонувший собор | Filtered water current, droplets, wet stone reflections |
| 151–200 | Кузни расколотого неба | Bellows, embers, muffled forge clangs and chains |
| 201–250 | Сердце бездны | Distant breath-like swells, dark air and sparse debris |

Render reproducibly with Python 3, NumPy/SciPy and FFmpeg/libmp3lame:
`OPENBLAS_NUM_THREADS=1 python assets/audio/ambience/render_ambience.py`.
No external sound assets are required. The source generator only produces
environmental noise layers, isolated non-musical impacts and reflections.

Integration: include `aaa-tower-ambience.js` before the RPG UI script. Create one
`TowerboundTowerAmbience.createPlayer(audioContext)` once the existing game
AudioContext is unlocked. Call `sync({floor,screen,prefs,voiceFactor,hidden})`
on existing audio/scene sync, even if music is disabled. Pass screen "map" or
"battle" only for actual exploration/combat, not login/character selection,
profile, shop, community overlays or PvP. Pass "" for other screens. No
ambient-specific animation frame, timers, save writes, or game state changes.
Respect explicit master/effects/sound settings and hidden state; pass active
voice factor from the existing speech mixer. The runtime does not preload the
five MP3s. It decodes selected chapter on demand, caches at most two buffers,
crossfades at most two sources (one active and one fading), and drops stale
requests on navigation. Master map gain = .26 × master × effects × voiceFactor;
battle ambience is about half that.

QA:
`node tests/aaa-tower-ambience.test.cjs` (data, hash, gain & chapter checks);
`node tests/aaa-tower-ambience-native.cjs both` (Playwright Chromium and WebKit
real AudioContext via trusted mobile tap, all five actual decoded clips,
loop seam continuity, fades, navigation races, mute, hidden, no page errors).
The native test defaults to standard installed Chromium if CHROMIUM_PATH is
not provided; on this cloud host set CHROMIUM_PATH=/tmp/chromium.
