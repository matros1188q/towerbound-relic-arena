'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const root=process.env.TB_ROOT||process.cwd(),read=n=>fs.readFileSync(path.join(root,n),'utf8'),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{},copy=x=>JSON.parse(JSON.stringify(x));
function element(){return{style:{setProperty:noop,removeProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false},remove:noop};}
async function fixture({prove=true,legacy=false}={}){
 const r=element(),body=element(),engine=createEngine(copy(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const calls={save:0,queue:0,publish:0,flush:0,storage:0},listeners={},local=new Map(),timers=[];let fail=false,saved=null;
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>{local.set(k,v);calls.storage++}},setTimeout:fn=>{timers.push(fn);return timers.length},clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:(name,fn)=>{(listeners[name]??=[]).push(fn)},scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:value=>{calls.save++;if(fail)throw Error('QA disk full');saved=copy(value);return true},load:()=>saved},TowerboundCloud:{signedIn:true,queueSave:()=>calls.queue++,flushSave:()=>calls.flush++},TowerboundOnline:{queuePublish:()=>calls.publish++}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['tower-expedition-map','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',`window.rematchHooks={state:()=>battle,engine:()=>engine,session:()=>trainingSession,save,kill:finishCurrentEnemy,death:endFromDamage,finish:finishTraining,battleScreen,play:playCard,flush:flushPendingCardAction,preview:(c,n)=>typeof bossRematchPlan==="function"?bossRematchPlan(c,n):null,start:n=>typeof startBossRematch==="function"?startBossRematch(n):false,markup:c=>typeof bossRematchMarkup==="function"?bossRematchMarkup(c):"",training:startTraining,profile:openProfileTab};boot();`),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',25);
 const c=engine.state.characters[0],floor=10;c.progress.currentStage=floor;c.progress.highestEver=floor-1;c.run.active=true;
 if(prove){engine.beginStage(c.id,floor);const n=c.run.stage.mobs.length;for(let i=0;i<n;i++)engine.finishEnemy(c.id,{targetIndex:i});if(c.run.pendingRelicChoices?.length)engine.claimRelic(c.id,c.run.pendingRelicChoices[0]);}
 if(legacy){c.progress.checkpointRewards=[{stage:20,silver:350,claimedAt:12345}];c.progress.highestEver=20;}
 c.run.playerHp=Math.floor(engine.maxHp(c)*.67);c.silver=901;engine.state.account.diamonds=42;ctx.rematchHooks.profile('skills');
 return{c,engine,h:ctx.rematchHooks,qa,ctx,calls,listeners,timers,setFail:x=>fail=x,saved:()=>saved};
}
const snap=f=>JSON.stringify(f.engine.state),withoutMark=f=>{const x=copy(f.engine.state);delete x.characters[0].bossRematchVictories;return JSON.stringify(x);};
test('real proven floor only, accurate archetype and harder stats, no real state mutation while practicing',async()=>{
 const f=await fixture(),before=snap(f);assert.ok(f.h.preview(f.c,10));assert.equal(f.h.preview(f.c,20),null);assert.equal(f.h.start(20),false);
 assert.match(f.h.markup(f.c),/Королева Бездны/);assert.match(f.h.markup(f.c),/без опыта, добычи/);
 assert.equal(f.h.start(10),true);assert.notEqual(f.h.engine(),f.engine);assert.equal(f.h.session().rematch.bossId,'abyss-queen');
 const c=f.h.engine().state.characters[0],mob=c.run.stage.mobs[0],state=f.h.state();
 assert.equal(mob.name,balance.bosses.archetypes[0].name);assert.equal(mob.trialHpMultiplier,1.15);assert.equal(mob.trialDamageMultiplier,1.1);assert.equal(state.enemies[0].bossArchetype,'abyss-queen');
 const base=f.h.engine().getEnemyStats(c.id,10,{...mob,trialHpMultiplier:1,trialDamageMultiplier:1}),hard=f.h.engine().getEnemyStats(c.id,10,mob);
 assert.equal(hard.hp,Math.round(base.hp*1.15));assert.equal(hard.damage,Math.round(base.damage*1.1));assert.match(f.h.battleScreen(),/РЕВАНШ/);
 assert.equal(f.h.start(10),false);assert.equal(snap(f),before);f.h.finish('abort');assert.equal(snap(f),before);
});
test('genuine final victory persists one cosmetic receipt only; repeat victory no extra save or reward',async()=>{
 const f=await fixture(),before=snap(f);assert.ok(f.h.start(10));f.ctx.__TB_BALANCE_TEST_MODE=false;f.h.state().enemies[0].hp=0;f.h.kill();
 assert.equal(withoutMark(f),before);assert.equal(f.h.engine(),f.engine);assert.deepEqual(copy(f.c.bossRematchVictories),{version:1,classId:'assassin',receipts:[{floor:10,bossId:'abyss-queen'}]});
 assert.equal(f.calls.save,1);assert.equal(f.calls.queue,1);assert.equal(f.calls.publish,0);assert.deepEqual(f.saved(),copy(f.engine.state));assert.equal(f.engine.getBossRematchCatalog(f.c.id)[0].victory,true);
 const restored=createEngine(balance,{state:copy(f.saved()),random:()=>.25});assert.equal(restored.getBossRematchCatalog(f.c.id)[0].victory,true);
 f.ctx.__TB_BALANCE_TEST_MODE=true;assert.ok(f.h.start(10));f.ctx.__TB_BALANCE_TEST_MODE=false;f.h.state().enemies[0].hp=0;f.h.kill();assert.equal(f.calls.save,1);assert.equal(f.calls.queue,1);assert.equal(withoutMark(f),before);
});
test('forged generic win, partial boss kill, death, abort, bfcache and generic practice never record victory',async()=>{
 for(const mode of ['fake','partial','loss','abort','pagehide','training']){
  const f=await fixture(),before=snap(f);
  assert.equal(mode==='training'?f.h.training('boss',10):f.h.start(10),true);
  if(mode==='fake')f.h.finish('win');
  if(mode==='partial'){const b=f.h.state(),c=f.h.engine().state.characters[0];b.enemies.push({...b.enemies[0],index:1,id:'qa-add',type:'normal',role:'normal',hp:50,maxHp:50,alive:true});c.run.stage.mobs.push({index:1,type:'normal',role:'normal'});b.enemies[0].hp=0;f.h.kill();assert.ok(f.h.state());f.h.finish('abort');}
  if(mode==='loss')f.h.death();if(mode==='abort')f.h.finish('abort');
  if(mode==='pagehide'){f.h.play(0);const stale=f.timers.at(-1);for(const cb of f.listeners.pagehide||[])cb({persisted:true});for(const cb of f.listeners.pageshow||[])cb({persisted:true});stale();}
  if(mode==='training'){f.h.state().enemies[0].hp=0;f.h.kill();}
  assert.equal(snap(f),before,mode);assert.equal(f.engine.getBossRematchCatalog(f.c.id)[0].victory,false);assert.equal(f.calls.save,0);
 }
});
test('failed local receipt write restores exact real state and does not queue cloud save',async()=>{
 const f=await fixture(),before=snap(f);assert.equal(f.h.start(10),true);f.setFail(true);f.ctx.__TB_BALANCE_TEST_MODE=false;f.h.state().enemies[0].hp=0;f.h.kill();assert.equal(snap(f),before);assert.equal(f.calls.save,1);assert.equal(f.calls.queue,0);assert.equal(f.engine.getBossRematchCatalog(f.c.id)[0].victory,false);
});
