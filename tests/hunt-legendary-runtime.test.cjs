'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const engine=saved=>createEngine(structuredClone(balance),{state:saved,random:()=>.25,now:()=>1700000000000});
const floors=[7,27,67,117,177];
function fixture(floor,id='hero-1'){
 const e=engine();e.createCharacter('Tester','assassin');const c=e.state.characters[0];c.id=id;c.progress.highestEver=floor-1;c.progress.currentStage=floor;
 e.beginStage(c.id,floor);c.run.id='run-1';c.run.stage.expeditionRoute='standard';
 c.run.expeditionMap={seed:'seed-'+floor,stage:floor,currentNodeId:'room',nodes:[{id:'room',type:'battle',status:'current'}]};
 return {e,c};
}
test('real hunt victory: legendary named trophy once, cores retained, no gear replacement, old save unlocks',()=>{
 for(let index=0;index<floors.length;index++){
  let actual;
  for(let i=0;i<100&&!actual;i++){const f=fixture(floors[index],'hunt-'+i);const stage=f.e.setExpeditionEncounter(f.c.id,'normal',false,false);if(stage.mobs[0].trailHuntId)actual=f;}
  assert.ok(actual);const {e,c}=actual;
  const before=structuredClone(c.gear),loot=e.finishEnemy(c.id,{targetIndex:0});assert.equal(loot.pursuitReward.quantity,5);const item=loot.pursuitReward.legendaryTrophy;assert.equal(item.rarity,'Легендарная');assert.ok(item.name);assert.ok(item.description);
  assert.equal(e.familiarOffer(c.id).huntGear.items.length,1);assert.equal(e.familiarOffer(c.id).huntGear.items[0].itemId,item.itemId);
  assert.equal(c.gear.filter(Boolean).length,before.filter(Boolean).length);assert.throws(()=>e.finishEnemy(c.id,{targetIndex:0}));
  // An existing v1670 receipt lacking an itemId still owns exactly the same item.
  delete c.towerTrail.trophies[0].itemId;
  const r=engine(structuredClone(e.state)),u=r.state.characters[0];assert.equal(r.familiarOffer(u.id).huntGear.items[0].itemId,item.itemId);
  r.chooseHuntTrophy(u.id,item.itemId);assert.equal(r.familiarOffer(u.id).huntGear.selected,item.itemId);
 }
});
test('only collected trophies, exactly one active; old battle, duplicate opening, reload, daily excluded',()=>{
 const {e,c}=fixture(200);assert.throws(()=>e.chooseHuntTrophy(c.id,'legendary-hunt-silver-fang'));
 e.familiarOffer(c.id);c.towerTrail.trophies=floors.map((floor,i)=>({id:'hunt-'+i,floor,name:'old trophy',reward:'5 ядер монстра'}));
 const items=e.familiarOffer(c.id).huntGear.items;assert.equal(items.length,5);assert.equal(new Set(items.map(x=>x.effect)).size,5);
 for(const item of items){
  delete c.run.stage.huntTrophyV1;c.run.id+='-next';c.run.playerHp=1;e.chooseHuntTrophy(c.id,item.itemId);
  const rec=e.huntTrophyOpening(c.id);assert.equal(rec.effect,item.effect);assert.equal(e.huntTrophyOpening(c.id),null);
  if(item.effect==='heal')assert.equal(c.run.playerHp,1+Math.floor(e.maxHp(c)*.015));
  if(item.effect==='block')assert.equal(rec.amount,Math.min(40,Math.max(1,Math.floor(e.maxHp(c)*.02))));
  const reload=engine(structuredClone(e.state)),hero=reload.state.characters[0];assert.equal(reload.huntTrophyOpening(hero.id),null);assert.equal(reload.familiarOffer(hero.id).huntGear.selected,item.itemId);
 }
 delete c.run.stage.huntTrophyV1;c.run.stage.uiBattleSnapshot={old:true};assert.throws(()=>e.chooseHuntTrophy(c.id,null));assert.equal(e.huntTrophyOpening(c.id),null);
 delete c.run.stage.uiBattleSnapshot;delete c.run.stage.huntTrophyV1;c.run.dailyChallengeActive=true;assert.equal(e.huntTrophyOpening(c.id),null);
 c.run.dailyChallengeActive=false;c.run.stage.temporaryEncounterType='daily';assert.equal(e.huntTrophyOpening(c.id),null);
});
