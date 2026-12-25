'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
require('../tower-expedition-map.js');const A=globalThis.TowerboundExpeditionMap,R=require('../living-tower-combat-rules.js'),F=require('../tower-factions.js');
const {createEngine}=require('../rpg-rework-v2.js'),config=require('../configs/balance/bundle.json').configs;
function setup(floor=8){const e=createEngine(structuredClone(config),{random:()=>.22});e.createCharacter('Альянс','assassin');const c=e.state.characters[0];c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;c.run.stage=null;return {e,c};}
function mapAt(c,floor){c.progress.currentStage=floor;c.run.stage=null;const m=A.createMap(floor,'faction-test-'+floor,{bossEvery:10});A.enableLiving(m);R.ensure(m);c.run.expeditionMap=m;return m;}
function final(c,m,{route='standard',reflection=false,firstClear=true,receipt=true}={}){
 if(reflection)assert(A.setLivingWorld(m,'reflection'));
 let steps=0;while(!A.availableNodes(m).some(n=>n.id==='boss')){assert(++steps<12);const n=A.availableNodes(m).find(x=>x.routeId===route)||A.availableNodes(m)[0];assert(n);A.selectNode(m,n.id);A.completeCurrentNode(m);}
 const n=A.selectNode(m,'boss'),ctx={mapSeed:m.seed,floor:m.stage,nodeId:'boss',encounterIndex:3,expedition:true,final:true};
 if(receipt){assert(R.beginEncounter(m,n,ctx));assert(R.settleBattle(m,n,{...ctx,won:true,stageComplete:true,round:2,firstClear,objectiveStats:{potionUsed:false,damageTaken:0,hpStart:100,cardsPlayed:3}}));}
 n.status='cleared';m.completed=true;c.progress.highestEver=m.stage;c.progress.currentStage=m.stage+1;c.run.stage=null;return F.settle(c,m);
}
for(const [id,route,reflection] of [['wardens','standard',false],['archivists','standard',true],['hunters','danger',false]]){
 test(id+' permanent alliance, authentic new floors, distinct bounded reward and title',()=>{
  let {c}=setup();const m=mapAt(c,8),wallet=c.silver,bag=structuredClone(c.bag),first=F.view(c,m);
  assert.equal(first.canJoin,true);assert.equal(first.factions.length,3);assert.equal(F.join(c,m,'forged'),false);
  assert.equal(F.join(c,m,id),true);assert.equal(F.join(c,m,id),false);assert.equal(F.join(c,m,'wardens'),false);
  const a=final(c,m,{route,reflection});assert(a);assert.equal(a.silver,0);
  assert.equal(F.settle(c,m),null);
  c=JSON.parse(JSON.stringify(c));const b=final(c,mapAt(c,9),{route,reflection});assert.equal(b.silver,80);
  const d=final(c,mapAt(c,10),{route,reflection});assert.equal(d.silver,300);
  const view=F.view(c,c.run.expeditionMap);assert.equal(view.alliance.rep,100);assert.equal(view.alliance.missions.every(t=>t.done),true);
  assert.equal(c.silver,wallet+380);assert.deepEqual(c.bag.slice(0,bag.length),bag);assert.equal(c.bag.length,bag.length+3);
  assert.equal(new Set(c.bag.map(x=>x.id)).size,c.bag.length);
  assert.deepEqual(c.bag.slice(bag.length).map(x=>[x.type,x.quantity]),F.FACTIONS[id].missions.map(t=>[t.type,t.quantity]));
  assert.equal(F.settle(c,c.run.expeditionMap),null);assert.equal(final(c,mapAt(c,11),{route,reflection}),null);
  assert.match(F.render(view),/100 \/ 100/);assert.doesNotMatch(F.render(view),/data-faction-join/);
 });
}
test('no reputation without genuine first-clear final receipt or on replay/temporary/invalid state',()=>{
 const {c}=setup(),m=mapAt(c,8);assert(F.join(c,m,'wardens'));const original=JSON.stringify(c.progression.towerFaction);
 assert.equal(final(c,m,{receipt:false}),null);assert.equal(JSON.stringify(c.progression.towerFaction),original);
 const n=mapAt(c,9);assert.equal(final(c,n,{firstClear:false}),null);
 const o=mapAt(c,10);c.run.stage={temporaryEncounterType:'training'};assert.equal(F.settle(c,o),null);
 c.run.stage=null;assert.equal(F.join(c,o,'hunters'),false);
 c.progression.towerFaction.counts.watch=99;assert.equal(F.view(c,o).invalid,true);assert.equal(F.settle(c,o),null);
 const late=setup(242).c;assert.equal(F.join(late,mapAt(late,242),'wardens'),false);
});
