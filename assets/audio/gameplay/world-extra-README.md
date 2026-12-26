# TowerBound: world and item Foley

Sixteen original sound effects, generated deterministically by `tools/generate-world-extra-audio.cjs`. No sampled or copied music, recorded sound, third-party model, or external service. Each clip combines distinct physically inspired sources (stone, wood, glass, metal modes, leather and cloth friction, broadband motion, chest pulse), with short stereo early reflections. Audio is nonmusical, normalized to restrained peaks, and packed in the established stereo 24 kHz µ-law byte format.

Reproduce assets with `node tools/generate-world-extra-audio.cjs assets/audio/gameplay`. Load `world-extra-1.js`, `world-extra-2.js`, and `world-extra-3.js` before the `aaa-gameplay-sfx.js` runtime. The banks append to `TowerboundGameplayPcm` and `TowerboundExtraSfx`, and do not replace any existing key.

- `portal-open`, `portal-seal`, `cache-open`, `secret-door`: world interaction.
- `equip`, `unequip`, `inventory-move`: successful inventory operations.
- `socket-insert`, `forge`, `enhance`: successful crafting receipts.
- `rarity-common`, `rarity-rare`, `rarity-epic`, `rarity-godlike`: distinct material-based reward tiers. Existing `legendary` remains untouched.
- `heartbeat-low`: restrained organic double thump, gate it to low health and current visible combat; `timer-tick`: dry mechanical timer pulse for only the final five seconds of a real PvP planning round.

The runtime should respect existing effect volume and voice ducking. No cue should replay on UI rendering, restored reward screens, or receipt failure. For loot, choose the highest rarity once per real reward receipt rather than overlaying all tiers.

Verification: `node tests/aaa-world-extra-sfx.test.cjs`; native browser harness: `node tests/aaa-world-extra-sfx-native.cjs` (Playwright installed Chromium + WebKit). All sixteen PCM waveforms tested for finite samples, peak, RMS, DC, smooth endpoints, unique digest, deterministic reproduction and µ-law fidelity. Real native `OfflineAudioContext` and trusted touch playback of representative cues tested in both Chromium and WebKit at 440×956; mute disposes active audio. This is native audio transport QA, not physical iPhone playback or live player state.
