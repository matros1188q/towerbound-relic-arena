'use strict';
const assert=require('node:assert/strict'),D=require('../deep-build-combos.js'),cards=require('../cards-expansion.js').cards;
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const engine=createEngine(structuredClone(balance),{random:()=>.25});
assert.equal(Object.keys(D.BUILDS).length,21);
const actualBranches=Object.entries(balance.classes.classes).flatMap(([classId,cls])=>cls.branches.map(b=>[classId,b.id]));
for(const [classId,branch] of actualBranches){
 const r=D.BUILDS[branch];assert.equal(r.classId,classId);
 assert.ok(engine.RELICS_DATABASE[r.relic]);assert.equal(cards[r.first].classId,classId);assert.equal(cards[r.second].branchId,branch);
 const state={characterId:'hero',stage:20,round:2,cardBlock:10,actor:{type:'player'}},target={index:1,alive:true,hp:100,bleed:5,poison:5,burn:5,weak:5,vulnerable:5};
 const c={id:'hero',classId,branch,progress:{highestEver:50},towerTrail:{familiar:r.familiar},run:{active:true,id:"test",stage:{stage:20,familiarV1:{id:r.familiar,key:JSON.stringify(["hero","test",20,null,null]),opened:true}},playerHp:40},relics:[r.relic],gear:[{id:'main',type:'equipment',classId,slot:r.slot,refine:r.gearMode==='rune'?6:3},...(r.gearMode==='pair'?[{id:'pair',type:'equipment',classId,slot:r.pairedSlot}]:[])],deck:[{...cards[r.first],instanceId:'a'},{...cards[r.second],instanceId:'b'}]};
 assert.equal(D.requirements(c,r,state).ready,true,branch);
 assert.equal(D.requirements({...c,towerTrail:{familiar:'unknown'}},r).ready,false,branch);
 assert.equal(D.requirements({...c,gear:[]},r,state).ready,false,branch);
 if(r.gearMode==="rune"){
  const gemGear={...c.gear[0],refine:0,installedGems:[{level:1,stoneType:{class_id:classId,branch_id:branch}}]};
  assert.equal(D.requirements({...c,gear:[gemGear]},r,state).ready,true,branch+" matching stone alternative");
  assert.equal(D.requirements({...c,gear:[{...gemGear,installedGems:[{level:1,stoneType:{class_id:classId,branch_id:"wrong"}}]}]},r,state).ready,false);
 }
 if(r.gearMode==="pair")assert.equal(D.requirements({...c,gear:[c.gear[0]]},r,state).ready,false,branch+" both pieces required");

 assert.equal(D.requirements({...c,relics:[]},r,state).ready,false,branch);
 assert.equal(D.plan(c,c.deck[1],target,state),null,branch+' cannot skip first card');
 assert.equal(D.plan(c,c.deck[0],target,state).kind,'prime',branch);
 assert.equal(state.deepBuildV1,undefined,'preview cannot arm');
 assert(D.commit(c,c.deck[0],target,state),branch);
 const saved=JSON.parse(JSON.stringify(state)),plan=D.plan(c,c.deck[1],target,saved);
 assert.equal(plan.kind,'trigger',branch);
 assert.deepEqual(plan.effect,r.effect,branch);
 const effects={block:1},out=D.apply(c,c.deck[1],target,saved,effects);
 assert.deepEqual(out,plan);assert.equal(effects.block,1+(r.effect.block||0));
 assert.equal(saved.deepBuildV1.used,false,'preview cannot consume');
 assert(D.commit(c,c.deck[1],target,saved));assert.equal(saved.deepBuildV1.used,true);
 assert.equal(D.plan(c,c.deck[1],target,saved),null,'once per battle');
 assert.equal(D.plan(c,c.deck[1],target,{...state,round:3}),null,'cannot cross rounds');
 assert.equal(D.plan(c,c.deck[1],target,{...state,guildRaid:true}),null,'no guild');
 assert.equal(D.plan({...c,run:{...c.run,id:'another-run'}},c.deck[1],target,state),null,'stale familiar lock invalid');
 assert.equal(D.plan(c,c.deck[1],target,{...state,actor:{type:'enemy'}}),null,'no enemy turn');
 assert.equal(D.plan(c,{...c.deck[1],battleGenerated:true},target,state),null,'temporary cards cannot activate');
}
console.log('21 actual branch/card/relic recipes; pure preview, persistence, expired round, wrong gear/familiar/relic, once-only tests PASS');
