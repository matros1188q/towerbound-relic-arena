'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const P=require('../pve-perspective.js');
const root=path.resolve(__dirname,'..');
for(const gender of ['male','female'])for(const cls of ['assassin','bishop','destroyer','dragonkin','duelist','elemental','shaman']){
 const art=P.rearArt({classId:cls,gender,branch:'specialization'});
 assert.match(art,new RegExp('assets/characters/rear/'+gender+'-'+cls+'\\.webp$'));
 assert(fs.existsSync(path.join(root,art)),'approved rear art exists');
 assert(P.active({classId:cls,gender},{stage:37},false));
 assert(!P.active({classId:cls,gender},{guildRaid:true},false));
 assert(!P.active({classId:cls,gender},{dailyBoss:true},false));
 assert(!P.active({classId:cls,gender},{towerFloor:true},false));
 assert(!P.active({classId:cls,gender},{stage:37},true));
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
console.log('Perspective art registry, ordinary PvE gating, stable enemy formation PASS');
