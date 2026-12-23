'use strict';
// Isolated engine fixtures only: no user state, network or filesystem writes.
const assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const root=process.env.TOWERBOUND_REPO||process.cwd(),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture({floor=1,highest=floor+10,hp,difficulty='normal',strong=true}={}){
 const E=createEngine(clone(config),{random:()=>.5,now:()=>Date.UTC(2026,11,23)});
 E.createCharacter('Auto QA','assassin');const c=E.state.characters[0];E.setDifficulty(c.id,difficulty);
 c.progress.highestEver=highest;c.progress.currentStage=floor;c.run.active=true;c.run.playerHp=hp??E.maxHp(c);c.legacyBonus=0;c.legacyBonusUntil=0;c.bag=[];
 c.deck=[{id:'qa-only',instanceId:'qa-only',type:strong?'attack':'skill',cost:strong?0:3,effects:strong?{damage:10000}: {}}];c.hand=[];c.discard=[];c.exhaustPile=[];
 const offered=E.runModifierOptions(c.id);if(offered.length)E.setRunModifier(c.id,offered[0].id);
 return{E,c};
}
function resources(c){return clone({xp:c.xp,kills:c.stats.kills,silver:c.silver,bag:c.bag,relics:c.relics,itemsFound:c.stats.items_found||0,found:c.run.foundItemIds,weekly:c.weekly?.progress||{},daily:c.daily?.progress||{},cardIds:c.deck.map(x=>x.instanceId).sort(),highest:c.progress.highestEver,bonus:c.run.bonusReward??null,pendingCards:c.pendingCardReward??null,pendingRelics:c.run.pendingRelicChoices??null})}
function replay(f,maxStages=1){return f.E.autoBattle(f.c.id,{maxStages})}
function enemyXp(mob,floor){const x=config.xp_curve.mob_xp,key=mob.type==='elite'?'elite':mob.type==='boss'?'boss':'normal';return (x[key+'_base']+floor*x[key+'_per_stage'])*(floor<=15?config.xp_curve.early_mob_xp_multiplier:1);}
test('legacy replay cap preserves high−10 and cannot award first-clear; configured half XP and no extra reward',()=>{
 const f=fixture(),{E,c}=f,plan=E.stagePlan(c,1),xpFactor=E.xpMultiplier(c,1,{auto:true});
 assert.equal(config.auto_battle.experience_multiplier,.5);assert.equal(xpFactor,.5*E.xpMultiplier(c,1,{auto:false})/config.xp_curve.replay_multiplier,'auto base factor exactly 0.5');
 const prior=resources(c),expected=Math.round((plan.mobs.reduce((sum,m)=>sum+enemyXp(m,1),0)+config.xp_curve.stage_clear_xp.base+config.xp_curve.stage_clear_xp.per_stage)*xpFactor);
 const result=replay(f,250);assert.equal(result.cleared,1);assert.equal(result.xp,expected);assert.equal(c.progress.currentStage,2);
 const after=resources(c);assert.equal(after.xp-prior.xp,expected);assert.equal(after.kills-prior.kills,plan.mobs.length);assert.deepEqual({...after,xp:prior.xp,kills:prior.kills},prior,'only legacy XP and real kill count are awarded; no extra rewards');
 assert.equal(replay(f,250).cleared,0);assert.deepEqual(resources(c),after,'cap cannot award again');
});
test('manual boss, hardcore, and existing manual stage guard preserved',()=>{
 const f=fixture({floor:9,highest:50});const r=replay(f,250);assert.equal(r.cleared,1);assert.equal(f.c.progress.currentStage,10);assert.match(r.stopped,/босс/i);const before=resources(f.c);assert.equal(replay(f,250).cleared,0);assert.deepEqual(resources(f.c),before);
 const hard=fixture({difficulty:'hardcore'});assert.throws(()=>replay(hard),/Хардкор/);assert.equal(hard.c.progress.currentStage,1);
 const busy=fixture();busy.E.beginStage(busy.c.id,1);assert.throws(()=>replay(busy),/ручного боя/);assert.equal(busy.c.progress.currentStage,1);
});
test('configured maxStages limits batch even when more replay floors unlocked',()=>{const f=fixture({highest:80});const r=replay(f,2);assert.equal(r.cleared,2);assert.equal(f.c.progress.currentStage,3);assert.equal(f.c.progress.highestEver,80)});

test('RED: HP0 from actual failed auto replay must not become free full HP/reward on retry; normal death/checkpoint once',()=>{
 const f=fixture({floor:13,highest:30,hp:1,strong:false}),{E,c}=f;
 c.run.snapshot={stage:11,hp:Math.round(E.maxHp(c)*.71),silver:c.silver,deck:clone(c.deck),relics:clone(c.relics),gear:clone(c.gear),createdAt:Date.UTC(2026,11,23)};
 const expectedHp=c.run.snapshot.hp,prior=resources(c),failed=replay(f);
 assert.equal(failed.cleared,0);assert.equal(failed.failedStage,13);assert.equal(failed.xp,0);assert.equal(c.stats.kills,prior.kills);assert.equal(c.xp,prior.xp);
 if(c.run.playerHp===0){
  // Pending death is acceptable until the real death confirmation. A second replay must be blocked BEFORE it can restore HP/spend/award.
  c.deck=[{id:'qa-strong-retry',instanceId:'qa-strong-retry',type:'attack',cost:0,effects:{damage:10000}}];const failedState=resources(c);let retry;try{retry=replay(f)}catch(err){assert.match(err.message,/смерт|здоров|погиб|жизн|заверш/i)}
  if(retry)assert.equal(retry.cleared,0,'dead hero cannot replay');
  assert.equal(c.run.playerHp,0,'failed retry must not refill HP');assert.equal(c.progress.currentStage,13);assert.deepEqual(resources(c),failedState);
  E.confirmDeath(c.id);
 }
 // An implementation that immediately settles genuine death is acceptable too,
 // but restoration MUST be the canonical checkpoint path, not simulator defaults.
 assert.ok(c.lastDeath?.checkpointRestored);assert.equal(c.lastDeath.checkpointStage,11);assert.equal(c.lastDeath.livesLost,1);assert.equal(c.progress.currentStage,11);assert.equal(c.run.playerHp,expectedHp);assert.equal(c.xp,prior.xp);assert.equal(c.stats.kills,prior.kills);
});
test('RED: active replay with pre-existing HP0 is rejected before expenditure or reward',()=>{
 const f=fixture({hp:0}),{c}=f,prior=resources(c);let result;try{result=replay(f)}catch(err){assert.match(err.message,/смерт|здоров|погиб|жизн|заверш/i)}
 if(result)assert.equal(result.cleared,0,'cannot initiate combat with zero HP');assert.equal(c.run.playerHp,0);assert.equal(c.progress.currentStage,1);assert.deepEqual(resources(c),prior);
});

test('live replay stage settlement uses exact old aggregate XP, real kill indices, no extra summon/reward farming',()=>{
 const {E,c}=fixture({floor:13,highest:30});const stage=E.beginAutoReplayStage(c.id),before=resources(c),actual=c.run.stage;
 const expected=Math.round((stage.mobs.reduce((sum,m)=>sum+enemyXp(m,13),0)+config.xp_curve.stage_clear_xp.base+13*config.xp_curve.stage_clear_xp.per_stage)*E.xpMultiplier(c,13,{auto:true}));
 assert.ok(actual.autoReplay);assert.equal(actual.autoReplay.originalMobs.length,actual.mobs.length);
 // New shared manual mechanics can summon enemies. Those genuine enemies must be defeated,
 // but must not expand the original bounded replay XP or kill-count economy.
 actual.mobs.push({index:actual.mobs.length,type:'normal',role:'normal'});
 for(let index=0;index<actual.mobs.length;index++){
  const r=E.finishEnemy(c.id,{targetIndex:index});assert.equal(r.autoReplay,true);assert.equal(r.silver,0);assert.deepEqual(r.loot,[]);
  if(index<actual.mobs.length-1){assert.equal(r.stageComplete,false);assert.equal(r.xp,0);assert.deepEqual(resources(c),before);assert.throws(()=>E.finishEnemy(c.id,{targetIndex:index}),/уже повержен/)}else{assert.equal(r.stageComplete,true);assert.equal(r.xp,expected)}
 }
 assert.equal(c.run.stage,null);assert.equal(c.progress.currentStage,14);assert.deepEqual({...resources(c),xp:before.xp,kills:before.kills},before);assert.equal(c.stats.kills-before.kills,stage.mobs.length);assert.equal(c.xp-before.xp,expected);assert.throws(()=>E.finishEnemy(c.id,{targetIndex:0}),/Нет активного этапа/);
});
test('live replay cannot start with special event, pending reward, active daily, boss/hardcore, or first clear',()=>{
 for(const mut of [c=>{c.run.mapEvents={1:'trial'}},c=>{c.run.pendingChampion={stage:1}},c=>{c.run.dailyChallengeActive=true},c=>{c.run.bonusReward={choices:[{}]}},c=>{c.progress.highestEver=1},c=>{c.progress.currentStage=10;c.progress.highestEver=50}]){
  const {E,c}=fixture();mut(c);assert.ok(E.autoReplayReason(c.id));assert.throws(()=>E.beginAutoReplayStage(c.id));assert.equal(c.run.stage,null);
 }
 const {E,c}=fixture({difficulty:'hardcore'});assert.match(E.autoReplayReason(c.id),/Хардкор/);assert.throws(()=>E.beginAutoReplayStage(c.id));
});
test('live replay death snapshot cannot award a defeated enemy on boot or restart; confirmation restores checkpoint',()=>{
 const {E,c}=fixture({floor:13,highest:30,hp:1});const plan=E.beginAutoReplayStage(c.id);
 c.run.snapshot={stage:11,hp:50,silver:100,deck:clone(c.deck),gear:clone(c.gear),relics:[]};c.run.playerHp=0;
 c.run.stage.uiBattleSnapshot={enemies:plan.mobs.map(m=>({...m,hp:0,alive:false}))};const before=resources(c);
 assert.equal(E.sanitizeActiveStage(c.id).dead,true);assert.ok(c.run.autoReplayDeathPending);assert.equal(c.run.stage.uiBattleSnapshot,undefined);assert.deepEqual(resources(c),before);assert.throws(()=>E.beginStage(c.id,13),/смерть/);assert.throws(()=>E.finishEnemy(c.id,{targetIndex:0}));assert.throws(()=>E.beginAutoReplayStage(c.id));for(const action of [()=>E.useHealingPotion(c.id),()=>E.checkpointHeal(c.id),()=>E.voluntaryRestart(c.id),()=>E.reviveFromDeath(c.id)])assert.throws(action,/смерть/);
 const result=E.confirmDeath(c.id);assert.equal(result.checkpointRestored,true);assert.equal(c.progress.currentStage,11);assert.equal(c.run.playerHp,50);assert.equal(c.run.autoReplayDeathPending,undefined);assert.equal(c.run.stage,null);assert.equal(c.stats.kills,before.kills);const confirmed=resources(c);assert.throws(()=>E.confirmDeath(c.id),/уже подтверждена/);assert.deepEqual(resources(c),confirmed);
});
