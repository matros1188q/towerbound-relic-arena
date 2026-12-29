# Hearth Foley implementation plan
Goal: subtle original nonmusical room tone sourced only from procedural original foley, with no soundtrack change.
1. Test first in native Chromium: actual AudioContext, DOM stage, connected/visible gating, effect/master/mute/voice duck, hidden/suspended/exit, same-room redraw, stale decode. Assert native source start/stop and gain target; fail on missing module.
2. Render deterministic original fire/rain/combination/pet Foley offline, verify sample duration, peak/RMS, seam and no tonal soundtrack. Lazy cache at most 2 decoded loops, one active loop, one action source.
3. Implement scoped module: `attach(node, options)`, `detach(node)`, `weather(node,effect)`, `sync(ctx,data)` from existing RPG, `react(node,action)` solely real pet action. No AudioContext constructor or resume. No polling/repeated global mutation scanning.
4. Exact optional hooks after established motion attach/stopLife, weather, confirmed pet, and existing RPG voiceFactor calculation. No effects/settings/state changes.
5. Actual native game entry through Account->Refuge in Chromium/WebKit, actual interaction/mute/visibility/exit and original score/ambience status. Preserve existing stage/core/art; strict patches; no main. Provide separate quiet Foley sample, no claims of physical iPhone.
