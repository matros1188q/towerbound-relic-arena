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
 section('isBattleTemporaryCard','resetCardBattle'),
 section('livingCombatContext','adventureContext'),
 section('blockadeForNode','finishBlockade'),
 section('cardFlatDamageKey','applyTreeCardBonuses'),
 section('disposeCommittedCard','triggerReservedReaction'),
 section('theftOwner','reconcileCardTheft'),
 source.slice(source.indexOf('const CHAPTER_ENVIRONMENTS='),source.indexOf('function chapterOpeningDraw(')),
 source.slice(source.indexOf('function completeLivingCurrentNode('),source.indexOf('// Preview selection is presentation-only.',source.indexOf('function completeLivingCurrentNode('))),
 section('portalChallengePlan','renderTrainingReturn'),
 section('pumpRewardFlow','showLevelUpModal'),
 source.slice(source.indexOf('const STATUS_ART={'),source.indexOf('function enemyIntentText(',source.indexOf('const STATUS_ART={'))), // real status provenance helpers used by finishCurrentEnemy
 source.slice(source.indexOf('const BLOCKADE_LABEL='),source.indexOf('function finishBlockade(')), // actual map eligibility helper
 section('completeMapEventStage','mapEventArtworkMarkup'),
 section('showMapEventOverlay','resolveMapEventChoice'),
 section('resolveMapEventChoice','showBonusRewardOverlay'), // includes trial helpers
 (source.includes('function isPendingPortalCombat(')?section('isPendingPortalCombat','beginStage'):section('showExpeditionMap','beginStage')), // actual map rendering, node action/selection
 section('eventTypeForStage','restoreLoginFormDraft'),
 section('applyEventEncounter','captureTemporaryCombat'),
 section('resolveBonusBattle','applyTeamTactics'),
 section('appendEncounterReceipt','reconcileBattleCompletion'),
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
  selectedStage:stage,live:()=>c,screen:'map',battle:null,trainingSession:null,guildRaid:null,dailyBossSession:null,towerFloorSession:null,expeditionBattleStarting:false,pendingRewardReturn:new Map(),characterVoiceVictory(){},flushLevelUpNotice(){},playSfx(){},rewardVisual(){},captureRewardVisual(){},liraLoot(){},root:{contains:()=>false},
  notify:s=>errors.push(String(s)),save(){},render(){},logExpeditionEvent(){},
  esc:x=>String(x??''),gameRandom:random,mapEventArtworkMarkup(){return '<figure></figure>';},
  prepareBattleDeckForNewRun:()=>true,restoreSavedBattle:()=>false,beginStage(){combat.push({legacy:true,plan:engine.beginStage(c.id,stage)});},
  beginExpeditionBattle(plan){combat.push({legacy:false,plan});document.querySelector('.tb-map-event-overlay')?.remove();document.querySelector('.tb-expedition-overlay')?.remove();},
  collectDeckCards:()=>c.deck.map(card=>({card,key:card.instanceId})),
  campCardUpgrade:card=>({effects:{damage:card.effects.damage+3},description:'Upgraded'}),
  trialObjectiveOptions:()=>[{id:'swift'}],
  CARD_DATABASE:{'audit-rare':{id:'audit-rare',rarity:'rare',effects:{damage:10}}},
  advancePastCompletedEvent(){},showBonusRewardOverlay(){},console,
  buildTrialRewardChoices:()=>[{id:'silver-audit',amount:100}],
  resolveBattleObjective(){},clearPendingTurnTimer(){},showVictoryScreen(){},loadBattleEnemy(){},
  recoverBattleControl(e){throw e;}
 });
 vm.runInContext(uiCode.join('\n'),ctx,{filename:'real-ui-sections.js'});
 return{engine,c,map,ctx,document,nodes,combat,errors,completedEvents};
}
function fire(ctx,dataset){
 const target={dataset,closest:()=>null};
 ctx.handleOverlayClick({preventDefault(){},target:{closest:()=>target}});
}

function setupCombatEvent(type){
 const stage=37,env=setup(stage,'special-event-'+type);
 const {c,ctx,map,engine,document,combat}=env;
 map.seed=String(c.id)+':'+stage+':'+String(c.run.id||'run')+':attempt:0';c.run.mapEvents={37:type};ctx.renderExpeditionMap();ctx.showMapEventOverlay();
 assert.ok(document.querySelector('.tb-map-event-overlay'));
 ctx.resolveMapEventChoice('enter');
 assert.equal(document.querySelector('.tb-map-event-overlay'),null);
 if(type==='trial')assert.equal(c.run.pendingTrial.stage,stage);
 else assert.equal(c.run.pendingChampion.stage,stage);
 // Route steps may include earlier noncombat nodes. Exercise the first real
 // combat node using the actual engine and existing route boundaries.
 let node;
 while(!node){
  const next=API.availableNodes(map).find(n=>n.routeId==='danger')||API.availableNodes(map).find(n=>n.id==='boss');
  assert.ok(next);
  if(['battle','elite'].includes(next.type)){ctx.selectExpeditionNode(next.id);node=next;}
  else{API.selectNode(map,next.id);if(next.id==='boss')throw Error('fixture has no intermediate combat');API.completeCurrentNode(map);}
 }
 assert.equal(combat.length,1);const plan=combat[0].plan;
 ctx.applyEventEncounter(c,plan);
 return {...env,node,plan};
}
function defeatAll(env){
 const {ctx,c,plan}=env;
 ctx.battle={stage:37,round:2,targetIndex:0,enemies:plan.mobs.map(m=>({...m,hp:0,alive:false}))};
 ctx.finishCurrentEnemy();
}
test('trial actually produces 2 addressable enemies, then victory consumes pending trial once',()=>{
 const env=setupCombatEvent('trial'),{c,ctx,plan,node,map,engine}=env;
 assert.equal(plan.count,2);assert.equal(c.run.stage.count,2);
 assert.equal(plan.mobs.length,2,'count and real enemies must match');
 assert.deepEqual(Array.from(plan.mobs,m=>m.index),[0,1]);
 assert.equal(plan.mobs[0].type,'elite');assert.equal(plan.mobs[1].type,'normal');
 // The first defeated enemy alone must not clear the encounter/floor.
 ctx.battle={stage:37,round:2,targetIndex:0,enemies:plan.mobs.map((m,i)=>({...m,hp:i?10:0,alive:i===1}))};
 ctx.finishCurrentEnemy();
 assert.equal(node.status,'current');assert.deepEqual(Array.from(c.run.stage.killedIndices),[0]);
 assert.ok(c.run.pendingTrial);assert.equal(c.run.bonusReward??null,null);
 ctx.battle.enemies[1].hp=0;ctx.battle.enemies[1].alive=false;ctx.battle.targetIndex=1;ctx.finishCurrentEnemy();
 assert.equal(node.status,'cleared');assert.equal(c.progress.currentStage,37);assert.equal(c.run.pendingTrial,null);
 assert.ok(c.run.bonusReward);assert.ok(c.run.completedMapEvents.includes(37));assert.ok(API.availableNodes(map).length);
 const reward=copy(c.run.bonusReward);
 ctx.resolveBonusBattle(c,37,2);assert.deepEqual(copy(c.run.bonusReward),reward);
 c.run.bonusReward=null;
 const nextPlan=engine.setExpeditionEncounter(c.id,'normal',false,false);ctx.applyEventEncounter(c,nextPlan);assert.equal(nextPlan.count,1);assert.equal(nextPlan.mobs.length,1);assert.equal(c.run.bonusReward,null);
});
test('champion on an ordinary route is consumed and rewarded at its intermediate victory, never repeated',()=>{
 const env=setupCombatEvent('champion'),{c,ctx,plan,node,map,engine}=env;
 assert.equal(plan.count,1);assert.equal(plan.mobs[0].champion,true);
 defeatAll(env);assert.equal(node.status,'cleared');assert.equal(c.progress.currentStage,37);
 assert.equal(c.run.pendingChampion,null);assert.ok(c.run.bonusReward?.champion);assert.ok(c.run.completedMapEvents.includes(37));
 const reward=copy(c.run.bonusReward);ctx.resolveBonusBattle(c,37,2);assert.deepEqual(copy(c.run.bonusReward),reward);
 c.run.bonusReward=null;const nextPlan=engine.setExpeditionEncounter(c.id,'normal',false,false);ctx.applyEventEncounter(c,nextPlan);assert.ok(!nextPlan.mobs[0].champion);assert.equal(c.run.bonusReward,null);
});
test('portal guardian victory does not consume unrelated floor special event',()=>{
 const {c,ctx}=setup(37,'portal-special-separation');c.run.mapEvents={37:'altar'};c.run.pendingChampion={stage:37,portalRift:true};
 ctx.resolveBonusBattle(c,37,2);
 assert.equal(c.run.pendingChampion,null);assert.equal(c.run.bonusReward.champion,true);
 assert.equal((c.run.completedMapEvents||[]).includes(37),false);
 assert.equal(ctx.eventTypeForStage(c,37),'altar');
});

test('post-commit presentation failure preserves real completed encounter and original error',()=>{
 const env=setupCombatEvent('champion'),{ctx,c,node}=env;
 const presentationError=new Error('QA injected victory voice failure');let reported;
 ctx.characterVoiceVictory=()=>{throw presentationError};
 ctx.recoverBattleControl=(error)=>{reported=error};
 assert.doesNotThrow(()=>defeatAll(env));
 assert.equal(reported,presentationError,'report original action error, never a null battle TypeError');
 assert.equal(ctx.battle,null);assert.equal(node.status,'cleared');assert.equal(c.run.pendingChampion,null);
 const before=copy(c.run.bonusReward),silver=c.silver;ctx.finishCurrentEnemy();
 assert.deepEqual(copy(c.run.bonusReward),before);assert.equal(c.silver,silver);
});
