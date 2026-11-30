'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const cloud=read('towerbound-cloud.js');
for(const key of ['tb-rpg-v2','tb-endgame-v1','tb-social-v1']){
 assert.ok(cloud.includes("'"+key+"'"),'cloud snapshot allowlist includes '+key);
}
assert.match(cloud,/function queueSave\(\)\s*\{[\s\S]*?dirty=true;[\s\S]*?timer=setTimeout\(saveLoop/,'cloud queue marks local writes dirty and schedules a remote save');
const queue='window.TowerboundCloud?.queueSave?.()';
const progression=read('progression-24.js');
assert.ok(progression.includes('window.SaveManager.write(engine.state)'),'progression mutations use the canonical SaveManager');
const social=read('social-endgame.js');
assert.ok(social.includes('localStorage.setItem(K,JSON.stringify(data));'+queue),'social changes enqueue cloud persistence');
const endgame=read('endgame-systems.js');
assert.ok(endgame.includes('localStorage.setItem(KEY,JSON.stringify(data));'+queue),'endgame changes enqueue cloud persistence');
assert.ok(!endgame.includes('window.saveTowerboundRework?.()'),'obsolete undefined save hook is removed');
const page=read('index.html'),sw=read('service-worker.js');
for(const ref of ['utils.js?v=1','progression-24.js?v=18','social-endgame.js?v=12','endgame-systems.js?v=227','juice-pwa.js?v=4','towerbound-cloud.js?v=45','towerbound-online.js?v=2','combat-visuals.js?v=9','rpg-rework-ui.js?v=1211']){
 assert.ok(page.includes(ref),'HTML loads refreshed asset '+ref);
 assert.ok(sw.includes(ref),'service worker precaches refreshed asset '+ref);
}
assert.match(sw,/const CACHE = 'towerbound-v889';/,'service worker invalidates the previous app shell cache');
console.log('CLOUD SAVE INTEGRATION PASS: progression, social and endgame changes queue the cloud snapshot; runtime versions and PWA cache are aligned.');
