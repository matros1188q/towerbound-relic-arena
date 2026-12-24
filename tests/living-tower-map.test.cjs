'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const ctx={};ctx.window=ctx;vm.runInNewContext(fs.readFileSync(require.resolve('../tower-expedition-map.js'),'utf8'),ctx);
const A=ctx.TowerboundExpeditionMap;
assert.equal(typeof A.enableLiving,'function','living API exported');
const clone=x=>JSON.parse(JSON.stringify(x));
for(let stage=1;stage<=250;stage++){
 const base=A.createMap(stage,'living-'+stage,{secretFloorAvailable:true}),raw=clone(base);
 assert(A.enableLiving(base));assert.equal(A.enableLiving(base),false);
 const normal=A.availableNodes(base);assert.equal(normal.length,3);
 assert(A.setLivingWorld(base,'reflection'));
 const mirror=A.availableNodes(base);assert.equal(mirror.length,3);assert(mirror.every(n=>n.livingWorld==='reflection'));
 assert(mirror.every(n=>n.livingOrigin&&raw.nodes.some(x=>x.id===n.livingOrigin)));
 assert.equal(A.setLivingWorld(base,'invalid'),false);
 assert.throws(()=>A.selectNode(base,normal[0].id),/недоступна/);
 let map=clone(base),visits=0,seen=new Set();
 while(!map.completed&&visits<12){
  const choices=A.availableNodes(map);assert(choices.length,'must always reach another room');
  const n=choices.find(n=>n.routeId==='danger')||choices[0];assert(!seen.has(n.id));seen.add(n.id);
  A.selectNode(map,n.id);assert.equal(A.setLivingWorld(map,'real'),false,'cannot switch while a room is unresolved');
  if(n.type!=='boss'){A.completeCurrentNode(map);A.setLivingWorld(map,visits%2?'real':'reflection');}
  map=clone(map);visits++;
 }
 assert(map.completed);assert.equal(map.currentNodeId,'boss');assert(visits<=10);
 assert.equal(A.setLivingWorld(map,'real'),false);
}
const map=A.createMap(173,'fast-win-check');A.enableLiving(map);
const source=map.nodes.find(n=>n.routeId==='standard'&&n.type==='battle'&&n.next.some(id=>id!=='boss'))||map.nodes.find(n=>n.routeId==='danger'&&['battle','elite'].includes(n.type)&&n.next.some(id=>id!=='boss'));
const prev=[map.start,...map.nodes].find(n=>n.next.includes(source.id));map.currentNodeId=prev.id;prev.status='cleared';
A.selectNode(map,source.id);assert(A.livingVictoryTarget(map,source));assert.equal(A.recordLivingVictory(map,source.id,4),false);assert.equal(A.recordLivingVictory(map,source.id,3),true);assert.equal(A.recordLivingVictory(map,source.id,1),false);
A.completeCurrentNode(map);const fork=A.availableNodes(map).find(n=>n.livingVictory===true);assert(fork);assert.equal(fork.type,'cache');assert.equal(fork.routeId,source.routeId);assert.equal(fork.next.length>0,true);
const origin=A.getNode(map,fork.livingOrigin);assert.deepEqual(JSON.stringify(fork.next),JSON.stringify(origin.next));
A.selectNode(map,fork.id);A.completeCurrentNode(map);assert(!A.availableNodes(map).some(n=>n.id===origin.id),'replacement branch cannot return to original reward');
const old=A.createMap(37,'older');const first=A.availableNodes(old)[0];A.selectNode(old,first.id);assert.equal(A.enableLiving(old),false);assert.equal(old.living,undefined);A.completeCurrentNode(old);const oldIds=old.nodes.map(n=>n.id);assert(A.enableLiving(old));assert(oldIds.every(id=>A.getNode(old,id)));assert.equal(old.currentNodeId,first.id);assert(old.living.path.includes(first.id));assert.equal(old.version,4);
console.log('Living Tower: all 250 floors reach final, realm choice, migration, single-use optional victory fork and round-trip passed');
// Real engine integration: final gates remain the only stage-completing encounters,
// regardless of the realm and the new choice IDs.
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
function fixture(floor,seed){
 const E=createEngine(clone(balance),{random:()=>.25,now:()=>1700000000000});
 E.createCharacter('Living QA','assassin');const c=E.state.characters[0];c.level=52;c.progress.currentStage=floor;c.progress.highestEver=floor-1;c.run.active=true;
 E.beginStage(c.id,floor);const map=A.createMap(floor,seed,{secretFloorAvailable:true});A.enableLiving(map);c.run.expeditionMap=map;return{E,c,map};
}
for(const floor of [1,17,50,100,173,250]){
 const {E,c,map}=fixture(floor,'engine-living-'+floor);let visits=0;
 while(!map.completed&&visits<12){
  if(visits%2===0)A.setLivingWorld(map,'reflection');else A.setLivingWorld(map,'real');
  const choices=A.availableNodes(map),chosen=choices.find(n=>n.routeId==='standard')||choices[0];assert(chosen);
  A.selectNode(map,chosen.id);
  if(chosen.type==='boss'){
   const stage=E.setExpeditionEncounter(c.id,floor%10===0?'boss':'elite',true,floor%10===0);
   assert.equal(stage.expeditionFinal,true);assert.equal(stage.stage,floor);
   const finish=E.finishEnemy(c.id,{targetIndex:0});assert.equal(finish.stageComplete,true);assert.equal(c.progress.highestEver,floor);
  }else{
   if(['battle','elite'].includes(chosen.type)){const stage=E.setExpeditionEncounter(c.id,chosen.type==='elite'?'elite':'normal',false,false);assert.equal(stage.expeditionFinal,false);const finish=E.finishEnemy(c.id,{targetIndex:0});assert.equal(finish.stageComplete,false);assert.equal(finish.encounterComplete,true);assert.equal(c.progress.currentStage,floor);}
   A.completeCurrentNode(map);
  }
  visits++;
 }
 assert(map.completed);assert(visits<=10);
}
// Secret eligibility remains bound to the real parent, never a reflected copy.
const secret=A.createMap(17,'living-secret',{secretFloorAvailable:true});A.enableLiving(secret);
const secretNode=secret.nodes.find(n=>n.secretFloor),parent=A.getNode(secret,secretNode.secretFrom);
secret.currentNodeId=parent.id;parent.status='cleared';assert(A.availableNodes(secret).some(n=>n.id===secretNode.id));
const reflectedParent=A.getNode(secret,'mirror-'+parent.id);secret.currentNodeId=reflectedParent.id;reflectedParent.status='cleared';assert(!A.availableNodes(secret).some(n=>n.id===secretNode.id));
console.log('Living Tower engine: real floors 1/17/50/100/173/250 complete only through original final gate; protected secret parent');
