'use strict';
// v1679 supersedes the old one-action ghost UI. Legacy engine privacy is still
// covered by roadmap57-pvp-runtime; the new live UI and server have dedicated tests.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),ui=fs.readFileSync(path.join(root,'arena-tournament-ui.js'),'utf8');
const controls=source.slice(source.indexOf(' function pvpDuelControls('),source.indexOf(' function pvpGhostConsentMarkup('));assert.match(controls,/open-pvp/);assert.doesNotMatch(controls,/pvp-fight|simulatePvpDuel/);assert.match(source,/activityScreen==="pvp"&&arenaTournamentUI\(\)/);assert.match(ui,/functions\.invoke\('towerbound-arena-v1'/);assert.match(ui,/opponent\.locked/);assert.doesNotMatch(ui,/opponent\.hand\[/);console.log('PASS new tournament entry supersedes legacy snapshot duel; hidden opponent hand');
