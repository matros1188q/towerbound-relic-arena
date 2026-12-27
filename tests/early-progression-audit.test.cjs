'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {createEngine}=require('../rpg-rework-v2.js');
const balance=require('../configs/balance/bundle.json').configs;
function setup(cls='destroyer'){
 const e=createEngine(balance,{random:()=>.42});
 const id=e.createCharacter('Audit hero',cls).id;
 return {e,id,c:e.state.characters.find(x=>x.id===id)};
}
function level(e,c,n){
 const amount=Array.from({length:n-1},(_,i)=>e.requiredXp(i+1)).reduce((a,b)=>a+b,0)-c.xp;
 e.awardXp(c,amount);
 assert.equal(c.level,n);
}
function gear(id,slot){return{id,slot,type:'equipment',classId:'destroyer',rarity:'Обычная',stats:{attack:5},itemLevel:1};}
test('level-up preserves missing HP rather than absolute HP or fully healing',()=>{
 const {e,c}=setup();const old=e.maxHp(c);c.run.playerHp=old-33;
 level(e,c,2);assert.equal(c.run.playerHp,e.maxHp(c)-33);
 const hp=c.run.playerHp;e.awardXp(c,1);assert.equal(c.run.playerHp,hp);
 c.run.playerHp=0;level(e,c,3);assert.equal(c.run.playerHp,0);
});
test('equipment opens progressively; locked slot remains in bag and existing pieces survive auto equip',()=>{
 const {e,id,c}=setup();
 c.bag.push(gear('weapon','weapon'),gear('head','head'),gear('ring','ring'));
 level(e,c,2);
 assert.throws(()=>e.equipItem(id,'ring'),/уровне/);
 e.equipItem(id,'weapon');
 e.equipBest(id);assert.equal(c.gear.filter(Boolean).length,1);assert.ok(c.bag.find(x=>x.id==='head'));
 level(e,c,4);e.equipBest(id);assert.equal(c.gear.filter(Boolean).length,2);
 level(e,c,8);e.equipBest(id);assert.equal(c.gear.filter(Boolean).length,3);
 c.level=2;e.equipBest(id);assert.equal(c.gear.filter(Boolean).length,3);
});
test('specialization at level five; first talent at seven without changing late totals',()=>{
 const {e,id,c}=setup();
 level(e,c,4);assert.throws(()=>e.chooseBranch(id,'greatsword'),/уровне/);
 level(e,c,5);e.chooseBranch(id,'greatsword');assert.equal(c.branch,'greatsword');assert.equal(c.talentPoints,0);
 level(e,c,7);assert.equal(c.talentPoints,1);e.useTalentPoint(id,'test',1);
 level(e,c,10);assert.equal(c.talentPoints,1);assert.equal(c.branch,'greatsword');
 level(e,c,11);assert.equal(c.talentPoints,2);
});
test('ordinary floor one enemies apply real pressure; no extra raw/special/boss scaling',()=>{
 const {e,id}=setup();
 const normal={type:'normal',role:'normal'},base=e.getEnemyStats(id,1,{...normal,raw:true}),early=e.getEnemyStats(id,1,normal);
 assert.ok(early.damage>=base.damage*1.5);assert.ok(early.hp>base.hp);
 for(const type of ['elite','boss'])assert.deepEqual(e.getEnemyStats(id,1,{...normal,type}),e.getEnemyStats(id,1,{...normal,type,raw:true}));
 // Campaign pressure now tapers smoothly through floor 40, not a cliff after floor 10.
 const campaignBase=floor=>Math.round((15+floor*2)*(1+0.02*(floor-1))*balance.combat.turn_based.enemy_hp_multiplier);
 const floors=[10,11,20,30,40,41],ratios=floors.map(floor=>e.getEnemyStats(id,floor,normal).hp/campaignBase(floor));
 assert.ok(ratios[1]>1&&ratios[1]<ratios[0]+.03,'no sudden pressure cliff at floor 11');
 assert.ok(ratios.slice(1).every((ratio,i)=>ratio<=ratios[i]+.02),'pressure tapers, allowing integer rounding');
 assert.equal(e.getEnemyStats(id,41,normal).hp,campaignBase(41));
});
test('early poison tick is reduced, late poison unchanged; bishop healing scales and honors branch',()=>{
 const {e,c,id}=setup('bishop');const hp=e.maxHp(c);
 assert.ok(e.playerStatusDamage(c,2,4,0).tick<=Math.round(hp*.04));
 assert.equal(e.playerStatusDamage(c,11,4,0).tick,Math.round(hp*.06));
 assert.equal(e.playerStatusDamage(c,11,4,3).tick,Math.round(hp*.075));
 const initial=e.cardHealAmount(c,5);assert.ok(initial>=8);
 level(e,c,5);assert.ok(e.cardHealAmount(c,5)>initial);const before=e.cardHealAmount(c,5);
 e.chooseBranch(id,'healing');assert.ok(e.cardHealAmount(c,5)>before);
});
test('automatic reward equipment fills empty slots without replacing manual choices or protected items',()=>{
 const {e,id,c}=setup();level(e,c,2);
 c.bag.push(gear('manual','weapon'),gear('stronger','weapon'),gear('newchest','chest'));
 c.bag.find(x=>x.id==='stronger').stats.attack=500;
 e.equipItem(id,'manual');
 e.equipBest(id,{fillEmpty:true});assert.equal(c.gear[0].id,'manual');assert.equal(c.gear[1].id,'newchest');
 e.setItemLock(id,'manual',true);e.equipBest(id);assert.equal(c.gear[0].id,'manual');
});
