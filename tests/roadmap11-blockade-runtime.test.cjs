'use strict';
// Prospective RED test. Run from repository root with node --test /tmp/roadmap11-blockade-runtime.test.cjs.
// Real engine, map generation, UI combat entry, enemy queue and save/restore; only DOM/timers stubbed.
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TOWERBOUND_REPO||process.cwd(),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{},copy=x=>JSON.parse(JSON.stringify(x));
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,remove:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId='assassin',floor=13,{special=false,final=false}={}){
 const r=element(),engine=createEngine(copy(balance),{random:()=>.25});let immediate=false;
 const document={...element(),body:element(),documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:cb=>{if(immediate)cb()},addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const name of ['tower-expedition-map','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(name+'.js'),ctx);
 const source=read('rpg-rework-ui.js'),marker=' boot();';assert.ok(source.includes(marker));
 vm.runInContext(source.replace(marker,`window.blockadeHooks={state:()=>battle,queueManeuver:queueCombatManeuver,screen:()=>screen,save,restore:c=>{battle=null;const ok=restoreSavedBattle(c);if(ok)screen="battle";return ok},stage:n=>{selectedStage=n;screen="map"},select:selectExpeditionNode,begin:beginExpeditionBattle,finish:finishCurrentEnemy,resume:resumeEnemyTurnQueue,queue:runEnemyTurnQueue,render,plan:planEnemyIntents,showMap:showExpeditionMap};boot();`),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;qa.createCharacter('Blockade QA',classId);
 const c=engine.state.characters[0],h=ctx.blockadeHooks,M=ctx.TowerboundExpeditionMap;
 c.progress.highestEver=floor-1;c.progress.currentStage=floor;c.run.active=true;
 engine.beginStage(c.id,floor);c.run.mapEvents={};if(special)c.run.pendingTrial={stage:floor,objective:{id:'swift'}};
 // A real generated path; choose its first ordinary intermediate battle or walk to final.
 let map;for(let attempt=0;attempt<100;attempt++){map=M.createMap(floor,'roadmap11-fixture:'+floor+':attempt:'+attempt,{bossEvery:balance.map.boss_every,chapters:balance.chapters.chapters,attempt});if(final||map.nodes.some(n=>n.routeId==='standard'&&n.type==='battle'&&(!M.blockadeAvailable||M.blockadeAvailable(map,n))))break;}assert.ok(final||map.nodes.some(n=>n.routeId==='standard'&&n.type==='battle'&&(!M.blockadeAvailable||M.blockadeAvailable(map,n))));c.run.expeditionMap=map;h.stage(floor);
 let node;
 while(!node){const next=M.availableNodes(map).find(n=>n.routeId==='standard')||M.availableNodes(map)[0];assert.ok(next,'route leads to a node');if(next.type==='boss'||(!final&&next.type==='battle'&&(!M.blockadeAvailable||M.blockadeAvailable(map,next))))node=next;else {M.selectNode(map,next.id);M.completeCurrentNode(map)}}
 assert.equal(node.type,final?'boss':'battle','fixture route has intended encounter type');
 immediate=true;h.select(node.id);immediate=false;
 let b=h.state();assert.ok(b?.actor?.type==='player','real arena opened');assert.equal(map.currentNodeId,node.id);assert.equal(node.status,'current');assert.equal(c.run.stage.expedition,true);assert.equal(c.run.stage.expeditionFinal,final);
 // Harmless enough against every class, but each queue uses the actual enemyTurn and strikes.
 // Set HP and stun selected foes in safety cases, not alternative-round counters.
 for(const e of b.enemies){e.tactic=null;e.mechanic=null;e.role='normal';e.hp=e.maxHp=1000000;e.stunned=true;e.intent=null;}
 h.plan();return{qa,c,h,M,map,node,engine,ctx,root:r};
}
function snapshot(f){const c=f.c;return copy({xp:c.xp,silver:c.silver,stats:c.stats,progress:c.progress,bag:c.bag,relics:c.relics,found:c.run.foundItemIds,weekly:c.weekly?.progress||{},daily:c.daily?.progress||{},bonus:c.run.bonusReward??null})}
function fullRound(f){const b=f.h.state();assert.ok(b&&b.actor.type==='player');for(const enemy of b.enemies)enemy.stunned=true;f.qa.endTurn()}
function blockade(f){const b=f.h.state();assert.ok(b.alternativeWin,'the actual encounter has an alternative win condition');assert.equal(b.alternativeWin.id,'blockade');assert.equal(b.alternativeWin.limit,3);return b.alternativeWin}
function cleared(f,prior){assert.equal(f.h.state(),null,'arena exits after three lived-through queues');assert.equal(f.node.status,'cleared');assert.ok(f.M.availableNodes(f.map).length,'successor opens');assert.ok(f.c.run.stage,'intermediate resolution retains stage');assert.equal(f.c.run.stage.uiBattleSnapshot??null,null);assert.deepEqual(snapshot(f),prior,'no fake kill/drop/XP/stage progress/bonus');assert.deepEqual(copy(f.c.run.stage.killedIndices),[],'survivors are not marked killed');}

test('baseline real route and queue fixture',async()=>{const f=await create();const b=f.h.state();assert.equal(b.round,1);fullRound(f);assert.equal(f.h.state().round,2);assert.equal(f.node.status,'current')});
// Expected public contract: an eligible deterministic mid-route fixture must produce
// battle.alternativeWin={id:"blockade",limit:3,...}; adapt seed selection, not this assertion, if implementation hashes nodes.
test('blockade opens next node only after three real queues, for every hero class',async()=>{
 for(const id of Object.keys(balance.classes.classes)){
  const f=await create(id);blockade(f);const prior=snapshot(f);
  for(let n=1;n<=2;n++){fullRound(f);assert.equal(f.h.state().round,n+1);assert.equal(f.node.status,'current');assert.deepEqual(copy(f.M.availableNodes(f.map)),[]);}
  const stale=f.h.state(),token=stale.enemyQueueToken;fullRound(f);cleared(f,prior);assert.equal(f.c.run.stage.encounterResolution.kind,'blockade');assert.equal(f.engine.sanitizeActiveStage(f.c.id).escaped,true);assert.throws(()=>f.engine.finishEnemy(f.c.id,{targetIndex:0}),/Нет активного этапа/);
  f.h.queue(stale.enemies,stale.enemies.length,token);cleared(f,prior);
  const staleSnapshot={enemies:copy(stale.enemies)};f.c.run.stage.uiBattleSnapshot=staleSnapshot;assert.equal(f.h.restore(f.c),false,'completed blockade cannot resurrect from snapshot');assert.equal(f.engine.sanitizeActiveStage(f.c.id).escaped,true);assert.equal(f.c.run.stage.uiBattleSnapshot??null,null);assert.throws(()=>f.engine.finishEnemy(f.c.id,{targetIndex:0}),/Нет активного этапа/);
  assert.throws(()=>f.M.selectNode(f.map,f.node.id),/недоступна/);const next=f.M.availableNodes(f.map)[0];f.M.selectNode(f.map,next.id);assert.equal(f.engine.sanitizeActiveStage(f.c.id).escaped,true,'marker protects survivors even after selecting another noncombat node');assert.throws(()=>f.engine.finishEnemy(f.c.id,{targetIndex:0}),/Нет активного этапа/);f.engine.setExpeditionEncounter(f.c.id,'normal',false,false);assert.equal(f.c.run.stage.encounterResolution,undefined,'new combat resets marker');
 }
});
test('reload restores exact two completed queues; third queue alone opens the path',async()=>{const f=await create();blockade(f);const prior=snapshot(f);fullRound(f);fullRound(f);f.h.save();const saved=copy(f.c.run.stage.uiBattleSnapshot);assert.equal(saved.round,3);assert.equal(saved.combatState.alternativeWin.id,'blockade');f.c.run.stage.uiBattleSnapshot=saved;assert.equal(f.h.restore(f.c),true);assert.equal(f.h.state().round,3);blockade(f);assert.equal(f.node.status,'current');fullRound(f);cleared(f,prior)});
test('lethal hero poison after the third queue wins nothing',async()=>{const f=await create();blockade(f);fullRound(f);fullRound(f);const prior=snapshot(f);f.c.run.playerHp=1;f.h.state().poisonStacks=20;fullRound(f);assert.equal(f.c.run.playerHp,0);assert.equal(f.h.screen(),'death');assert.equal(f.node.status,'current');assert.deepEqual(copy(f.M.availableNodes(f.map)),[]);assert.deepEqual(snapshot(f),prior)});
test('normal defeat of the last real enemy still earns normal kill reward and clears node',async()=>{const f=await create();blockade(f);const before=snapshot(f),b=f.h.state();for(const enemy of b.enemies){enemy.hp=0;enemy.alive=false}f.h.finish();assert.equal(f.node.status,'cleared');assert.equal(f.c.stats.kills,before.stats.kills+b.enemies.length);assert.equal(f.c.progress.currentStage,before.progress.currentStage);assert.ok(f.c.xp>before.xp||f.c.silver>before.silver);assert.equal(f.h.state(),null)});
test('final normal and actual boss nodes, and pending trials never get blockade',async()=>{for(const opts of [{floor:9,final:true},{floor:10,final:true},{floor:250,final:true},{floor:13,special:true}]){const f=await create('assassin',opts.floor,opts);assert.ok(!f.h.state().alternativeWin,JSON.stringify(opts));}});

test('deterministic rare eligibility across 3,000 maps, never boss, elite, swift or existing bonus-objective floor',async()=>{
 const {M}=await create();let eligible=0,ordinary=0;
 for(let floor=1;floor<=250;floor++)for(let seed=0;seed<12;seed++){
  const map=M.createMap(floor,`blockade-rate:${floor}:${seed}`,{bossEvery:10,chapters:balance.chapters.chapters});
  for(const node of [...map.nodes,map.boss,map.start]){
   const eligibleNode=floor>=6&&floor%10!==0&&floor%3!==0&&node.type==='battle'&&node.routeId!=='swift';
   if(eligibleNode)ordinary++;
   const result=M.blockadeAvailable(map,node);assert.equal(result,M.blockadeAvailable(copy(map),copy(node)));
   if(result){assert.ok(eligibleNode);eligible++}
  }
 }
 assert.ok(eligible>100&&eligible/ordinary>.09&&eligible/ordinary<.16,`${eligible}/${ordinary} eligible`);
 console.log(`${eligible}/${ordinary} ordinary nodes offer blockade in 3,000 maps`);
});
test('already defeated enemy receives actual rewards; surviving summoned unit does not',async()=>{
 const f=await create(),b=f.h.state();blockade(f);const first=b.enemies[0],add={...copy(first),index:1,id:'fixture-add',name:'Подкрепление',alive:true,hp:1000000,maxHp:1000000};
 b.enemies.push(add);b.count=2;f.c.run.stage.mobs.push({...copy(f.c.run.stage.mobs[0]),index:1});f.c.run.stage.count=2;
 const before=snapshot(f);first.hp=0;first.alive=false;f.h.finish();assert.deepEqual(copy(f.c.run.stage.killedIndices),[0]);assert.equal(f.c.stats.kills,before.stats.kills+1);assert.ok(f.c.xp>before.xp||f.c.silver>before.silver);
 const paid=snapshot(f);for(let n=0;n<3;n++)fullRound(f);assert.equal(f.h.state(),null);assert.equal(f.node.status,'cleared');assert.deepEqual(snapshot(f),paid);assert.deepEqual(copy(f.c.run.stage.killedIndices),[0]);assert.equal(add.hp,1000000);assert.equal(add.alive,true);
});
test('first ordinary enemy action actually applies damage; subsequent full queues are counted, not a timer',async()=>{
 const f=await create();blockade(f);const e=f.h.state().enemies[0];e.stunned=false;f.h.plan();const hp=f.c.run.playerHp;
 f.qa.endTurn();assert.ok(f.c.run.playerHp<hp&&f.c.run.playerHp>0,'actual first enemy hit must be survived');assert.equal(f.h.state().round,2);fullRound(f);assert.equal(f.node.status,'current');fullRound(f);assert.equal(f.node.status,'cleared');
});

test("a queued real defense card survives blockade alternative victory",async()=>{const f=await create();blockade(f);fullRound(f);fullRound(f);const c=f.c,card=[...c.deck,...c.hand,...c.discard].find(x=>x.id==="defend");assert.ok(card);if(!c.hand.includes(card)){for(const p of ["deck","discard"])if(c[p].includes(card))c[p].splice(c[p].indexOf(card),1);c.hand.push(card);}c.currentEnergy=3;assert.equal(f.h.queueManeuver(c.hand.indexOf(card),"reaction"),true);fullRound(f);assert.equal(f.h.state(),null);assert.equal([...c.deck,...c.hand,...c.discard,...c.exhaustPile].filter(x=>x.instanceId===card.instanceId).length,1);});
