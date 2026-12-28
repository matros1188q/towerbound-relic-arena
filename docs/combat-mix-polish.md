# Combat SFX direction, December 28
Changes are in the existing WebAudio mixer and accepted resolver dispatch only.
All 130 approved original PCM cues and speech/score assets remain unchanged.
No sound/music assets were generated, downloaded or purchased.

## Technical changes
- A normal accepted damage receipt uses its actual element; a critical receipt
  promotes the existing critical cue **instead of** the element transient.
  The existing per-class attack signature and enemy material reaction remain,
  quieter under the contact. No new combat outcomes, RNG or damage changes.
- An absorbed contact (block) is foreground; shield acquisition is quieter.
  Status effects, repeated damage and enemy reactions now share category
  cooldowns within a battle, rather than multiple unrelated key cooldowns.
- Four combat foreground sources, conservative decoded peak sum ≤0.76;
  low-priority stale tails can retire (8 ms, no new delayed callbacks), and
  critical supersedes a recent weaker contact. Real speech state ducks
  foreground to 34% and secondary bed to 22%. Existing noncombat mix unchanged.
- Track battle identity; clear old combat sources when a battle is replaced,
  exiting battle, hidden or muted. The UI sound preference continues to control
  the existing SFX gain. Reduced motion is independent of audio.
- Legacy oscillator fallback and existing music/voice routing are preserved.

## Evidence (local isolated fixtures)
All 130 released bank buffers decoded natively in Chromium: individual peak
0.306–0.737, finite, no failures. The same approved cues are played by new mixer.
Deterministic native OfflineAudioContext exact PCM comparisons, Chromium
and WebKit, at 24 kHz, effect bus only (no soundtrack or speech):
| Scenario | Peak before | Peak after | RMS before | RMS after | Starts before/after |
|---|---:|---:|---:|---:|---:|
| Normal | .389 | .348 | .0403 | .0363 | 3 / 3 |
| Critical | .600 | .550 | .0621 | .0721 | 4 / 3 |
| Block | .288 | .330 | .0365 | .0397 | 2 / 2 |
| Six mixed target cues | .393 | .336 | .0435 | .0376 | 14 / 4 |
| Critical with speech busy | .204 | .170 | .0211 | .0239 | 4 / 3 |
| Multi-target + priority stress | .635 | .613 | .0795 | .1002 | 17 / 6 |

Zero clipped samples in both baseline and candidate; no assertion that baseline
was clipping. These are isolated deterministic stress mixes, not a physical
iPhone recording. In the actual Chromium production UI, trusted taps accepted
normal, guaranteed-crit fixture, full shield absorption and six-target area
cards. Browser source start requests followed accepted resolver receipt by
approximately 0.2–5.7 ms in sampled runs; not a speaker latency measurement.
Native real-time effect-bus waves captured separately by an audio-thread
AudioWorklet; UI callback delivery timing is affected by headless renderer load and is unsuitable for exact peak comparison.

Reproduce:
- `node tests/combat-mix-policy.test.cjs`
- `node tests/aaa-gameplay-sfx.test.cjs`
- `node tests/aaa-character-voice.test.cjs`
- `node tests/aaa-character-voice-events.test.cjs`
- `node tests/aaa-lira-chat-web-audio.test.cjs`
- `node tests/integrated-gameplay-audio-native.cjs` (Playwright)
- `node tests/combat-mix-wave-native.cjs` (Playwright Chromium/WebKit)
- `TB_MIX_BASELINE=1 node tests/combat-mix-native.cjs` then
  `node tests/combat-mix-native.cjs` (trusted touch, local fixture)
- Optional `TB_AUDIO_OUT=artifacts/combat-mix` for waveform evidence.

The TowerBound audio/combat-feedback skills and game-feel, sound-design and
web audio reference guides were high-value for receipt anchoring, separate
event priorities and lifecycle cleanup. Native WebAudio/Playwright were
high-value for actual buffer and source-start evidence. No Sound plugin was
available; asset generation was neither needed nor authorized (no claimed
contribution). No physical device, real user account or production database.
