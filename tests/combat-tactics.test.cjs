const assert=require('node:assert/strict');
const T=require('../combat-tactics.js');
const group=()=>[{index:0,type:'normal',role:'healer'},{index:1,type:'normal',role:'poison'},{index:2,type:'normal',role:'tank'}];

assert.ok(T.assign(group(),2).every(m=>!m.tactic),'first two floors stay simple');
assert.equal(T.assign(group(),3).find(m=>m.tactic==='guardian').role,'tank');
for(let stage=3;stage<60;stage++){
 const mobs=T.assign(group(),stage),count=mobs.filter(m=>m.tactic).length;
 assert.equal(count,stage>=30?2:1,'tactic count on floor '+stage);
 const again=JSON.stringify(mobs);T.assign(mobs,stage);assert.equal(JSON.stringify(mobs),again,'assignment is stable on resume');
}
assert.ok(T.assign([{index:0,type:'boss'},{index:1,type:'normal'}],10).every(m=>!m.tactic),'boss floors keep their own mechanics');

const guard={index:0,tactic:'guardian',hp:10},ally={index:1,hp:10};
assert.equal(T.damageTakenMultiplier(ally,[guard,ally]),.6);
assert.equal(T.damageTakenMultiplier(guard,[guard,ally]),1);
guard.hp=0;assert.equal(T.damageTakenMultiplier(ally,[guard,ally]),1);

const lord={index:0,tactic:'warlord',hp:10},soldier={index:1,hp:10,weak:0};
assert.equal(T.damageDealtMultiplier(soldier,[lord,soldier],{}),1.3);
lord.hp=0;assert.match(T.onDeath(lord,[lord,soldier]),/ослаблены/);assert.equal(soldier.weak,2);

const avenger={index:0,tactic:'avenger',hp:10};
assert.equal(T.damageDealtMultiplier(avenger,[avenger,{index:1,hp:0},{index:2,hp:0}],{}),1.6);
const axe={index:0,tactic:'executioner',hp:10};
assert.equal(T.damageDealtMultiplier(axe,[axe],{poisonStacks:1}),1.6);
assert.equal(T.damageDealtMultiplier(axe,[axe],{}),1);

const caller={index:0,tactic:'summoner',hp:10,turnsTaken:1};
assert.equal(T.willSummonNext(caller,[caller]),true);
assert.equal(T.shouldSummon({...caller,turnsTaken:2},[caller]),true);
assert.equal(T.shouldSummon({...caller,turnsTaken:2,summonsUsed:2},[caller]),false,'summons are capped');
const crowd=Array.from({length:6},(_,index)=>({index,type:'normal',role:'normal'}));
assert.equal(T.assign(crowd,6).find(m=>m.tactic).tactic,'avenger','a full group cannot get a summoner');
console.log('combat tactics checks: OK');
