'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const engine=(saved)=>createEngine(structuredClone(balance),{state:saved,random:()=>.25,now:()=>1700000000000});
function fixture(floor,id='hero-1'){
 const e=engine();e.createCharacter('Tester','assassin');const c=e.state.characters[0];c.id=id;c.progress.highestEver=floor-1;c.progress.currentStage=floor;
 e.beginStage(c.id,floor);c.run.id='run-1';c.run.stage.expeditionRoute='standard';
 c.run.expeditionMap={seed:'seed-'+floor,stage:floor,currentNodeId:'room',nodes:[{id:'room',type:'battle',status:'current'}]};
 return {e,c};
}
test('legacy/new saves: selection gating, deterministic opening heal, idempotent on reload',()=>{
 const {e,c}=fixture(1);assert.equal(c.towerTrail,undefined);assert.equal(e.familiarOffer(c.id).options.length,5);assert.throws(()=>e.chooseFamiliar(c.id,'raven'));e.state.account.familiarChest.owned.push('wolf');e.chooseFamiliar(c.id,'wolf');
 let result;
 for(let i=0;i<100&&!result;i++){c.run.id='run-'+i;c.run.playerHp=1;delete c.run.stage.familiarV1;result=e.familiarOpening(c.id);}
 assert.ok(result);assert.equal(result.amount,Math.floor(e.maxHp(c)*.05));assert.equal(c.run.playerHp,1+result.amount);
 const r=engine(structuredClone(e.state)),u=r.state.characters[0];assert.equal(r.familiarOpening(u.id),null);assert.equal(u.run.playerHp,c.run.playerHp);assert.equal(r.familiarOffer(u.id).selected,'wolf');
});
test('raven: no reroll on price previews/reload and only one paid non-X card discounted',()=>{
 const {e,c}=fixture(4);e.state.account.familiarChest.owned.push('raven');e.chooseFamiliar(c.id,'raven');e.familiarOpening(c.id);assert.equal(e.familiarPrice(c.id,2,true),false);assert.equal(e.familiarSpend(c.id,2,true),null);
 assert.equal(e.familiarSpend(c.id,0,false),null);let receipt;
 for(let i=0;i<200&&!receipt;i++){const prev=c.run.stage.familiarV1.attempts;const price=e.familiarPrice(c.id,2,false);for(let n=0;n<10;n++)assert.equal(e.familiarPrice(c.id,2,false),price);assert.equal(c.run.stage.familiarV1.attempts,prev);receipt=e.familiarSpend(c.id,2,false);assert.equal(!!receipt,price);}
 assert.equal(receipt.amount,2);const r=engine(structuredClone(e.state)),u=r.state.characters[0];assert.equal(r.familiarPrice(u.id,2,false),false);assert.equal(r.familiarSpend(u.id,2,false),null);
});
test('special encounters excluded; real defeat stores nemesis and one victory grants material and history',()=>{
 const {e,c}=fixture(3);e.setExpeditionEncounter(c.id,'normal',false,false);c.run.stage.trailKillerIndex=0;
 c.run.playerHp=0;e.confirmDeath(c.id);const n=e.familiarOffer(c.id).nemesis;assert.ok(n?.name);assert.equal(n.deathFloor,3);
 c.progress.highestEver=3;c.progress.currentStage=4;c.run.stage=null;e.beginStage(c.id,4);
 c.run.expeditionMap={seed:'new',stage:4,currentNodeId:'room',nodes:[{id:'room',type:'battle',status:'current'}]};
 let stage=e.setExpeditionEncounter(c.id,'normal',false,false);assert.equal(stage.mobs[0].trailNemesisId,n.id);
 const restored=engine(structuredClone(e.state)),u=restored.state.characters[0];
 const won=restored.finishEnemy(u.id,{targetIndex:0});assert.equal(won.pursuitReward.quantity,3);assert.equal(restored.familiarOffer(u.id).history.length,1);assert.throws(()=>restored.finishEnemy(u.id,{targetIndex:0}));
 assert.equal(restored.familiarOffer(u.id).nemesis.defeated,true);
});
test('rare hunt once, existing core economy, own collection and no duplicate on reload',()=>{
 let actual;
 for(let i=0;i<100&&!actual;i++){const f=fixture(7,'hunt-'+i);const stage=f.e.setExpeditionEncounter(f.c.id,'normal',false,false);if(stage.mobs[0].trailHuntId)actual=f;}
 assert.ok(actual);const {e,c}=actual;
 const victory=e.finishEnemy(c.id,{targetIndex:0});assert.equal(victory.pursuitReward.quantity,5);assert.equal(e.familiarOffer(c.id).trophies.length,1);
 const r=engine(structuredClone(e.state)),u=r.state.characters[0];assert.throws(()=>r.finishEnemy(u.id,{targetIndex:0}));
 u.run.stage=null;r.beginStage(u.id,7);u.run.expeditionMap={seed:'other',stage:7,currentNodeId:'room',nodes:[{id:'room',type:'battle',status:'current'}]};const next=r.setExpeditionEncounter(u.id,'normal',false,false);assert.equal(next.mobs[0].trailHuntId,undefined);
});
