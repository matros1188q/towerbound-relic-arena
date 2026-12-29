# Lira dialogue motion pipeline

The approved four portrait JPGs and the original dialogue MP3s are unchanged. This is a local 2-D portrait rig, not full 3-D skeletal or photorealistic facial animation.

- Respiration has a slow, irregular cycle and a continuous, local displacement field across shoulders, rib cage and fitted clothing. Secondary clothing response is a bounded, damped spring integrated with small time steps.
- Original eyes and lips retain independently calibrated positions per mood. The mouth uses distinct articulation shapes and modest jaw motion, rather than scaling the portrait or inflating its painted lips.
- Rhubarb Lip Sync 1.14.0, phonetic recognizer, creates approximate time-aligned mouth cues from the **original** recordings. This recognizer is not a perfect Russian-language forced aligner. FFmpeg converts each unchanged MP3 to mono 16 kHz WAV for analysis; SHA256 must match the canonical/chat voice manifest.
- Runtime cues are keyed by exact recording id and hash, and sampled on the actual WebAudio or HTML media clock. A small SHA-prefix JSON bucket is fetched only once a matching dialogue starts playing. No cue data is loaded during game startup. A missing, stale or malformed bucket falls back to the existing PCM/media-clock animation without changing or delaying audio.
- Reduced motion, low-effects, hidden document and closed dialog stop the rig as before. Gameplay logic, save data and voice selection are unchanged.

## Rebuild / validation

With Python 3, FFmpeg and the pinned Rhubarb 1.14.0 executable available, from the repository root:

```sh
python tools/dev-toolkit/generate-lira-visemes.py --rhubarb /path/to/rhubarb --workers 4 --ref main
node tests/lira-viseme-coverage.test.cjs
node tests/lira-phonetic.test.cjs
node tests/lira-live-portrait.test.cjs
```

The generator reuses hash-matched shipped buckets and a local checkpoint, caps Rhubarb worker threads, and writes 16 compact JSON files. Run the native game regression with an installed Chromium/Playwright:

```sh
CHROMIUM_PATH=/path/to/chromium node tests/lira-live-portrait-browser.cjs
```

Viewport browser tests are not equivalent to a physical iPhone Safari test.