'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,focus:noop,hasAttribute:()=>false,removeAttribute:noop,remove:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(stage=18){
 const r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const visualReceipts=[];const ctx={TowerboundPveCinema:new Proxy({captureTransformation:(state,kind,source,target)=>({state,kind,source:source.index,target:target?.index}),commitTransformation:(receipt,form)=>visualReceipts.push({kind:receipt?.kind,source:receipt?.source,target:receipt?.target,form:form.index,fused:!!form.fusedEnemy,revived:form.revivedFromIndex})},{get:(obj,key)=>obj[key]||noop}),console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-card-history','elite-tactics','enemy-cards','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','run-deck-systems'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,preview:previewCardOutcome,options:cardChoiceOptions,resolve:resolveCardPlay,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,affinities:enemyAffinityText,handMarkup:renderHand,intentHits:enemyIntentHits,dot:bossDotDamage,finish:finishCurrentEnemy,load:loadBattleEnemy};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);
 const c=engine.state.characters[0];c.run.active=true;c.progress.currentStage=stage;c.progress.highestEver=stage-1;
 qa.startStage(stage);const h=ctx.depthHooks;const b=h.state();c.run.playerHp=engine.maxHp(c);
 function hand(){const card=JSON.parse(JSON.stringify(qa.cardDatabase().poison_x_weaken));card.instanceId='prepared-attack-test';c.hand=[card];c.currentEnergy=3;return card;}
 return {qa,c,engine,h,b,hand,ctx,visualReceipts};
}

function group(f,ids){
 const {c,b}=f,stage=c.run.stage;
 stage.boss=false;stage.mobs=ids.map((mobId,index)=>({index,mobId,type:'normal',role:'normal',statMultiplier:1}));
 stage.killedIndices=[];stage.targetIndex=0;stage.enemyIndex=0;stage.count=ids.length;
 b.enemies=stage.mobs.map(m=>({...m,id:'enemy-'+m.index,hp:100,maxHp:100,alive:true,shield:0,turnsTaken:1,poison:0,bleed:0,burn:0,weak:0,vulnerable:0}));
 b.count=ids.length;b.targetIndex=0;b.enemy=b.enemies[0];b.round=2;b.cardsPlayedThisTurn=0;b.turnCards=[];b.isPlayerTurn=true;b.actor={type:'player'};b.enemyQueueState=null;
 f.h.plan();return b;
}
(async()=>{
 const A=await create(18);let {c,h,engine}=A;let b=group(A,['shadow-goblin','ash-imp','grave-archer']);
 const first=b.enemies[0],partner=b.enemies[1],beforeDamage=engine.cardEnemyStats(c.id,b.stage,first).damage;assert.equal(first.intent.type,'enemy_fuse');assert.equal(partner.intent.type,'enemy_fuse_wait');
 assert.equal(first.intent.damage,0);assert.equal(partner.intent.damage,0);assert.equal(h.intentHits(first).length,0);assert.equal(h.intentHits(partner).length,0);
 first.hp=60;first.poison=2;partner.hp=40;partner.bleed=4;h.plan();assert.equal(first.intent.type,'enemy_fuse');
 const kills=c.stats.kills,silver=c.silver;h.save();assert(h.restore(c));b=h.state();
 const expected=100-h.dot(b.enemies[0],c);h.enemyTurn(b.enemies[0]);assert(b.enemies[0].fusedEnemy);assert.equal(b.enemies[0].hp,expected,'poison tick followed by exact combined remaining health');
 assert.equal(engine.cardEnemyStats(c.id,b.stage,b.enemies[0]).damage,Math.round(beforeDamage*1.5));assert.equal(b.enemies[0].bleed,4);assert(!b.enemies[1].alive);assert.equal(c.stats.kills,kills);assert.equal(c.silver,silver);assert.deepEqual(A.visualReceipts,[{kind:'fusion',source:0,target:1,form:0,fused:true,revived:undefined}]);
 h.save();let recovery=engine.sanitizeActiveStage(c.id);assert.equal(recovery.processed.length,0);assert(h.restore(c));b=h.state();assert(b.enemies[0].fusedEnemy);assert(!b.enemies[1].alive);assert.equal(b.enemies[0].hp,expected,'valid saved fused HP is exact');assert.equal(A.visualReceipts.length,1,'restore must not emit another FX receipt');
 assert.equal(engine.selectTarget(c.id,1).index,0);b.enemies[0].hp=0;h.finish();assert.deepEqual(Array.from(c.run.stage.killedIndices).sort(),[0,1]);assert.equal(c.stats.kills,kills+2);
 h.finish();assert.equal(c.stats.kills,kills+2);
 // A crash/save before a fused leader reward is settled must pay both original slots once.
 const recovered=await create(18);let rb=group(recovered,['shadow-goblin','ash-imp','grave-archer']);recovered.h.enemyTurn(rb.enemies[0]);rb.enemies[0].hp=0;rb.enemies[0].alive=false;recovered.h.save();
 const recoveredKills=recovered.c.stats.kills;let recoveredResult=recovered.engine.sanitizeActiveStage(recovered.c.id);
 assert.deepEqual(recoveredResult.processed,[0,1]);assert.equal(recovered.c.stats.kills,recoveredKills+2);
 recoveredResult=recovered.engine.sanitizeActiveStage(recovered.c.id);assert.equal(recoveredResult.processed.length,0);assert.equal(recovered.c.stats.kills,recoveredKills+2);
 // Interrupt by defeating or stunning either participant never silently substitutes another.
 const X=await create(18);let xb=group(X,['shadow-goblin','ash-imp','grave-archer']);xb.enemies[1].stunned=true;X.h.enemyTurn(xb.enemies[0]);assert(!xb.enemies[0].fusedEnemy);assert(xb.enemies[1].alive);assert.equal(X.visualReceipts.length,0,'interrupted ritual must not emit');
 const restricted=await create(18);let xb2=group(restricted,['shadow-goblin','ash-imp','grave-archer']);delete restricted.c.run.stage.enemyTransformV1;xb2.guildRaid=true;restricted.h.plan();assert.notEqual(xb2.enemies[0].intent.type,'enemy_fuse');
 const B=await create(53);let y=group(B,['plague-witch','ash-wolf','cursed-alchemist']);y.enemies[1].hp=0;y.enemies[1].alive=false;B.h.finish();y=B.h.state();const killed=B.c.stats.kills;
 y.round=3;y.cardsPlayedThisTurn=0;y.turnCards=[];B.h.plan();assert.equal(y.enemies[0].intent.type,'enemy_revive');assert.equal(y.enemies[0].intent.damage,0);
 B.h.save();assert(B.h.restore(B.c));y=B.h.state();B.h.enemyTurn(y.enemies[0]);const echo=y.enemies.at(-1);assert.equal(echo.revivedFromIndex,1);assert.equal(echo.role,'bleed');assert.equal(echo.hp,40);assert.deepEqual(B.visualReceipts,[{kind:'revive',source:0,target:1,form:3,fused:false,revived:1}]);
 assert.equal(B.c.stats.kills,killed);
 // Ordinary saves retain a wounded echo's precise HP; a missing appended UI
 // slot can be reconstructed from the canonical rewardless body alone.
 echo.hp=17;B.h.save();assert(B.h.restore(B.c));y=B.h.state();assert.equal(y.enemies.at(-1).hp,17);
 B.h.save();B.c.run.stage.uiBattleSnapshot.enemies.pop();assert(B.h.restore(B.c));y=B.h.state();assert.equal(y.enemies.at(-1).revivedFromIndex,1);assert.equal(y.enemies.at(-1).hp,40);assert.equal(B.visualReceipts.length,1,'revival rehydration must not emit another receipt');

 const silverBefore=B.c.silver,xpBefore=B.c.xp,bagBefore=JSON.stringify(B.c.bag),resourceBefore=B.c.resource;
 y.enemies.at(-1).hp=0;y.enemies.at(-1).alive=false;B.h.finish();assert.equal(B.c.stats.kills,killed);assert.equal(B.c.silver,silverBefore);assert.equal(B.c.xp,xpBefore);assert.equal(JSON.stringify(B.c.bag),bagBefore);assert.equal(B.c.resource,resourceBefore);
 y=B.h.state();y.round++;y.cardsPlayedThisTurn=0;y.turnCards=[];B.h.plan();assert.notEqual(y.enemies[0].intent.type,'enemy_revive');
 // Rewardless revival is also settled without duplicated loot by engine-side recovery.
 const R=await create(53);let rr=group(R,['plague-witch','ash-wolf','cursed-alchemist']);rr.enemies[1].hp=0;rr.enemies[1].alive=false;R.h.finish();rr=R.h.state();rr.round++;rr.cardsPlayedThisTurn=0;rr.turnCards=[];R.h.plan();R.h.enemyTurn(rr.enemies[0]);const index=rr.enemies.at(-1).index;
 rr.enemies[index].hp=0;rr.enemies[index].alive=false;R.h.save();const expectedReward={xp:R.c.xp,silver:R.c.silver,kills:R.c.stats.kills,bag:JSON.stringify(R.c.bag)};
 const recoveredEcho=R.engine.sanitizeActiveStage(R.c.id);assert.deepEqual(recoveredEcho.processed,[index]);assert.deepEqual({xp:R.c.xp,silver:R.c.silver,kills:R.c.stats.kills,bag:JSON.stringify(R.c.bag)},expectedReward);
 // The stage-clear reward remains exactly once even when the revived echo
 // happens to outlive the caster: compare the full same canonical group.
 async function completeGroup(withRevival){
  const f=await create(53);let state=group(f,['plague-witch','ash-wolf','cursed-alchemist']);
  state.enemies[1].hp=0;state.enemies[1].alive=false;f.h.finish();
  state=f.h.state();
  if(withRevival){state.round++;state.cardsPlayedThisTurn=0;state.turnCards=[];f.h.plan();f.h.enemyTurn(state.enemies[0]);assert.equal(state.enemies.length,4);}
  for(const index of withRevival?[0,2,3]:[0,2]){
   state=f.h.state();const enemy=state.enemies.find(e=>e.index===index);enemy.hp=0;enemy.alive=false;f.h.finish();
  }
  assert.ok(!f.c.run.stage);assert.equal(f.c.progress.highestEver,53);
  const items=f.c.bag.map(i=>[i.type,i.rarity||'',i.quantity||1].join(':')).sort();
  return {kills:f.c.stats.kills,silver:f.c.silver,xp:f.c.xp,level:f.c.level,resource:f.c.resource,items};
 }
 assert.deepEqual(await completeGroup(true),await completeGroup(false),'revival cannot change canonical total rewards');
 // Another corpse cannot be added once all seven canonical slots are occupied.
 const cap=await create(53);let cb=group(cap,['plague-witch','ash-wolf','cursed-alchemist','ash-wolf','cursed-alchemist','ash-wolf','cursed-alchemist']);cb.enemies[1].hp=0;cb.enemies[1].alive=false;cap.h.finish();cb=cap.h.state();cb.round++;cb.cardsPlayedThisTurn=0;cb.turnCards=[];cap.h.plan();assert.notEqual(cb.enemies[0].intent.type,'enemy_revive');

 const real=await create(18);real.qa.endTurn();let realBattle=real.h.state();assert.equal(realBattle.round,2);
 const actualLeader=realBattle.enemies.find(e=>e.intent?.type==='enemy_fuse');assert.ok(actualLeader,'generated floor 18 features the actual ash pair');
 real.qa.endTurn();realBattle=real.h.state();assert.ok(realBattle.enemies.some(e=>e.fusedEnemy),'real enemy queue consumes the original ritual');assert.equal(real.visualReceipts.filter(r=>r.kind==='fusion').length,1);
 const realN=await create(53);let nb=realN.h.state();const corpse=nb.enemies.find(e=>e.mobId==='ash-wolf');assert.ok(corpse);corpse.hp=1;corpse.shield=0;
 realN.qa.setTarget(corpse.index);let strike=realN.c.hand.find(x=>x.id==='strike');if(!strike){const i=realN.c.deck.findIndex(x=>x.id==='strike');assert.ok(i>=0);strike=realN.c.deck.splice(i,1)[0];realN.c.hand.push(strike);}
 realN.c.currentEnergy=3;realN.qa.playCard(realN.c.hand.indexOf(strike));assert.ok(realN.c.run.stage.killedIndices.includes(corpse.index));
 realN.c.run.playerHp=realN.engine.maxHp(realN.c);realN.qa.endTurn();nb=realN.h.state();assert.ok(nb.enemies.some(e=>e.intent?.type==='enemy_revive'),'generated floor 53 has a real witch ritual');
 realN.c.run.playerHp=realN.engine.maxHp(realN.c);realN.qa.endTurn();nb=realN.h.state();assert.ok(nb.enemies.some(e=>e.revivedFromIndex===corpse.index),'real queue revived a killed mob');assert.equal(realN.visualReceipts.filter(r=>r.kind==='revive').length,1);
 console.log('Enemy transformations runtime: stable telegraphs, exact merged HP, two deferred rewards, restore, interruption, one rewardless revived corpse PASS');
})().catch(err=>{console.error(err);process.exitCode=1});
