'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const C=require('../living-tower-combat-rules.js'),{createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const ctx={};ctx.window=ctx;vm.runInNewContext(fs.readFileSync(require.resolve('../tower-expedition-map.js'),'utf8'),ctx);const A=ctx.TowerboundExpeditionMap;
const config=JSON.parse(JSON.stringify(balance)),floor=173;
const E=createEngine(config,{random:()=>.25,now:()=>1700000000000});E.createCharacter('Trial fixture','assassin');const c=E.state.characters[0];c.progress.currentStage=floor;c.progress.highestEver=floor-1;c.run.active=true;E.beginStage(c.id,floor);
let map;
for(let i=0;i<500;i++){const m=A.createMap(floor,'trial-'+i),danger=m.nodes.filter(x=>x.routeId==='danger');if(danger.some(n=>['battle','elite'].includes(n.type))){map=m;break;}}
assert(map);A.enableLiving(map);c.run.expeditionMap=map;assert(C.ensure(map));assert(C.selectOath(map,'potionless',{firstClear:true}));
let count=0,goalReceipt;
while(!map.completed){
 const n=A.availableNodes(map).find(x=>x.routeId==='danger')||A.availableNodes(map)[0];assert(n);A.selectNode(map,n.id);map.selectedRouteId='danger';
 if(['battle','elite','boss'].includes(n.type)){
  const final=n.type==='boss';const plan=E.setExpeditionEncounter(c.id,final?'elite':n.type==='elite'?'elite':'normal',final,false);
  const cx={mapSeed:map.seed,floor,nodeId:n.id,encounterIndex:plan.expeditionEncounterIndex,expedition:true,final,branchEligible:!final&&!!A.livingVictoryTarget(map,n),canBlock:false,canRescue:false};
  const flight=C.beginEncounter(map,n,cx);assert(flight);
  const outcome=E.finishEnemy(c.id,{targetIndex:0});const receipt=C.settleBattle(map,n,{...cx,won:true,stageComplete:!!outcome.stageComplete,firstClear:true,round:3,objectiveStats:{hpStart:1000,damageTaken:0,fullBlocks:2,potionUsed:false}});assert(receipt);count++;
  if(receipt.goalWon&&!goalReceipt&&!final){assert(A.recordLivingGoal(map,n.id,receipt));assert(!A.recordLivingGoal(map,n.id,receipt));goalReceipt=receipt;}
  if(final){map.boss.status='cleared';assert(outcome.stageComplete);}
 }
 if(n.type!=='boss')A.completeCurrentNode(map);
}
assert(count>=2);assert(goalReceipt);assert.equal(c.progress.highestEver,floor);
const oath=C.claimOath(map);assert(oath);const before={xp:c.xp,silver:c.silver};const reward=E.grantLivingOathReward(c.id,oath);assert(reward);assert.equal(c.xp-before.xp,reward.xp);assert.equal(c.silver-before.silver,reward.silver);
const snapshot=JSON.stringify(E.state);assert.equal(E.grantLivingOathReward(c.id,oath),null);assert.equal(C.claimOath(map),null);assert.equal(JSON.stringify(E.state),snapshot);
const resumed=createEngine(config,{state:JSON.parse(snapshot),random:()=>.25});assert.equal(resumed.grantLivingOathReward(c.id,oath),null);
console.log('Living trials integration: authoritative real floor clear, diverse goal branch, oath reward exactly once (including restored state).');
