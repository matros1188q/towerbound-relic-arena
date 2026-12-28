'use strict';
// Run from repository root: node --test /tmp/roadmap5-routes.test.cjs
// Test-only VM executes production map + UI handlers + real engine;
// no browser globals, cloud saves, or live accounts are touched.
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const repo=process.env.TOWERBOUND_REPO||process.cwd();
require(path.join(repo,'tower-expedition-map.js'));
const API=globalThis.TowerboundExpeditionMap;
const {createEngine}=require(path.join(repo,'rpg-rework-v2.js'));
const configDir=path.join(repo,'configs/balance');
const balance=Object.fromEntries(fs.readdirSync(configDir).filter(x=>x.endsWith('.json')).map(x=>[x.slice(0,-5),JSON.parse(fs.readFileSync(path.join(configDir,x),'utf8'))]));
const source=fs.readFileSync(path.join(repo,'rpg-rework-ui.js'),'utf8');
const copy=x=>JSON.parse(JSON.stringify(x));
const rng=seed=>{let h=2166136261;for(const c of seed){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return ()=>{h=(Math.imul(h,1664525)+1013904223)|0;return(h>>>0)/4294967296;}};
const floorSeed=(stage,i)=>'roadmap5-floor-'+stage+'-seed-'+i;

function section(a,b){const start=source.indexOf('function '+a+'('),end=source.indexOf('function '+b+'(',start+9);assert.ok(start>=0&&end>start,a);return source.slice(start,end);}
const uiCode=[
 section('artPolishLabel','esc'),
 source.match(/const CHARACTER_ART_ROOT=[^;]+;/)[0],
 section('wardenArt','enemyPortrait'),
 source.match(/const DECK_MIN=\d+,DECK_MAX=\d+,DECK_SLOTS=\d+;/)[0],
 section('isBattleTemporaryCard','resetCardBattle'),
 section('canRemoveRunCard','campCardUpgrade'),
 source.slice(source.indexOf('const CHAPTER_ENVIRONMENTS='),source.indexOf('function chapterOpeningDraw(')),
 source.slice(source.indexOf('function completeLivingCurrentNode('),source.indexOf('// Preview selection is presentation-only.',source.indexOf('function completeLivingCurrentNode('))),
 section('portalChallengePlan','renderTrainingReturn'),
 section('pumpRewardFlow','showLevelUpModal'),
 source.slice(source.indexOf('const BLOCKADE_LABEL='),source.indexOf('function finishBlockade(')), // actual map eligibility helper
 section('completeMapEventStage','mapEventArtworkMarkup'),
 section('showMapEventOverlay','resolveMapEventChoice'),
 section('resolveMapEventChoice','showBonusRewardOverlay'), // includes trial helpers
 (source.includes('function isPendingPortalCombat(')?section('isPendingPortalCombat','beginStage'):section('showExpeditionMap','beginStage')), // actual map rendering, node action/selection
 section('eventTypeForStage','restoreLoginFormDraft'),
 source.slice(source.indexOf('function handleOverlayClick('),source.indexOf(' document.addEventListener("click",handleOverlayClick)'))
];
// Last block ends at overlay click registration rather than an arbitrary following function.
function fakeDOM(){
 const nodes=[];
 const hasClass=(n,sel)=>sel.split(',').some(s=>s.trim().startsWith('.')&&n.className.split(/\s+/).includes(s.trim().slice(1)));
 const document={
  createElement:()=>({className:'',dataset:{},innerHTML:'',isConnected:true,addEventListener(){},appendChild(){},querySelector(){return null},remove(){this.isConnected=false;const i=nodes.indexOf(this);if(i>=0)nodes.splice(i,1);}}),
  querySelector:(selector)=>nodes.find(x=>hasClass(x,selector))||null,
  getElementById:()=>({style:{setProperty(){}}}),
  body:{appendChild(n){nodes.push(n);},classList:{add(){},remove(){}}}
 };
 return {document,nodes};
}
function setup(stage,seed,cls='assassin'){
 const random=rng(seed);
 const engine=createEngine(copy(balance),{random,now:()=>1700000000000+stage});
 engine.createCharacter('Route audit',cls);
 const c=engine.state.characters[0];
 c.progress.highestEver=stage-1;c.progress.currentStage=stage;
 const plan=engine.beginStage(c.id,stage);
 assert.equal(plan.stage,stage);
 assert.equal(plan.boss,stage%balance.map.boss_every===0);
 assert.ok(plan.count>=1&&plan.mobs.length===plan.count);
 const map=API.createMap(stage,seed,{bossEvery:balance.map.boss_every,chapters:balance.chapters.chapters});
 c.run.expeditionMap=map;c.silver=100000;
 c.deck=[{id:'audit-strike',instanceId:'audit-card',name:'Strike',type:'attack',effects:{damage:10}}];
 c.hand=[];c.discard=[];c.exhaustPile=[];
 const {document,nodes}=fakeDOM();
 const errors=[],combat=[],completedEvents=[];
 const ctx=vm.createContext({
  window:{TowerboundExpeditionMap:API},document,engine,balance,
  selectedStage:stage,live:()=>c,screen:'map',battle:null,trainingSession:null,guildRaid:null,dailyBossSession:null,towerFloorSession:null,expeditionBattleStarting:false,pendingRewardReturn:new Map(),characterVoiceNpc(){},liraCraft(){},cardArtPath(){return ''},flushLevelUpNotice(){},playSfx(){},rewardVisual(){},captureRewardVisual(){},liraLoot(){},root:{contains:()=>false},
  notify:s=>errors.push(String(s)),save(){},render(){},logExpeditionEvent(){},
  esc:x=>String(x??''),gameRandom:random,mapEventArtworkMarkup(){return '<figure></figure>';},
  prepareBattleDeckForNewRun:()=>true,restoreSavedBattle:()=>false,beginStage(){combat.push({legacy:true,plan:engine.beginStage(c.id,stage)});},
  beginExpeditionBattle(plan){combat.push({legacy:false,plan});document.querySelector('.tb-map-event-overlay')?.remove();document.querySelector('.tb-expedition-overlay')?.remove();},
  collectDeckCards:()=>c.deck.map(card=>({card,key:card.instanceId})),
  campCardUpgrade:card=>({effects:{damage:card.effects.damage+3},description:'Upgraded'}),
  trialObjectiveOptions:()=>[{id:'swift'}],
  CARD_DATABASE:{'audit-rare':{id:'audit-rare',rarity:'rare',effects:{damage:10}}},
  advancePastCompletedEvent(){},showBonusRewardOverlay(){},console
 });
 vm.runInContext(uiCode.join('\n'),ctx,{filename:'real-ui-sections.js'});
 return{engine,c,map,ctx,document,nodes,combat,errors,completedEvents};
}
function fire(ctx,dataset){
 const target={dataset,closest:()=>null};
 ctx.handleOverlayClick({preventDefault(){},target:{closest:()=>target}});
}
function stablePaths(map){
 const visited=new Set(['start']);
 let paths=0,steps=0,branches=0;
 const walk=(state,trail)=>{
  assert.ok(trail.length<=9,'route exceeds max 8 events plus finish');
  const current=API.getNode(state,state.currentNodeId);
  if(current.id==='boss'){assert.ok(state.completed);assert.equal(API.availableNodes(state).length,0);paths++;return;}
  assert.equal(current.status,'cleared');
  const next=API.availableNodes(state);
  assert.ok(next.length,'route dead end: '+state.seed+' '+trail.join('>'));
  if(next.length>1)branches++;
  assert.equal(next.length,new Set(next.map(n=>n.id)).size);
  for(const candidate of next){
   const nextState=API.snapshot(state);
   assert.ok(!trail.includes(candidate.id),'route cycle');
   const node=API.selectNode(nextState,candidate.id);
   visited.add(node.id);steps++;
   assert.equal(node.status,'current');assert.ok(nextState.discovered.includes(node.id));
   for(const id of node.next)assert.ok(nextState.discovered.includes(id));
   if(node.id!=='boss')API.completeCurrentNode(nextState);
   // Verify completion survives serialization.
   walk(JSON.parse(JSON.stringify(nextState)),trail.concat(node.id));
  }
 };
 walk(map,[]);
 assert.equal(visited.size,map.nodes.length+2,'every node reachable before finish: '+map.seed);
 return {paths,steps,branches};
}
test('250 floors x 12 seed variants: every node reachable, every route and crossover reaches the finish after saves',()=>{
 const coverage={maps:0,paths:0,steps:0,branches:0,nodes:0},kinds={};
 for(let stage=1;stage<=250;stage++)for(let i=0;i<12;i++){
  const map=API.createMap(stage,floorSeed(stage,i),{eventCount:i%2?7:8,bossEvery:10,chapters:balance.chapters.chapters});
  const repeat=API.createMap(stage,floorSeed(stage,i),{eventCount:i%2?7:8,bossEvery:10,chapters:balance.chapters.chapters});
  assert.deepEqual(map,repeat);
  assert.equal(map.biome.chapterId,Math.ceil(stage/50));
  assert.equal(map.boss.type,'boss');
  assert.equal(map.boss.label,stage%10===0?'Хранитель этажа':'Финальное сражение');
  for(const n of map.nodes){
   assert.ok(n.next.length);
   for(const id of n.next)assert.ok(API.getNode(map,id).layer>n.layer);
   kinds[n.eventKind||n.type]=(kinds[n.eventKind||n.type]||0)+1;
  }
  const r=stablePaths(map);coverage.maps++;coverage.paths+=r.paths;coverage.steps+=r.steps;coverage.branches+=r.branches;coverage.nodes+=map.nodes.length;
 }
 for(const k of ['passage','rest','merchant','battle','elite','treasure','cache','healing','trap','seal_portal','destroy_portal'])assert.ok(kinds[k]>0,k);
 console.log('GRAPH AUDIT',JSON.stringify({coverage,kinds}));
});
test('250 floors x 3 lanes: real engine + actual UI node selection/interaction handlers, including all event kinds and both final battle types',()=>{
 const counts={runs:0,nodes:0,combat:0,boss:0,warden:0,finalElite:0,merchantSmall:0,merchantLarge:0,merchantLeave:0,merchantReject:0,claim:0,leave:0,restHeal:0,restForge:0,investigate:0,seal:0,destroy:0};
 for(let stage=1;stage<=250;stage++)for(const [laneIndex,lane] of ['swift','standard','danger'].entries()){
  const {engine,c,map,ctx,document,combat,errors}=setup(stage,floorSeed(stage,laneIndex),['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman'][stage%7]);
  // Use same lane until finish; graph test separately traverses every crossover.
  let steps=0;
  while(map.currentNodeId!=='boss'){
   const available=API.availableNodes(map),node=available.find(x=>x.routeId===lane)||available.find(x=>x.id==='boss');
   assert.ok(node,'available on '+stage+' '+lane);
   const beforeCombat=combat.length;
   ctx.selectExpeditionNode(node.id);counts.nodes++;steps++;
   assert.equal(map.currentNodeId,node.id);
   assert.ok(steps<=9);
   if(['battle','elite','boss'].includes(node.type)){
    assert.equal(combat.length,beforeCombat+1,stage+' '+lane+' '+errors.join(';'));
   }else if(node.type==='rest'){
    assert.ok(document.querySelector('.tb-rest-node-overlay'),errors.join(';'));
    if((stage+steps)%2){fire(ctx,{nodeRestForge:''});assert.ok(document.querySelector('.tb-rest-node-overlay').innerHTML.includes('data-node-rest-back'));if(c.deck[0].isUpgraded){fire(ctx,{nodeRestBack:''});fire(ctx,{nodeRestHeal:''});counts.restHeal++;}else{fire(ctx,{nodeUpgrade:'audit-card'});assert.equal(c.deck[0].isUpgraded,true);counts.restForge++;}}
    else{fire(ctx,{nodeRestHeal:''});counts.restHeal++;}
    assert.equal(node.status,'cleared');
   }else if(node.type==='passage'){assert.equal(node.status,'cleared');}
   else{
    const overlay=document.querySelector('.tb-map-event-overlay');assert.ok(overlay,'event overlay '+node.type);
    let choice;
    if(node.type==='treasure'||node.type==='cache'){choice=(stage+steps)%2?'claim':'leave';counts[choice]++;}
    else if(node.type==='merchant'){
     const choiceIndex=(stage+steps)%4;
     if(choiceIndex===0){choice='leave';counts.merchantLeave++;}
     else if(choiceIndex===1){c.run.playerHp=Math.floor(engine.maxHp(c)*.4);c.silver=100000;choice='merchant-small';counts.merchantSmall++;}
     else if(choiceIndex===2){c.run.playerHp=Math.floor(engine.maxHp(c)*.4);c.silver=100000;choice='merchant-large';counts.merchantLarge++;}
     else {c.run.playerHp=engine.maxHp(c);ctx.resolveExpeditionNodeAction('merchant-small');assert.equal(node.status,'current');assert.ok(document.querySelector('.tb-map-event-overlay'));c.run.playerHp=Math.floor(engine.maxHp(c)*.4);c.silver=0;ctx.resolveExpeditionNodeAction('merchant-large');assert.equal(node.status,'current');counts.merchantReject++;choice='leave';}
    }else if(node.type==='event'){
     if((stage+steps)%3===0){choice='leave';counts.leave++;}
     else if(node.eventKind==='seal_portal'){choice='seal-portal';counts.seal++;}
     else if(node.eventKind==='destroy_portal'){choice='destroy-portal';counts.destroy++;}
     else{choice='investigate';counts.investigate++;}
    }
    assert.ok(choice,'unhandled node '+node.type);
    ctx.resolveExpeditionNodeAction(choice);
    if(choice!=='destroy-portal'){
     assert.equal(node.status,'cleared','choice completed '+node.type+' '+choice+' '+stage+' '+lane+' '+errors.join(';'));
     assert.equal(document.querySelector('.tb-map-event-overlay').dataset.expeditionNodeState,'result');
     ctx.resolveExpeditionNodeAction('continue');
     assert.equal(document.querySelector('.tb-map-event-overlay'),null);
    }else assert.equal(combat.length,beforeCombat+1,stage+' '+lane+' '+errors.join(';'));
   }
   if(combat.length>beforeCombat){
    const plan=combat.at(-1).plan,final=node.id==='boss';counts.combat++;
    assert.equal(plan.expedition,true);assert.equal(plan.expeditionFinal,final);
    assert.equal(plan.mobs.length,1);
    const result=engine.finishEnemy(c.id,{targetIndex:0});
    assert.equal(result.encounterComplete,true);assert.equal(result.stageComplete,final);
    if(!final){assert.equal(c.progress.currentStage,stage);assert.ok(c.run.stage);API.completeCurrentNode(map);c.run.stage.uiBattleSnapshot=null;c.run.pendingChampion=null;ctx.renderExpeditionMap();}
    else{assert.equal(c.run.stage,null);assert.equal(c.progress.highestEver,stage);if(stage<250)assert.equal(c.progress.currentStage,stage+1);else assert.ok(c.progress.currentStage===250||c.progress.currentStage===1);if(stage%10===0){assert.equal(plan.boss,true);counts.boss++;}else if([5,15,25,35].includes(stage%50)){const wardenIndex=Math.floor((stage-1)/50)*4+Math.floor((stage%50-5)/10);assert.equal(plan.boss,true);assert.equal(plan.mobs[0].mobId,"warden-"+(20+wardenIndex));assert.equal(plan.mobs[0].type,"boss");counts.warden++;}else{assert.equal(plan.boss,false);counts.finalElite++;}}
   }
   if(node.id!=='boss'){assert.equal(node.status,'cleared');assert.ok(API.availableNodes(map).length);}
  }
  assert.equal(map.completed,true);counts.runs++;
 }
 for(const k of ['merchantSmall','merchantLarge','merchantLeave','merchantReject','restHeal','restForge','claim','leave','investigate','seal','destroy'])assert.ok(counts[k]>0,k);
 console.log('UI/ENGINE AUDIT',JSON.stringify(counts));
});
function findEvent(stage,kind){
 for(let i=0;i<100;i++){const m=API.createMap(stage,floorSeed(stage,i));const n=m.nodes.find(n=>n.type==='event'&&n.eventKind===kind);if(n)return{seed:m.seed,id:n.id,lane:n.routeId};}
 throw new Error('No matching event fixture');
}
test('regression: pending events must reopen after reload rather than be silently skipped',()=>{
 const defects=[];
 for(const kind of ['healing','trap','seal_portal','destroy_portal']){
  const stage=37,s=findEvent(stage,kind),{map,ctx,document}=setup(stage,s.seed);
  const target=API.getNode(map,s.id);for(const n of map.nodes.filter(n=>n.routeId===s.lane&&n.layer<=target.layer)){
   API.selectNode(map,n.id);if(n.id!==target.id)API.completeCurrentNode(map);
  }
  ctx.showExpeditionNodeOverlay(target);assert.ok(document.querySelector('.tb-map-event-overlay'));
  // Process reload: DOM evaporates, persisted map still contains current node.
  document.querySelector('.tb-map-event-overlay').remove();ctx.renderExpeditionMap();
  const restored=!!document.querySelector('.tb-map-event-overlay');
  if(!restored||API.availableNodes(map).length)defects.push({kind,seed:s.seed,id:s.id,available:API.availableNodes(map).map(n=>n.id)});
  if(restored){
   assert.throws(()=>API.selectNode(map,target.next[0]),/недоступна/i);
   const hp=ctx.engine.state.characters[0].run.playerHp,silver=ctx.engine.state.characters[0].silver;
   ctx.resolveExpeditionNodeAction('leave');
   assert.equal(target.status,'cleared');assert.ok(API.availableNodes(map).length);
   ctx.resolveExpeditionNodeAction('leave'); // stale repeated action safely ignored
   assert.equal(ctx.engine.state.characters[0].run.playerHp,hp);assert.equal(ctx.engine.state.characters[0].silver,silver);
  }
 }
 assert.deepEqual(defects,[],'unresolved route events lost after reload: '+JSON.stringify(defects));
});
test('regression: an active floor special-event banner opens a choice; it must not start a legacy bypass battle',()=>{
 const stage=37,{c,ctx,document,combat}=setup(stage,'special-event-37');
 c.run.mapEvents={37:'altar'};
 ctx.renderExpeditionMap();assert.ok(document.querySelector('.tb-expedition-overlay').innerHTML.includes('data-action="map-floor-event"'));
 ctx.showMapEventOverlay();
 assert.ok(document.querySelector('.tb-map-event-overlay'),'No special event modal; combat launch='+JSON.stringify(combat.map(x=>({legacy:x.legacy,stage:x.plan.stage,expedition:x.plan.expedition,count:x.plan.count}))));
 assert.equal(combat.length,0);
 const silverBefore=c.silver;ctx.resolveMapEventChoice('defile');
 assert.equal(c.silver,silverBefore+100);assert.ok(c.run.completedMapEvents.includes(stage));
 assert.ok(c.run.stage,'special event must preserve active floor');
 ctx.resolveMapEventChoice('defile');assert.equal(c.silver,silverBefore+100,'cannot collect special event twice');
 ctx.renderExpeditionMap();assert.ok(!document.querySelector('.tb-expedition-overlay').innerHTML.includes('data-action="map-floor-event"'));

});
test('regression: a cleared floor 250 with insufficient heroic power can replay its route; no completed-map dead end',()=>{
 const stage=250,{engine,c,map,ctx,document}=setup(stage,'replay-final-floor');
 const seed=String(c.id)+':'+stage+':'+String(c.run.id||'run')+':attempt:0';
 map.seed=seed;map.selectedRouteId='swift';c.run.stage.expeditionRoute='swift';
 while(map.currentNodeId!=='boss'){
  const n=API.availableNodes(map).find(x=>x.routeId==='swift')||API.availableNodes(map).find(x=>x.id==='boss');assert.ok(n);
  API.selectNode(map,n.id);if(n.id!=='boss')API.completeCurrentNode(map);
 }
 engine.setExpeditionEncounter(c.id,'boss',true,true);
 const result=engine.finishEnemy(c.id,{targetIndex:0});assert.equal(result.stageComplete,true);
 assert.equal(c.progress.highestEver,250);assert.equal(c.progress.currentStage,250);assert.equal(c.heroic,false);assert.equal(c.run.stage,null);
 ctx.showExpeditionMap();
 const reopened=c.run.expeditionMap,choices=API.availableNodes(reopened);
 assert.ok(choices.length,'floor 250 replay produced completed map with no available nodes: '+JSON.stringify({seed:reopened.seed,completed:reopened.completed,current:reopened.currentNodeId,currentStage:c.progress.currentStage,runStage:c.run.stage?.stage}));
 assert.equal(reopened.completed,false);
 assert.equal(reopened.currentNodeId,'start','floor 250 replay must start a fresh route, not resume the old route at the boss');
 assert.notEqual(reopened.seed,seed);
});
test('regression: portal choice saved before battle RAF resumes one existing encounter, not a second choice or another enemy',()=>{
 const stage=37,s=findEvent(stage,'destroy_portal'),{engine,c,map,ctx,document,combat}=setup(stage,s.seed);
 const target=API.getNode(map,s.id);for(const n of map.nodes.filter(n=>n.routeId===s.lane&&n.layer<=target.layer)){
  API.selectNode(map,n.id);if(n.id!==target.id)API.completeCurrentNode(map);
 }
 // Initial click arms the real encounter; mock battle startup stops before RAF.
 ctx.showExpeditionNodeOverlay(target);ctx.resolveExpeditionNodeAction('destroy-portal');
 assert.equal(combat.length,1);const index=c.run.stage.expeditionEncounterIndex;
 assert.equal(target.status,'current');assert.equal(c.run.pendingChampion.portalRift,true);
 assert.equal(API.availableNodes(map).length,0,'armed portal cannot be skipped');
 ctx.showExpeditionMap();
 assert.equal(combat.length,2,'existing fight should resume');
 assert.equal(c.run.stage.expeditionEncounterIndex,index,'must not allocate a second encounter');
 assert.equal(document.querySelector('.tb-map-event-overlay'),null,'no repeated choice');
 const result=engine.finishEnemy(c.id,{targetIndex:0});assert.equal(result.encounterComplete,true);assert.equal(result.stageComplete,false);
 API.completeCurrentNode(map);assert.ok(API.availableNodes(map).length);
});
test('regression: a passage persisted current can safely complete on reload',()=>{
 const stage=37,{map,ctx}=setup(stage,'roadmap5-floor-37-seed-2');
 const node=API.availableNodes(map).find(x=>x.routeId==='swift');node.type='passage';
 API.selectNode(map,node.id);ctx.renderExpeditionMap();
 assert.equal(node.status,'cleared');assert.ok(API.availableNodes(map).length);
});
test('reward idempotence: a claimed treasure and sealed portal cannot grant reward twice after reload',()=>{
 for(const [kind,action] of [['seal_portal','seal-portal'],['treasure','claim']]){
  const stage=37,s=findEvent(stage,kind==='treasure'?'seal_portal':kind),{c,map,ctx,document}=setup(stage,s.seed);
  const target=API.getNode(map,s.id);if(kind==='treasure'){target.type='treasure';target.eventKind=null;}
  for(const n of map.nodes.filter(n=>n.routeId===s.lane&&n.layer<=target.layer)){
   API.selectNode(map,n.id);if(n.id!==target.id)API.completeCurrentNode(map);
  }
  ctx.showExpeditionNodeOverlay(target);
  ctx.resolveExpeditionNodeAction(action);
  const silver=c.silver,xp=c.xp,bag=c.bag.length;
  assert.equal(target.status,'cleared');
  ctx.resolveExpeditionNodeAction(action);
  document.querySelector('.tb-map-event-overlay')?.remove();ctx.renderExpeditionMap();
  assert.equal(document.querySelector('.tb-map-event-overlay'),null);
  assert.equal(c.silver,silver);assert.equal(c.xp,xp);assert.equal(c.bag.length,bag);
  assert.ok(API.availableNodes(map).length);
 }
});
