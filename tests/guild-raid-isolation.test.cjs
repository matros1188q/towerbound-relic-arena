'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ui=fs.readFileSync('rpg-rework-ui.js','utf8');

const start=ui.slice(ui.indexOf('function startGuildRaid('),ui.indexOf('function finishGuildRaid('));
const finish=ui.slice(ui.indexOf('function finishGuildRaid('),ui.indexOf('function advancePastCompletedEvent('));
const save=ui.slice(ui.indexOf('function save('),ui.indexOf('function ',ui.indexOf('function save(')+12));
const discard=ui.slice(ui.indexOf('function discardTemporarySavedBattle('),ui.indexOf('function restoreSavedBattle('));
const restore=ui.slice(ui.indexOf('function restoreSavedBattle('),ui.indexOf('function ',ui.indexOf('function restoreSavedBattle(')+12));

assert.match(start,/if\(!canStartGuildRaid\(\)\)/,'guild raid cannot start over an active battle');
assert.match(start,/guildRaid=\{\.\.\.s,cards:\[\],damage:0,onFinish\}/,'guild raid owns an isolated temporary combat session');
assert.match(save,/if\([^)]*guildRaid\|\|dailyBossSession\|\|towerFloorSession\)return/,'temporary boss battles are never persisted as Tower run state');
assert.match(finish,/battle=null;guildRaid=null;restoreTemporaryCombat\(c,s\)/,'finishing a guild raid clears its battle and restores the original run');
assert.match(finish,/screen="map";save\(\);render\(\)/,'guild raid returns to the Tower map before the guild callback runs');
assert.match(discard,/combat\.guildRaid\|\|combat\.dailyBoss\|\|stage\.temporaryEncounterType==="guildRaid"/,'legacy temporary guild boss snapshots are rejected on restore');
assert.match(discard,/legacyGuildRaid/,'older guild boss snapshots without a marker are detected and discarded');

assert.match(restore,/if\(discardTemporarySavedBattle\(character\)\)return false;[\s\S]*?engine\.sanitizeActiveStage/,"temporary snapshots discarded before restore reconciliation");
assert.match(ui,/if\(discardTemporarySavedBattle\(active\)\)\{battle=null;postBattleSummary=null;\}[\s\S]*?const repaired=engine\.sanitizeActiveStage\(active\.id\)/,"boot isolation guard appears before engine settlement");
console.log('Guild raid isolation checks passed: temporary boss state cannot replace the normal Tower run.');
