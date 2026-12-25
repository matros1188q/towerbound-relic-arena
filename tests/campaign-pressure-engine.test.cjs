'use strict';
const assert=require('node:assert/strict');
const {createEngine}=require('../rpg-rework-v2.js');
const balance=require('../configs/balance/bundle.json').configs;
const engine=createEngine(structuredClone(balance),{random:()=>.25});
engine.createCharacter('QA','assassin');
const c=engine.state.characters[0],normal={type:'normal',role:'normal'},scope={...normal,modifierScope:'training'};
const stats=(floor,mob=normal,opts={})=>engine.getEnemyStats(c.id,floor,mob,opts);
const noPressure=floor=>stats(floor,scope);
for(let f=1;f<=250;f++){
 const ordinary=stats(f),base=noPressure(f);
 if(f<41){
  const taper=(41-f)/40,starter=Math.max(0,(11-f)/10);
  assert.equal(ordinary.hp,Math.round(base.hp*(1+Math.max(.45*starter,.40*taper))));
  assert.equal(ordinary.damage,Math.round(base.damage+Math.max(12*starter,13.5*taper)));
 }else{assert.equal(ordinary.hp,base.hp);assert.equal(ordinary.damage,base.damage);}
 if(f<250){
  const next=stats(f+1);assert.ok(next.hp>=ordinary.hp,'no HP cliff at floor '+f);
  assert.ok(next.damage>=ordinary.damage-1,'no damage cliff at floor '+f);
 }
 for(const type of ['elite','boss']){
  const mob={type,role:'normal'},a=stats(f,mob),b=stats(f,{...mob,modifierScope:'training'});
  assert.equal(a.hp,b.hp);assert.equal(a.damage,b.damage);
 }
}
for(const type of ['training','dailyBoss','guildRaid','tower']){
 c.run.stage={temporaryEncounterType:type};
 for(const f of [1,3,7,10,11,21]){
  const base=noPressure(f),current=stats(f),old=Math.max(0,(11-f)/10);
  assert.equal(current.hp,Math.round(base.hp*(1+.45*old)));
  assert.equal(current.damage,Math.round(base.damage+12*old));
 }
}
c.run.stage=null;
for(const f of [1,7,11,21]){
 c.run.dailyChallengeActive=true;const daily=stats(f);c.run.dailyChallengeActive=false;
 const baseline=noPressure(f),old=Math.max(0,(11-f)/10);
 assert.equal(daily.hp,Math.round(baseline.hp*(1+.45*old)));
 assert.equal(daily.damage,Math.round(baseline.damage+12*old));
 const living=stats(f,{...normal,trialHpMultiplier:1,trialDamageMultiplier:1});
 assert.deepEqual(living,stats(f),'ordinary Living Tower with neutral adventure multipliers receives pressure');
 const trial=c.run.pendingTrial={stage:f};const special=stats(f,{...normal,trialHpMultiplier:1.8,trialDamageMultiplier:1.35});delete c.run.pendingTrial;
 assert.equal(special.hp,Math.round(Math.round(baseline.hp*(1+.45*old))*1.8));
 assert.equal(special.damage,Math.round(Math.round(baseline.damage+12*old)*1.35));
}
console.log('PASS: all 250 floors, no early cliffs, ordinary campaigns with living effects included, late/boss/elite/temporary/daily and trial profiles preserved.');
