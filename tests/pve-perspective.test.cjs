'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const P=require('../pve-perspective.js');
const root=path.resolve(__dirname,'..');
for(const gender of ['male','female'])for(const cls of ['assassin','bishop','destroyer','dragonkin','duelist','elemental','shaman']){
 const art=P.rearArt({classId:cls,gender,branch:'specialization'});
 assert.match(art,new RegExp('assets/characters/rear/'+gender+'-'+cls+'\\.webp$'));
 assert(fs.existsSync(path.join(root,art)),'approved rear art exists');
 assert(P.active({classId:cls,gender},{stage:37},false));
 assert(P.active({classId:cls,gender},{guildRaid:true},false));
 assert(P.active({classId:cls,gender},{dailyBoss:true},false));
 assert(P.active({classId:cls,gender},{towerFloor:true},false));
 assert(P.active({classId:cls,gender},{stage:37},true));
}
assert.equal(Object.keys(P.APPROVED).length,14);
for(const k of ['hud-wing','hud-medallion','draw-deck','discard-deck'])assert(fs.existsSync(path.join(root,'assets/ui/pve-perspective-hud/'+k+'.webp')),'approved HUD asset '+k);
assert.equal(P.intentArt({type:'poison'}),'./assets/ui/visual210/symbols/poison.webp');
assert.equal(P.intentArt({type:'boss_bleed'}),'./assets/ui/visual210/symbols/blood.webp');
assert.match(P.intentArt({type:'shield_ally'}),/shield-ornate-dark/);
assert.match(P.intentArt({type:'heal'}),/effect-health/);
assert.match(P.intentArt({type:'attack'}),/axe/);
assert.match(P.intentArt({type:'summon_minion'}),/skull/);
assert.match(P.intentArt({type:'unknown'}),/arcane/);
assert.equal(P.rearArt({classId:'invalid',gender:'male'}),null);
const roster=[{index:4,type:'normal'},{index:2,type:'boss'},{index:5,type:'normal'}];
assert.deepEqual(P.formation(roster),{main:2,slots:{2:'main',4:'left',5:'right'},count:3});
assert.deepEqual(P.formation([{index:0,type:'normal'}]),{main:0,slots:{0:'main'},count:1});
assert.deepEqual(P.formation([{index:0,type:'normal'},{index:1,type:'elite'}]),{main:1,slots:{0:'right',1:'main'},count:2});
assert.ok(parseFloat(P.slotBox('main',3).height)>parseFloat(P.slotBox('left',3).height),'primary enemy is larger in a trio');
assert.ok(parseFloat(P.slotBox('main',3).height)>parseFloat(P.slotBox('right',3).height),'primary enemy is larger than both summons');
assert.equal(P.plateCenter(76,128,110),72,'right-shifted silhouette cannot push the bar outside the cell');
assert.equal(P.plateCenter(35,128,110),56,'left-shifted silhouette cannot push the bar into another cell');
assert.equal(P.plateCenter(64,128,110),64,'already centered HUD preserves approved alignment');
assert.equal(P.plateCenter(80,100,100),50,'full-width HUD centers even on a narrow hit cell');
assert.equal(P.slotBox('left-high',5).top,P.slotBox('right-high',5).top);
assert.equal(P.slotBox('left',5).top,P.slotBox('right',5).top);
for(let count=6;count<=12;count++){const f=P.formation(Array.from({length:count},(_,index)=>({index,type:'normal'}))),boxes=Object.values(f.slots).map(slot=>P.slotBox(slot,count));assert.equal(new Set(boxes.map(b=>b.left+'|'+b.top)).size,count,'unique slot for each actor at count '+count);}
console.log('Perspective art registry, approved ordinary and side encounter assets, stable enemy formation PASS');
