# TowerBound: four original battle instrumentals

All melodic, harmonic, rhythmic and dynamic arrangement data are original in
`compose-combat-orchestra.py`. No preexisting music, recording, melody, stem,
sample loop or score has been reproduced. The only external audio is individual
recorded instrument notes/hits from Versilian Studios Chamber Orchestra 2,
Community Edition (CC0 1.0; license in VSCO-LICENSE.txt).
Project: https://versilian-studios.com/vsco-community/
Exact pinned source: https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e
226 individual samples have URLs and SHA-256 digests in samples.json.

In an isolated directory containing this README, samples.json and scripts:
1. Python 3, numpy, scipy, curl and ffmpeg with libmp3lame.
2. Run `python fetch-pinned-samples.py` (stores downloaded notes under this
   directory and adjacent menu-score/samples; never overwrites an already
   matching sample). Checksum verified.
3. `OMP_NUM_THREADS=2 OPENBLAS_NUM_THREADS=2 python compose-combat-orchestra.py`
4. `python qa-combat-score.py`

Four stereo MP3s (32 kHz, 128 kb/s), one minute or less each:
- mob-a, 132 BPM: accented cellos, strings, timpani/drums, heroic horn answer.
- mob-b, 138 BPM: different syncopated motif, cello/violin calls, tumba & snare.
- elite, 144 BPM: dangerous chromatic harmony, horn/trombone stabs and percussion.
- boss, 150 BPM: full brass-led arrangement, trumpet, gong, string counterpoint
  and rising sections with dramatic rest/reprise.
Four 8-bar sections vary dynamics and orchestration. Circular room tails and
smoothed cross-boundary samples maintain loop continuity. Six menu cues not
changed.
