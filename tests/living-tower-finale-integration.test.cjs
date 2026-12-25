'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs,C=require('../living-tower-combat-rules.js');
const ctx={};ctx.window=ctx;vm.runInNewContext(fs.readFileSync(require.resolve('../tower-expedition-map.js'),'utf8'),ctx);vm.runInNewContext(fs.readFileSync(require.resolve('../living-tower-evolution.js'),'utf8'),ctx);
const A=ctx.TowerboundExpeditionMap,Evo=ctx.TowerboundLivingEvolution;
function fixture(floor){
 const engine=createEngine(JSON.parse(JSON.stringify(balance)),{random:()=>.25,now:()=>1700000000000});engine.createCharacter('Ritual fixture','assassin');const c=engine.state.characters[0];c.progress.currentStage=floor;c.progress.highestEver=floor-1;c.run.active=true;engine.beginStage(c.id,floor);
 let map,route;
 for(let i=0;i<250;i++){
  const m=A.createMap(floor,'ritual-qa-'+i),danger=m.nodes.filter(n=>n.routeId==='danger');if(danger.length>=3){map=m;route=danger;break;}
 }
 assert(map);A.enableLiving(map);C.ensure(map);c.run.expeditionMap=map;
 const profile=Evo.createProfile(),settle=n=>{A.selectNode(map,n.id);const battle=['battle','elite'].includes(n.type);if(battle){engine.setExpeditionEncounter(c.id,n.type==='elite'?'elite':'normal',false,false);engine.finishEnemy(c.id,{targetIndex:0});}
 A.completeCurrentNode(map);Evo.complete(map,n.id,profile,{outcome:battle?'battle_won':n.type==='event'?(n.eventKind==='seal_portal'?'portal_sealed':n.eventKind==='destroy_portal'?'portal_destroyed':'event_investigated'):'completed'});};
 // Traverse actual graph, with a real record from each world.
 while(!A.availableNodes(map).some(n=>n.type==='boss')){
  let options=A.availableNodes(map).filter(n=>n.routeId==='danger'&&!n.livingOrigin);
  if(map.living.world==='reflection')options=A.availableNodes(map).filter(n=>n.routeId==='danger'&&n.livingWorld==='reflection');
  let n=options.find(n=>['battle','elite','event'].includes(n.type))||options[0];if(!n)return null;settle(n);
  if(map.living.evolution.runes.real&&!map.living.evolution.runes.reflection&&map.living.world==='real')A.setLivingWorld(map,'reflection');
 }
 return {engine,c,map};
}
let f;for(const floor of [173,174,176,177,178,179]){const q=fixture(floor);if(q?.map.living.evolution.runes.real&&q.map.living.evolution.runes.reflection){f=q;break;}}
assert(f,'actual route produced two rune receipts');const {engine,c,map}=f, before={xp:c.xp,silver:c.silver,kills:c.stats.kills,boss:c.stats.boss_kills,hp:c.run.playerHp,maxHp:engine.maxHp(c),level:c.level,stage:map.stage};
assert.equal(typeof engine.livingRitualOffer,'function','engine exposes real ritual eligibility');
const offer=engine.livingRitualOffer(c.id);assert(offer,'two actual runes at eligible final gate');
const saved=JSON.stringify(engine.state);map.living.evolution.runes.reflection='forged';assert.equal(engine.livingRitualOffer(c.id),null);assert.equal(engine.completeLivingRitual(c.id),null);map.living.evolution.runes.reflection=JSON.parse(saved).characters[0].run.expeditionMap.living.evolution.runes.reflection;
const result=engine.completeLivingRitual(c.id);assert(result);assert.equal(c.progress.currentStage,before.stage+1);assert.equal(c.progress.highestEver,before.stage);assert.equal(c.stats.kills,before.kills);assert.equal(c.stats.boss_kills,before.boss);assert.equal(c.run.playerHp,Math.min(engine.maxHp(c),before.hp-offer.healthCost+(c.level>before.level?Math.max(0,engine.maxHp(c)-before.maxHp):0)),"ritual charges exactly the quoted health cost; level-up preserves the missing HP");assert.equal(c.xp-before.xp,result.xp);assert.equal(c.silver-before.silver,result.silver);assert.equal(map.boss.status,'cleared');assert.equal(map.completed,true);assert.equal(c.run.stage,null);
const once=JSON.stringify(engine.state);assert.equal(engine.completeLivingRitual(c.id),null);assert.equal(JSON.stringify(engine.state),once);
const resumed=createEngine(JSON.parse(JSON.stringify(balance)),{state:JSON.parse(once),random:()=>.25});assert.equal(resumed.completeLivingRitual(c.id),null);
for(const floor of [175,180,200,250]){const x=fixture(floor);if(x){assert.equal(x.engine.livingRitualOffer(x.c.id),null,'protected boss/checkpoint '+floor);assert.equal(x.engine.completeLivingRitual(x.c.id),null);}}
console.log('FINALE INTEGRATION PASS: two real rune receipts, unique nonkill reward and protected bosses');
// The quest's actual realm lock must not promise a forbidden switch.
const viewCtx={window:{}};vm.runInNewContext(fs.readFileSync(require.resolve('../living-tower-view.js'),'utf8'),viewCtx);
const qmap=A.createMap(173,'locked-message');A.enableLiving(qmap);A.setLivingWorld(qmap,'reflection');
const view=viewCtx.window.TowerboundLivingTowerView.render({map:qmap,current:qmap.start,choices:A.availableNodes(qmap),selected:null,portrait:'hero',background:'bg',location:'QA',route:[qmap.start],trials:{adventures:{realmLocked:true,notices:['Оковы отражения: завершить 2 комнаты']}},canSwitch:true});
assert(!view.includes('Можно вернуться в явь до выбора комнаты'),'locked quest must not promise a switch');
assert.match(view,/Оковы отражения/);
const gateView=viewCtx.window.TowerboundLivingTowerView.render({map:qmap,current:qmap.start,choices:[qmap.boss],selected:qmap.boss,portrait:'hero',background:'bg',location:'QA',route:[qmap.start],trials:{ritual:{healthCost:50}},canSwitch:true});
assert.match(gateView,/tb-lt-card-image boss-art/,'final gate uses an illustrated frame instead of a blank transparent emblem');
