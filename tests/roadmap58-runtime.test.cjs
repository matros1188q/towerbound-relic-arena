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
 vm.runInContext(source.replace(marker,`window.blockadeHooks={state:()=>battle,screen:()=>screen,save,restore:c=>{battle=null;const ok=restoreSavedBattle(c);if(ok)screen="battle";return ok},stage:n=>{selectedStage=n;screen="map"},select:selectExpeditionNode,begin:beginExpeditionBattle,finish:finishCurrentEnemy,resume:resumeEnemyTurnQueue,queue:runEnemyTurnQueue,render,plan:planEnemyIntents,showMap:showExpeditionMap,mapMarkup:mapScreen};boot();`),ctx);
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

const id1='achievement_31',id2='achievement_32',id3='achievement_33';
function status(f,id){return f.engine.achievementState(f.c.id,id)}
function claim(f,id){const c=f.c,before=copy({silver:c.silver,xp:c.xp,gear:c.gear,bag:c.bag,relics:c.relics,stats:c.stats,diamonds:f.engine.state.account.diamonds,cosmetics:f.engine.state.account.cosmetics});const result=f.engine.claimAchievement(c.id,id);assert.equal(result.medal,true);assert.equal(result.silver,0);assert.deepEqual(copy({silver:c.silver,xp:c.xp,gear:c.gear,bag:c.bag,relics:c.relics,stats:c.stats,diamonds:f.engine.state.account.diamonds,cosmetics:f.engine.state.account.cosmetics}),before);assert.equal(c.achievements.filter(x=>x===id).length,1);const after=JSON.stringify(f.engine.state);assert.throws(()=>f.engine.claimAchievement(c.id,id));assert.equal(JSON.stringify(f.engine.state),after);return result;}
test('control old achievement claim reward and exactly once remain unchanged',()=>{const engine=createEngine(copy(balance),{random:()=>.9});engine.createCharacter('QA','assassin');const c=engine.state.characters[0];c.stats.kills=10;const silver=c.silver,entry=balance.achievements.achievements.find(e=>e.id==='achievement_02');const reward=engine.claimAchievement(c.id,entry.id);assert.equal(reward.silver,entry.reward.silver);assert.equal(c.silver,silver+entry.reward.silver);assert.throws(()=>engine.claimAchievement(c.id,entry.id));});
test('real blockade medal only after three committed lived-through queues; no fake combat rewards, one-time display/claim',async()=>{
 const f=await create(),before=snapshot(f);assert.equal(status(f,id1).ready,false);assert.throws(()=>f.engine.claimAchievement(f.c.id,id1));fullRound(f);fullRound(f);assert.equal(status(f,id1).progress,0);f.h.save();assert.equal(f.h.restore(f.c),true);fullRound(f);cleared(f,before);assert.equal(status(f,id1).progress,1);assert.equal(status(f,id1).ready,true);assert.equal(f.c.unusualAchievements.blockade.nodeId,f.node.id);
 const markup=f.h.mapMarkup();assert.match(markup,/data-achievement-claim="achievement_31"/);assert.match(markup,/Медаль · без бонуса к силе/);claim(f,id1);assert.match(f.h.mapMarkup(),/МЕДАЛЬ ПОЛУЧЕНА/);assert.equal(status(f,id1).claimed,true);
 const loaded=createEngine(copy(balance),{state:copy(f.engine.state),random:()=>.9}),hero=loaded.state.characters[0];assert.equal(loaded.achievementState(hero.id,id1).claimed,true);assert.throws(()=>loaded.claimAchievement(hero.id,id1));
});
test('normal kill or lethal hero on last round does not qualify; fake historical encounter resolution cannot backfill',async()=>{
 const f=await create();const b=f.h.state();for(const enemy of b.enemies){enemy.hp=0;enemy.alive=false}f.h.finish();assert.equal(f.node.status,'cleared');assert.equal(status(f,id1).progress,0);
 const d=await create();fullRound(d);fullRound(d);d.c.run.playerHp=1;d.h.state().poisonStacks=20;fullRound(d);assert.equal(d.h.screen(),'death');assert.equal(status(d,id1).progress,0);
 d.c.run.stage.encounterResolution={kind:'blockade',rounds:3,mapSeed:'past',nodeId:'past'};assert.equal(status(d,id1).progress,0);assert.throws(()=>d.engine.claimAchievement(d.c.id,id1));
});
function echoFixture(){let now=Date.parse('2026-12-27T23:59:00Z');const engine=createEngine(copy(balance),{random:()=>.9,now:()=>now});engine.createCharacter('Echo QA','assassin');const c=engine.state.characters[0];c.run.active=true;c.relics=Object.values(engine.RELICS_DATABASE).filter(r=>engine.relicEligible(r,c)).map(r=>r.id);const echoes=[];
 for(const floor of [10,20,30]){c.progress.highestEver=floor-1;c.progress.currentStage=floor;const plan=engine.beginStage(c.id,floor);let result;for(let i=0;i<plan.mobs.length;i++)result=engine.finishEnemy(c.id,{targetIndex:i});assert.ok(result.relicEcho);echoes.push(result.relicEcho);}
 return {engine,c,echoes,time:t=>now=t};
}
test('real echo recycle qualifies, protected/confirm-cancel do not; immutable exchange receipts require distinct offers',()=>{
 const f=echoFixture(),e=f.engine,c=f.c;assert.equal(status(f,id2).progress,0);assert.equal(status(f,id3).progress,0);
 const row=f.echoes[0];e.setRelicEchoLock(c.id,row.id,true);assert.throws(()=>e.recycleRelicEcho(c.id,row.id,{confirmed:true}));assert.equal(status(f,id2).progress,0);
 e.setRelicEchoLock(c.id,row.id,false);assert.throws(()=>e.recycleRelicEcho(c.id,row.id));assert.equal(status(f,id2).progress,0);
 for(const echo of f.echoes)e.recycleRelicEcho(c.id,echo.id,{confirmed:true});assert.equal(status(f,id2).progress,3);claim(f,id2);
 let view=e.getRelicDustExchangeSnapshot(c.id);assert.throws(()=>e.exchangeRelicDust(c.id,'heal25',view.week));assert.equal(status(f,id3).progress,0);e.exchangeRelicDust(c.id,'heal25',view.week,{confirmed:true});assert.equal(status(f,id3).progress,1);
 f.time(Date.parse('2026-12-28T00:00:00Z'));view=e.getRelicDustExchangeSnapshot(c.id);e.exchangeRelicDust(c.id,'heal25',view.week,{confirmed:true});assert.equal(status(f,id3).progress,1,'same offer next week not a second distinct action');assert.equal(status(f,id3).ready,false);
 e.exchangeRelicDust(c.id,'antidotes',view.week,{confirmed:true});assert.equal(status(f,id3).progress,2);claim(f,id3);const proof=copy(c.achievements);
 e.voluntaryRestart(c.id);assert.deepEqual(c.achievements,proof);assert.equal(status(f,id2).claimed,true);assert.equal(status(f,id3).claimed,true);assert.throws(()=>e.claimAchievement(c.id,id3));
});
test('malformed/nonfinite legacy progress and corrupted ledgers fail closed with zero write; legacy object receipt also blocks duplicate claim',()=>{
 const f=echoFixture(),e=f.engine,c=f.c;for(const value of [NaN,Infinity,-5,'bad','0x100','1e99',1e30,{},[1000],true,null]){c.stats.kills=value;delete c.achievements;const before=JSON.stringify(e.state);assert.equal(e.achievementState(c.id,'achievement_02').progress,0);assert.throws(()=>e.claimAchievement(c.id,'achievement_02'));assert.equal(JSON.stringify(e.state),before);}
 c.stats.kills=100;c.achievements=[{id:'achievement_02'}];assert.equal(e.achievementState(c.id,'achievement_02').claimed,true);assert.throws(()=>e.claimAchievement(c.id,'achievement_02'));c.achievements=[];
 c.relicRecycling.dust=25;assert.equal(status(f,id2).progress,0);assert.equal(status(f,id3).progress,0);const corrupt=JSON.stringify(e.state);assert.throws(()=>e.claimAchievement(c.id,id2));assert.throws(()=>e.claimAchievement(c.id,id3));assert.equal(JSON.stringify(e.state),corrupt);
 c.unusualAchievements={blockade:{version:1,kind:'blockade',stage:10,rounds:3,mapSeed:'fake',nodeId:'fake'}};assert.equal(status(f,id1).progress,0);
});
