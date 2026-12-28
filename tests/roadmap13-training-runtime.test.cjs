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
 let seed=0x13ba17;const seededMath=Object.create(Math);seededMath.random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};ctx.Math=seededMath;
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,engine:()=>engine,start:startTraining,finish:finishTraining,kill:finishCurrentEnemy,death:endFromDamage,save,play:playCard,flush:flushPendingCardAction,profile:openProfileTab,damage:damagePlayerHp};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);
 const c=engine.state.characters[0];c.run.active=true;ctx.depthHooks.profile('skills');
 return {qa,c,engine,h:ctx.depthHooks,ctx,calls,listeners,local,timers,setLoad:value=>{loaded=value}};
}
(async()=>{
 const {qa,c,engine,h,ctx,calls,listeners,timers,setLoad}=await create();
 c.silver=901;c.run.playerHp=Math.max(1,Math.floor(engine.maxHp(c)*.45));
 c.run.lastPotionStage=1;c.run.snapshot={stage:1,hp:c.run.playerHp,silver:c.silver,deck:structuredClone(c.deck)};
 engine.state.account.diamonds=42;engine.state.account.ghosts=[{id:'real-ghost'}];
 c.stats.kills=7;c.combatLog=[{event:'real log'}];c.daily={date:'fixture',progress:{kill:4}};c.weekly={progress:{kill:3}};
 const original=JSON.stringify(engine.state),baseCalls=JSON.stringify(calls);
 assert.equal(h.start('invalid',1),false);assert.equal(h.start('boss',251),false);
 function assertRealUnchanged(label){assert.equal(JSON.stringify(engine.state),original,label);assert.equal(ctx.TowerboundRework,engine,'global engine identity');assert.equal(JSON.stringify(calls),baseCalls,label+' persistent side effects');}
 assert.equal(h.start('normal',1),true);assert.ok(ctx.TowerboundReworkUI.isTraining());
 assert.notEqual(h.engine(),engine);assert.notEqual(h.engine().state.characters[0],c);assert.equal(ctx.TowerboundReworkUI.inspect(),null);
 const practice=h.engine().state.characters[0];
 assert.equal(practice.run.stage.temporaryEncounterType,'training');
 assert.equal(h.start('normal',1),false,'cannot start twice');
 const pot=practice.bag.find(item=>item.type==='healing_potion'),qty=pot.quantity;
 practice.run.playerHp=Math.max(1,Math.floor(h.engine().maxHp(practice)*.4));
 assert.equal(qa.usePotion(),true);assert.equal(pot.quantity,qty-1,'real engine potion path on clone');
 assert.equal(c.bag.find(item=>item.type==='healing_potion').quantity,qty);
 const index=practice.hand.findIndex(card=>Number(card.cost)<=practice.currentEnergy&&!card.effects?.unplayable&&card.type!=='curse'&&card.type!=='status'&&card.type!=='attack');
 assert.ok(index>=0);qa.playCard(index);assert.ok(h.state()?.cardsPlayedThisTurn>=1,'real card resolves on clone');
 assertRealUnchanged('after practice potion, card and log');
 // Use real battle-mod cards to prove that permanent source card objects stay untouched.
 const buff={...require(path.join(root,'cards-battle-mods.js')).cards.whetstone,instanceId:'practice-whetstone'};
 const support={id:'defend',name:'Защита',type:'defense',cost:1,effects:{block:5},instanceId:'practice-target'};
 practice.hand=[buff,support];practice.currentEnergy=3;qa.playCard(0);
 assert.equal(support.battleBonus.block,2,'actual battle-only card modification stays on the cloned hand');
 assert.ok(practice.exhaustPile.some(card=>card.id==='whetstone'),'actual exhaust pile is separate');
 assertRealUnchanged('after battle card modifications');
 // Forced effect error must roll back to the practice snapshot, never the real disk state.
 const diskBefore=JSON.stringify(practice);
 const method=h.engine().getCombatStats;
 h.play(0);h.engine().getCombatStats=(...args)=>{h.engine().getCombatStats=method;throw new Error('forced practice card failure');};
 h.flush();assert.ok(ctx.TowerboundReworkUI.isTraining());assert.equal(JSON.stringify(h.engine().state.characters[0]),diskBefore,'practice rollback uses memory snapshot');assertRealUnchanged('practice rollback');

 ctx.__TB_BALANCE_TEST_MODE=false;h.save();ctx.__TB_BALANCE_TEST_MODE=true;assertRealUnchanged('practice save skipped');
 assert.equal(h.finish('abort'),true);assert.equal(h.finish('abort'),false);assertRealUnchanged('abort');assert.equal(h.engine(),engine);
 assert.equal(h.start('elite',4),true);h.state().enemies[0].hp=0;h.kill();assert.equal(h.state(),null);assertRealUnchanged('victory');
 assert.equal(h.start('boss',10),true);const b=h.state();b.enemies.push({...b.enemies[0],index:1,id:'qa-add',type:'normal',role:'normal',hp:50,maxHp:50,alive:true});h.engine().state.characters[0].run.stage.mobs.push({index:1,type:'normal',role:'normal'});b.enemies[0].hp=0;h.kill();
 assert.ok(h.state(),'partial victory leaves training active');assert.equal(h.state().targetIndex,1);assertRealUnchanged('partial victory');
 h.death();assert.equal(h.engine(),engine);assertRealUnchanged('death');
 assert.equal(h.start('normal',1),true);h.play(0);assert.equal(h.state().isCardAnimating,true);
 const stale=timers[timers.length-1];assert.equal(h.finish('abort'),true);
 assert.equal(h.start('normal',1),true);const nextBefore=JSON.stringify(h.engine().state);stale();
 assert.equal(JSON.stringify(h.engine().state),nextBefore,'stale practice card cannot mutate the next practice');assertRealUnchanged('stale callback');
 h.play(0);assert.equal(h.state().isCardAnimating,true);
 for(const fn of listeners.pagehide||[])fn({persisted:true});
 assert.equal(h.state(),null);assert.equal(h.engine(),engine);assertRealUnchanged('pagehide with an accepted practice card');
 for(const fn of listeners.pageshow||[])fn({persisted:true});assertRealUnchanged('bfcache resume');
 assert.equal(h.start('normal',1),true);const server=JSON.parse(original);server.characters[0].silver=9999;setLoad(server);
 for(const fn of listeners['towerbound-cloud-restore']||[])fn();
 assert.equal(h.state(),null);assert.equal(h.engine(),engine);assert.equal(engine.state.characters[0].silver,9999);
 assert.equal(ctx.TowerboundReworkUI.isTraining(),false);
 console.log('Roadmap 13 training: cloned engine, real potion/card use, save guard, win/loss/abort, duplicate, pagehide, cloud restore passed.');
})().catch(error=>{console.error(error);process.exitCode=1});
