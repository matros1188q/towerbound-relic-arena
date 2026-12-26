const assert=require('node:assert/strict');
const S=require('../aaa-score.js');
const names=new Set();
for(let i=1;i<=5;i++){
 const calm=S.scoreFor(i,'explore'),fight=S.scoreFor(i,'battle');
 assert(calm.bpm>=40&&calm.bpm<=100);assert(fight.bpm>calm.bpm);
 assert.notDeepEqual(calm.motif,fight.motif);assert.equal(calm.bars.length,8);
 names.add(calm.name); const events=S.planBar(calm,3); assert(events.some(e=>e.kind==='pad'));assert(events.some(e=>e.kind==='motif'));assert(events.every(e=>Number.isFinite(e.note)&&e.at>=0&&e.duration>0));
 assert(S.planBar(fight,3).some(e=>e.kind==='pulse'));
}
assert.equal(names.size,5);
assert.equal(S.chapterForFloor(1),1);assert.equal(S.chapterForFloor(50),1);assert.equal(S.chapterForFloor(51),2);assert.equal(S.chapterForFloor(250),5);
assert.equal(S.scoreFor(4,'boss').mode,'boss');
assert.equal(S.volume({music_enabled:false,volume_master:1,volume_music:1}),0);
assert.equal(S.volume({music_enabled:true,volume_master:.5,volume_music:.6}),.3);
for(const key of ['card','physical','crit','fire','ice','water','earth','poison','dark','light','lightning','arcane','bleed','block','heal','loot'])assert(S.effectFor(key).length>=2,key);
assert.notDeepEqual(S.effectFor('fire'),S.effectFor('ice'));
console.log('PASS five original chapter scores, distinct battle/boss layers and mixer');
