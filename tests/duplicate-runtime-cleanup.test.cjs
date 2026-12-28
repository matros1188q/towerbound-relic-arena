'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const root=path.resolve(__dirname,'..');
const ui=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8');
const engine=fs.readFileSync(path.join(root,'rpg-rework-v2.js'),'utf8');
for(const [name,source,pattern] of [
 ['toggle-mute',ui,/case "toggle-mute":/g],
 ['QA chooseBestRunModifier',ui,/^\s*chooseBestRunModifier:\s*\(/gm],
 ['QA confirmDeath',ui,/^\s*confirmDeath:\s*\(/gm],
 ['combat stats speed',engine,/speed:1\+talent\.attackSpeed\+gear\.attackSpeed\+sets\.attackSpeed,/g],
])test(name+' has exactly one definition',()=>assert.equal([...source.matchAll(pattern)].length,1));
