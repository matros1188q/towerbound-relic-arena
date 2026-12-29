# Hearth regression / endurance QA
Scope: isolated Chromium mobile viewport 440×956; actual renderer and synthetic account only. Production player/cloud requests blocked; no physical iPhone claim. 
## v1926 merged source
Hearth JS blob f11af5817fa7ba220c85390b91ac6586d1924a04.
Native activity workflow passed 375×812, 440×956 and 1280×720. Exactly one deliberate manual task write, zero automatic activity or house navigation writes; manual overrides, active hero and female fallback, pause/reduced-motion, populated/empty furniture state. 
93 house interactions, followed by actual exit: all intermediate checks passed, home/resource state unchanged, original sound played, unlocked private room with synthetic trust4, two den visits, active change and return, plan/zoom/preset and placement cancellations, actual visitor boundary. Post-GC heap 13,600,012→15,273,468 bytes, documents3→3, event listeners439→439, nodes3039→3055. Exit detached house: intervals0/timeouts0/IO0/MO0, sound attached=false, sources0/cache empty, homes0. Final raw harness asserted total save count without distinguishing existing global map navigation and stopped. Isolated actual baseline comparison v1924 and v1926 was identical: native data-pick 0→1, synthetic showMap helper 1→3, Account reentry stayed3, actual bottom-map3→5 (mapScreen and handleModernClick existing save). No house state/resource mutation or new write observed.
## True-clock v1926 endurance (partial due host reset)
Started 21:35:00.570 UTC. Six natural 90s boundaries verified in one page, with no Date override; at every boundary the actual native rendered hero IDs and auto fixture assignments matched production model. 
| Tick | UTC | post-GC heap bytes | Documents/listeners | Native room residents | Sound source |
|---|---|---:|---|---:|---:|
|1|21:36:08|13,791,792|3/440|1|1|
|2|21:37:38|13,956,648|3/440|2|1|
|3|21:39:08|13,531,172|3/440|3|1|
|4|21:40:38|14,496,784|3/440|2|1|
|5|21:42:08|14,571,708|3/440|1|1|
|6|21:43:38|14,295,712|3/440|2|1|
Two actual route/den/exit/reentry cycles; each house detached interval0/timeout0/IO0/MO0, baseline map external saves2 each, zero house writes. After six verified ticks, cloud transport disconnected, environment restarted and scratch reset; no completed 12-tick claim.
## v1927 rerun
Pinned commit e1bf8c8859e7d60c56d427fd8e34e52f7c016947. Rebuilt harness and exact runtime. No Date override. Actual local synthetic account, 12 natural boundaries, same page; external map writes separated and baseline stack verified. Runtime setup: restore.py fetches index-linked sources into site; pinned @sparticuz/chromium@158.0.1 extracted to runtime/browser/chromium; Playwright required. No main modifications.

## Final v1927 native endurance — PASS
18 minutes 20 seconds (1100 s) continuous true-clock Chromium page, 440×956; 12 natural consecutive 90s boundaries, 64 real touches, 3 intermediate exits/reentries and final exit. Every actual resident population and auto fixture assignment matched production model. Home saves 0, original home/resource data exact; 8 existing external map navigation saves (two each exit). JavaScript errors 0. One original fire-rain room sound source in each living-room sample. At every detach: house intervals/timeouts/IO/MO 0, sound attached=false and source/cache empty, home elements 0. 
Post-warm forced-GC JS heap 14,288,544–15,058,208 bytes, spread 769,664 bytes (0.77 MB); ending 14,786,704 bytes. JS listeners 441 throughout; Documents/Nodes 4/~3050 until third route/reentry, then stable 6/3500 on final three samples (browser document count is not interpreted as definitive no-leak proof). No unbounded growth or active house lifecycle residue observed in this run; not a claim for all devices or arbitrarily long sessions. Exact full log in v1927-native-prefix.log, including PASS terminal line. 
