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
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,engine:()=>engine,start:startTraining,short:startShortExpedition,session:()=>trainingSession,finish:finishTraining,kill:finishCurrentEnemy,death:endFromDamage,save,play:playCard,flush:flushPendingCardAction,profile:openProfileTab,damage:damagePlayerHp};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);
 const c=engine.state.characters[0];c.run.active=true;ctx.depthHooks.profile('skills');
 return {qa,c,engine,h:ctx.depthHooks,ctx,calls,listeners,local,timers,setLoad:value=>{loaded=value}};
}
(async()=>{
 const {qa,c,engine,h,ctx,calls,listeners}=await create();
 const original=JSON.stringify(engine.state),baseCalls=JSON.stringify(calls);
 assert.equal(h.short(),true,'start real isolated short expedition');
 assert.equal(h.session().short.picks.length,4,'four randomized class cards');
 assert.equal(h.short(),false,'cannot start another while active');
 const chosen=h.session().short.picks.slice();
 for(let i=1;i<=5;i++){
   assert.equal(h.session().short.round,i);
   assert.deepEqual(Array.from(h.session().short.picks),Array.from(chosen));
   assert.notEqual(h.engine(),engine);
   const practice=h.engine().state.characters[0];
   assert.ok([...practice.deck,...practice.hand].some(card=>chosen.includes(card.id)));
   if(i===1){assert.equal(qa.usePotion(),false);practice.run.playerHp=100;}
   if(i===2)assert.equal(practice.run.playerHp,100,'health persists');
   h.state().enemies.forEach(e=>e.hp=0);h.kill();
 }
 assert.equal(h.state(),null);assert.equal(h.engine(),engine);
 assert.equal(JSON.stringify(engine.state),original);
 assert.equal(JSON.stringify(calls),baseCalls);
 assert.equal(h.short(),true);h.death();assert.equal(h.engine(),engine);assert.equal(JSON.stringify(engine.state),original);
 assert.equal(h.short(),true);for(const cb of listeners.pagehide||[])cb({persisted:true});assert.equal(h.engine(),engine);assert.equal(JSON.stringify(engine.state),original);
 console.log('Short expedition: 5 actual training transitions, random deck, carried HP, no main writes, death/reload restoration');
})().catch(error=>{console.error(error);process.exitCode=1;});
