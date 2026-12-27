'use strict';
// Prospective RED test. Run from repository root with node --test /tmp/roadmap11-blockade-runtime.test.cjs.
// Real engine, map generation, UI combat entry, enemy queue and save/restore; only DOM/timers stubbed.
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TB_ROOT||process.env.TOWERBOUND_REPO||path.join(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{},copy=x=>JSON.parse(JSON.stringify(x));
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,remove:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId='assassin',floor=52,{special=false,final=false,terrain='ash',blockade=false}={}){
 const r=element(),engine=createEngine(copy(balance),{random:()=>.25});let immediate=false;
 const document={...element(),body:element(),documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:cb=>{if(immediate)cb()},addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const name of ['living-tower-chapters','tower-expedition-map','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(name+'.js'),ctx);
 const source=read('rpg-rework-ui.js'),marker=' boot();';assert.ok(source.includes(marker));
 vm.runInContext(source.replace(marker,`window.blockadeHooks={callPet,pressure,forgeChoices,state:()=>battle,screen:()=>screen,save,restore:c=>{battle=null;const ok=restoreSavedBattle(c);if(ok)screen="battle";return ok},stage:n=>{selectedStage=n;screen="map"},select:selectExpeditionNode,begin:beginExpeditionBattle,finish:finishCurrentEnemy,resume:resumeEnemyTurnQueue,queue:runEnemyTurnQueue,render,plan:planEnemyIntents,showMap:showExpeditionMap,preview:previewCardOutcome,price:tacticalPrice,play:resolveCardPlay,environment:(c,m,n)=>typeof chapterEnvironmentForNode==='function'?chapterEnvironmentForNode(c,m,n):null,opening:chapterOpeningDraw};boot();`),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;qa.createCharacter('Environment QA',classId);qa.prepareSpecialization('bleed',25);
 const c=engine.state.characters[0],h=ctx.blockadeHooks,M=ctx.TowerboundExpeditionMap;
 c.relics=[];c.gear=Array(9).fill(null);c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;
 engine.beginStage(c.id,floor);c.run.mapEvents={};if(special)c.run.pendingTrial={stage:floor,objective:{id:'swift'}};
 // A real generated path; choose its first ordinary intermediate battle or walk to final.
 let map;for(let attempt=0;attempt<500;attempt++){map=M.createMap(floor,'roadmap11-fixture:'+floor+':attempt:'+attempt,{bossEvery:balance.map.boss_every,chapters:balance.chapters.chapters,attempt});if(final||map.nodes.some(n=>n.routeId==='standard'&&n.type==='battle'&&n.terrain===terrain&&!!M.blockadeAvailable(map,n)===blockade))break;}assert.ok(final||map.nodes.some(n=>n.routeId==='standard'&&n.type==='battle'&&n.terrain===terrain&&!!M.blockadeAvailable(map,n)===blockade));c.run.expeditionMap=map;h.stage(floor);
 let node;
 while(!node){const next=M.availableNodes(map).find(n=>n.routeId==='standard')||M.availableNodes(map)[0];assert.ok(next,'route leads to a node');if(next.type==='boss'||(!final&&next.type==='battle'&&next.terrain===terrain&&!!M.blockadeAvailable(map,next)===blockade))node=next;else {M.selectNode(map,next.id);M.completeCurrentNode(map)}}
 assert.equal(node.type,final?'boss':'battle','fixture route has intended encounter type');
 immediate=true;h.select(node.id);immediate=false;
 let b=h.state();assert.ok(b?.actor?.type==='player','real arena opened');assert.equal(map.currentNodeId,node.id);assert.equal(node.status,'current');assert.equal(c.run.stage.expedition,true);assert.equal(c.run.stage.expeditionFinal,final);
 // Harmless enough against every class, but each queue uses the actual enemyTurn and strikes.
 // Set HP and stun selected foes in safety cases, not alternative-round counters.
 for(const e of b.enemies){e.tactic=null;e.mechanic=null;e.role='normal';e.hp=e.maxHp=1000000;e.stunned=true;e.intent=null;}
 h.plan();return{qa,c,h,M,map,node,engine,ctx,root:r};
}

function opened(f){return f.h.state().chapterEnvironment}
function snapshot(f){return copy({deck:f.c.deck,hand:f.c.hand,discard:f.c.discard,exhaust:f.c.exhaustPile,energy:f.c.currentEnergy,stage:f.c.run.stage,env:opened(f)})}
function fullRound(f){const b=f.h.state();for(const e of b.enemies)e.stunned=true;f.qa.endTurn()}
test('actual UI opens all five chapter rules and restores the applied marker, card piles, energy, armor and strength',async()=>{
 const profiles=[
  {floor:13,terrain:'ruins',id:'threshold_ward',hand:5,energy:3,fraction:.04,strength:0},
  {floor:52,terrain:'ash',id:'ash_wind',hand:6,energy:2,block:0,strength:0},
  {floor:103,terrain:'marsh',id:'flooded_hall',hand:4,energy:4,block:0,strength:0},
  {floor:154,terrain:'ridge',id:'forge_runes',hand:4,energy:3,fraction:.07,strength:1},
  {floor:202,terrain:'ruins',id:'void_surge',hand:3,energy:5,block:0,strength:0}
 ];
 for(const e of profiles){
   const f=await create('assassin',e.floor,{terrain:e.terrain}),b=f.h.state();
   assert.equal(opened(f).id,e.id);assert.equal(opened(f).active,true);
   assert.equal(f.c.hand.length,e.hand);assert.equal(f.c.currentEnergy,e.energy);assert.equal(b.cardBlock,e.fraction?Math.round(f.engine.maxHp(f.c)*e.fraction):e.block);assert.equal(Number(b.strength)||0,e.strength);
   f.h.save();const before=snapshot(f),oldBlock=b.cardBlock,oldStrength=Number(b.strength)||0;
   assert.equal(f.h.restore(f.c),true);assert.equal(f.h.state().cardBlock,oldBlock);assert.equal(Number(f.h.state().strength)||0,oldStrength);
   const after=snapshot(f);for(const field of ["deck","hand","discard","exhaust","energy","env"])assert.deepEqual(after[field],before[field],e.id+' '+field);
   assert.equal(f.h.opening(f.c),5,'opening marker is single-use');assert.equal(f.h.state().cardBlock,oldBlock);assert.equal(f.c.currentEnergy,e.energy);
   const first=f.c.hand[0].instanceId;assert.ok(first);f.h.state().savedHandId=first;f.h.save();assert(f.h.restore(f.c));assert.equal(f.h.state().savedHandId,first);
   fullRound(f);assert.equal(f.h.state().round,2);assert(f.c.hand.some(c=>c.instanceId===first));assert.equal(f.h.state().savedHandId,null);
   assert.equal(f.c.currentEnergy,4,'unused opening energy carries exactly one point, regardless of chapter');
   assert.equal(f.h.state().savedEnergy,0,'reserve consumed at turn start');
   f.c.currentEnergy=0;
   fullRound(f);assert.equal(f.h.state().round,3);
   assert.equal(f.c.currentEnergy,3,'no reserve after spending all energy');
 }
});
test('early tutorial floors remain normal, chapter opening does not apply on final or excluded encounter',async()=>{
 for(const opts of [{floor:7,terrain:'ruins'},{floor:154,terrain:'ridge',final:true},{floor:202,terrain:'ruins',special:true},{floor:154,terrain:'ridge',blockade:true}]){
  const {floor,...options}=opts,f=await create('assassin',floor,options);assert.ok(!opened(f),JSON.stringify(opts));assert.equal(f.c.hand.length,5);assert.equal(f.c.currentEnergy,3);
 }
});

test('single familiar command, reload and stagger window',async()=>{
 for(const id of ['wolf','bat','raven','owl','golem']){
  const {h,c,engine}=await create('assassin',13,{terrain:'ruins'});
  const b=h.state(),enemy=b.enemies[0],n=c.hand.length,armor=b.cardBlock||0;
  c.run.stage.familiarV1={id,opened:true};c.run.playerHp=1;
  enemy.stunned=false;enemy.champion=false;enemy.type='mob';
  h.pressure(c,enemy,0,'physical');assert(!enemy.stanceHits);
  h.pressure(c,enemy,2,'physical');assert.equal(enemy.stanceHits,2);
  h.pressure(c,enemy,2,'physical');assert(enemy.stunned);assert.equal(enemy.openRound,b.round+1);
  const max=engine.maxHp(c);
  if(id==='wolf'){
   for(const hp of [max,max/2]){
    c.run.playerHp=hp;assert.equal(h.callPet(c),false);
    assert.equal(c.run.playerHp,hp);assert(!c.run.stage.familiarV1.commandUsed);
   }
   c.run.playerHp=Math.ceil(max/2)-1;
  }
  const before=c.run.playerHp;
  assert(h.callPet(c),id);assert(!h.callPet(c));
  if(id==='wolf')assert.equal(c.run.playerHp,before+Math.max(1,Math.floor(max*.05)));
  if(id==='bat')assert.equal(c.hand.length,n+2);
  if(id==='golem')assert.equal(b.cardBlock,armor+Math.max(1,Math.floor(max*.1)));
  if(id==='owl')assert(enemy.weak>0);
  h.save();assert(h.restore(c));assert(!h.callPet(c));
  if(id==='raven'){
   assert(h.state().ravenReady);
   assert.equal(h.price({cost:2},c,h.state()).cost,0);
   assert.equal(h.price({costX:true},c,h.state()).cost,c.currentEnergy);
  }
  assert.equal(h.state().enemies[0].openRound,b.round+1);
 }
});
