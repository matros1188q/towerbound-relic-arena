# Russian Lira lip-sync correction

The prior generic Rhubarb phonetic recognizer was not Russian transcript-aware. Comparing four unchanged original voice lines with Russian MFA forced-alignment intervals showed only 8/21 bilabial closures, 0/26 broad /a/ vowel intervals and 5/23 rounded vowel intervals matched the prior cue class at the phoneme midpoint.

## New data and original-mouth rendering

- Montreal Forced Aligner 3.3.8 was run locally on Python 3.12 using the official Russian MFA acoustic model, dictionary and G2P v2.0.0. The models are CC BY 4.0: McAuliffe & Sonderegger, 2022. [Acoustic model](https://github.com/MontrealCorpusTools/mfa-models/releases/tag/acoustic-russian_mfa-v2.0.0), [dictionary](https://github.com/MontrealCorpusTools/mfa-models/releases/tag/dictionary-russian_mfa-v2.0.0), [G2P](https://github.com/MontrealCorpusTools/mfa-models/releases/tag/g2p-russian_mfa-v2.0.0). Model binaries are development tools only, never shipped in game.
- Exact SHA256 of the downloaded model files: acoustic d685f792ffe03b04ad41346cf69f1ae8692af5165cca5f93155644cb5e0276df; dictionary 4e02fd6f9d7ce4103d521643ea130165641fc352457ef0b556e315bdfa5adbeb; G2P 90efc210ad62c0c1957e1181a32920ffb9b7bcea047db39a6795e7abcf3bec66.
- All 395 recording SHA256 hashes were matched; 7,613 word intervals, 36,751 phone intervals, no unknown phone labels in the final alignment. Russian MFA is still an approximate forced aligner, not manually verified phoneme ground truth. Local Vosk small Russian 0.22 (Apache-2.0) cross-checked specific ambiguous spoken numbers/letter and selected alignment-quality outliers; audio never sent externally.
- Ten compact mouth articulation families are mapped from IPA phones: closure /m,b,p/; wide /a/; separate narrow /i,ɨ/; round /o,u/ distinctions; others. Runtime samples cue at the actual audio clock on RAF; no smoothing across a bilabial closure. The 16 hash buckets remain lazy and marked `mfa-ru-v2`; stale approximate cue data is rejected. The original body and blink rig are unchanged.
- Lossless 960x304 WebP sprite atlas is sampled entirely from the four approved source portraits. Mouth opening exposes only real sampled dark cavity texture, not drawn white teeth. For laugh, neutral speaking lips are retargeted from the original smirk of the same character; flirt closes its own tiny painted opening. Idle source art stays unchanged. This remains a 2-D portrait animation, not a full 3-D face simulation.

## Local reproducibility (from repo root)
1. Install MFA 3.3.8 with Python 3.12 in a separate conda-forge environment. Prepare using `python tools/dev-toolkit/lira-mfa-prepare.py --corpus /tmp/lira-corpus --dictionary /path/russian_mfa.dict --missing-out /tmp/lira-missing.txt`.
2. `mfa g2p /tmp/lira-missing.txt /path/russian_mfa_g2p.zip /tmp/lira-g2p.dict --num_jobs 2`; rerun prepare with `--g2p-dictionary /tmp/lira-g2p.dict --subset-out /tmp/lira-subset.dict`.
3. `mfa align /tmp/lira-corpus /tmp/lira-subset.dict /path/russian_mfa.zip /tmp/lira-align --clean --num_jobs 4 --single_speaker`.
4. `python tools/dev-toolkit/lira-mfa-convert.py --align /tmp/lira-align --out /tmp/lira-cues --require-all`; copy only the sixteen validated `visemes-*.json` to `assets/voice/lira/`. Alignment evidence JSON is a dev diagnostic, not shipped.
5. `python tools/dev-toolkit/lira-mouth-atlas.py` with Pillow, SciPy, NumPy; verify original portrait hashes.
6. Run `node tests/lira-viseme-coverage.test.cjs`, `node tests/lira-phonetic.test.cjs`, and native browser regression with Chromium/Playwright.
