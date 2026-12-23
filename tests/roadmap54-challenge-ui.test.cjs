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
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,engine:()=>engine,start:startTraining,finish:finishTraining,kill:finishCurrentEnemy,death:endFromDamage,save,play:playCard,flush:flushPendingCardAction,profile:openProfileTab,damage:damagePlayerHp,startTower:startTowerFloor,finishTower:finishTowerFloor};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);
 const c=engine.state.characters[0];c.run.active=true;ctx.depthHooks.profile('skills');
 return {qa,c,engine,h:ctx.depthHooks,ctx,calls,listeners,local,timers,setLoad:value=>{loaded=value}};
}

function assertState(actual,saved){const paths=[];function diff(a,b,p){if(JSON.stringify(a)===JSON.stringify(b))return;if(!a||!b||typeof a!=="object"||typeof b!=="object"){paths.push(p);return;}for(const k of new Set([...Object.keys(a),...Object.keys(b)]))diff(a[k],b[k],p+"."+k);}diff(actual,JSON.parse(saved),"$");assert.deepEqual(paths,[]);}
(async()=>{
 const {qa,c,engine,h,calls,ctx,listeners}=await create();c.level=55;c.run.active=true;c.progress.currentStage=20;c.progress.highestEver=19;const results=[],aborts=[];
 ctx.TowerboundEndgame={towerFloorResult:(...x)=>results.push(x),towerFloorAbort:(...x)=>aborts.push(x)};
 const saved=JSON.stringify(engine.state),baselineCalls=JSON.stringify(calls),attempt={challenge:'iron',floor:10};
 assert(h.startTower({floor:10,kind:'boss',name:'QA',hp:10000,damage:100,playerHp:engine.maxHp(c),challenge:'iron',attempt}));
 assert.notEqual(h.engine(),engine,'challenge must use a detached engine even with main expedition active');
 const practice=h.engine().state.characters[0];assert.notEqual(practice,c);assert.equal(practice.run.stage.temporaryEncounterType,'tower');assert.equal(practice.run.stage.endlessChallengeMode,'iron');
 assert.equal(qa.usePotion(),false);assertState(engine.state,saved);assert.equal(JSON.stringify(calls),baselineCalls);
 h.damage(practice,3);h.finishTower(true);assert.equal(h.engine(),engine);assertState(engine.state,saved);assert.equal(results.length,1);assert.equal(results[0][2],attempt);assert.equal(JSON.stringify(calls),baselineCalls);
 assert(h.startTower({floor:10,kind:'boss',name:'QA',hp:10000,damage:100,playerHp:engine.maxHp(c),challenge:'fury',attempt:{challenge:'fury'}}));
 for(const cb of listeners.pagehide||[])cb();assert.equal(h.engine(),engine);assert.equal(h.state(),null);assert.equal(aborts.length,1);assertState(engine.state,saved);assert.equal(JSON.stringify(calls),baselineCalls);
 console.log('actual challenge card arena cloned, potion denied, victory/abort restore model exactly and no main save');
})().catch(err=>{console.error(err);process.exitCode=1;});
