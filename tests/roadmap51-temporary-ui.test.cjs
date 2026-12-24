'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=process.env.TB_ROOT||path.join(__dirname,'..'),read=name=>fs.readFileSync(process.env.TB_TRAINING_UI&&name==='rpg-rework-ui.js'?process.env.TB_TRAINING_UI:path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(){
 const r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const calls={save:0,queue:0,publish:0,storage:0,flush:0},listeners={},local=new Map(),timers=[];let loaded=null;
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>{calls.storage++;local.set(k,v)}},setTimeout:fn=>{timers.push(fn);return timers.length},clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:(name,fn)=>{(listeners[name]??=[]).push(fn)},scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:()=>calls.save++,load:()=>loaded},TowerboundCloud:{signedIn:true,queueSave:()=>calls.queue++,flushSave:()=>calls.flush++},TowerboundOnline:{queuePublish:()=>calls.publish++}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace('function notify(message){','function notify(message){window.__dailyNotifications=(window.__dailyNotifications||[]).concat(message);').replace(' boot();',' window.depthHooks={state:()=>battle,engine:()=>engine,start:startTraining,finish:finishTraining,kill:finishCurrentEnemy,death:endFromDamage,save,play:playCard,flush:flushPendingCardAction,profile:openProfileTab,damage:damagePlayerHp,startTower:startTowerFloor,finishTower:finishTowerFloor,startDaily:startDailyBoss};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);
 const c=engine.state.characters[0];c.run.active=true;ctx.depthHooks.profile('skills');
 return {qa,c,engine,h:ctx.depthHooks,ctx,calls,listeners,local,timers,setLoad:value=>{loaded=value}};
}

(async()=>{
 const {qa,c,engine,h,calls}=await create();
 c.run.active=true;c.run.season={id:1,modifier:balance.seasons.modifiers.find(x=>x.id==="boss_no_heal")};c.run.dailyModifier=balance.heroic.map_modifiers.find(x=>x.id==="cursed_levels");c.run.runModifierId="elite_bounty";c.run.lastPotionStage=null;c.run.dailyChallengeActive=true;c.run.mapEvents=Object.fromEntries(Array.from({length:250},(_,i)=>i+1).filter(n=>n%10!==0).map(n=>[n,"altar"]));c.progress.currentStage=5;c.progress.highestEver=4;
 const original=JSON.stringify(c.run),originalCalls=JSON.stringify(calls),hp=Math.round(engine.maxHp(c)*.5),potion=c.bag.find(x=>x.type==="healing_potion"),qty=potion.quantity;
 assert(h.startTower({floor:10,kind:"boss",name:"Тест",hp:10000,damage:100,playerHp:hp,bossNoPotion:false,attempt:{}}));
 assert.equal(c.run.stage.temporaryEncounterType,"tower");assert.equal(c.run.stage.temporaryBossNoPotion,false);assert.equal(c.run.dailyChallengeActive,false);assert.deepEqual(engine.getRunModifierPlan(c.id).activeIds,[]);
 assert.equal(engine.getEnemyStats(c.id,5,c.run.stage.mobs[0]).damage,100);assert.equal(h.state().enemies[0].maxHp,10000);
 assert(qa.usePotion(),"ordinary campaign no-potion season must not leak into neutral Endless");
 assert.equal(potion.quantity,qty-1);assert.equal(JSON.stringify(calls),originalCalls,"temporary battle not persisted");
 h.finishTower(false,{abort:true});assert.equal(JSON.stringify(c.run),original,"original run and campaign conditions restored");assert.equal(h.state(),null);
 c.run.season.modifier=balance.seasons.modifiers.find(x=>x.id==="swift_enemies");c.run.lastPotionStage=null;const before=c.bag.find(x=>x.type==="healing_potion").quantity;
 assert(h.startTower({floor:20,kind:"boss",name:"Тест",hp:10000,damage:100,playerHp:hp,bossNoPotion:true,attempt:{}}));assert.equal(c.run.stage.temporaryBossNoPotion,true);
 assert.equal(qa.usePotion(),false,"Endless locked own season blocks potion despite unrelated campaign season");assert.equal(c.bag.find(x=>x.type==="healing_potion").quantity,before);h.finishTower(false,{abort:true});

 {
 const victory=await create(),{c:dailyHero,engine:dailyEngine,h:dailyHooks,ctx:dailyCtx}=victory;
 dailyHero.silver=10000;dailyHero.run.active=true;dailyHero.run.experience=113;dailyHero.run.completedMapEvents=[];dailyHero.run.mapEvents=Object.fromEntries(Array.from({length:250},(_,i)=>i+1).filter(n=>n%10!==0).map(n=>[n,'altar']));dailyHero.progress.currentStage=5;dailyHero.progress.highestEver=4;
 const before={xp:dailyHero.xp,accountXp:dailyEngine.state.account.xp,silver:dailyHero.silver,diamonds:dailyEngine.state.account.diamonds,run:JSON.stringify(dailyHero.run)};
 dailyHooks.startDaily();assert(dailyHooks.state()?.dailyBoss);assert.equal(dailyHero.silver,before.silver-balance.heroic.daily_boss_cost.silver);assert.equal(dailyHero.run.stage.temporaryEncounterType,'dailyBoss');
 dailyHooks.state().enemies.find(e=>e.index===0).hp=0;dailyHooks.kill();assert.equal(dailyHooks.state(),null);
 const expected=balance.heroic.daily_boss.xp_reward;
 assert.equal(dailyHero.xp,before.xp+expected,'daily boss victory awards XP to live hero');assert.equal(dailyEngine.state.account.xp,before.accountXp+expected);assert.equal(dailyHero.silver,before.silver-balance.heroic.daily_boss_cost.silver+balance.heroic.daily_boss_reward.silver);assert.equal(dailyEngine.state.account.diamonds,before.diamonds+balance.heroic.daily_boss_reward.diamonds);assert.equal(dailyHero.daily.boss.completed,true);assert.equal(dailyHero.daily.boss.won,true);assert.equal(JSON.stringify(dailyHero.run),before.run);assert.match(dailyCtx.__dailyNotifications.at(-1),/Дневной босс повержен/);
 const snapshot=JSON.stringify(dailyEngine.state);dailyHooks.kill();assert.equal(JSON.stringify(dailyEngine.state),snapshot);dailyHooks.startDaily();assert.equal(dailyHooks.state(),null);assert.equal(dailyHero.xp,before.xp+expected);
 const loss=await create();loss.c.silver=10000;loss.c.run.active=true;loss.c.run.completedMapEvents=[];loss.c.run.mapEvents=Object.fromEntries(Array.from({length:250},(_,i)=>i+1).filter(n=>n%10!==0).map(n=>[n,'altar']));const lostXp=loss.c.xp,lostSilver=loss.c.silver,lostDiamonds=loss.engine.state.account.diamonds,lostRun=JSON.stringify(loss.c.run);
 loss.h.startDaily();assert(loss.h.state()?.dailyBoss);loss.h.death();assert.equal(loss.h.state(),null);assert.equal(loss.c.xp,lostXp);assert.equal(loss.c.silver,lostSilver-balance.heroic.daily_boss_cost.silver);assert.equal(loss.engine.state.account.diamonds,lostDiamonds);assert.equal(loss.c.daily.boss.completed,true);assert.equal(loss.c.daily.boss.won,false);assert.equal(JSON.stringify(loss.c.run),lostRun);assert.match(loss.ctx.__dailyNotifications.at(-1),/Дневной босс не побеждён/);
 console.log('PASS actual daily boss UI victory/loss, rewards once, hero/account XP and restored expedition');}

 console.log("PASS actual Endless card arena fixed stats, own potion restriction, ordinary campaign run restore, no temporary save");
})().catch(err=>{console.error(err);process.exitCode=1});
