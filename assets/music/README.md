# TowerBound adaptive score

Ten original compositions, synthesized from authored note sequences and original instruments using mathematical waveforms and noise. No external samples, copied melodies, or third-party music recordings are included. Reproduce the tracks using tools/compose-adaptive-score.py (Python, NumPy, SciPy, FFmpeg).

The web player lazily decodes tracks on actual screen/battle changes, keeps a two-buffer cache, and crossfades while respecting the existing music volume, device audio activation, page visibility and voice ducking. The MP3s are not part of the service worker install precache.
