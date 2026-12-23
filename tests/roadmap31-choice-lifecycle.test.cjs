'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=process.env.TB_TEST_ROOT||path.join(__dirname,'..'),read=name=>fs.readFileSync(name==='rpg-rework-ui.js'&&process.env.TB_TEST_UI?process.env.TB_TEST_UI:path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,focus:noop,hasAttribute:()=>false,removeAttribute:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch,snapshot=null){
 const listeners={},timeouts=[],r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:(fn)=>{timeouts.push(fn);return timeouts.length;},clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:(type,fn)=>{listeners[type]=fn},scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>snapshot?structuredClone(snapshot):null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,play:playCard,accept:acceptCardChoice,cancel:cancelCardChoice,resumeSaved:()=>{screen="battle";render();},pause:pauseForFocusLoss,resume:resumeAfterFocusLoss};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 if(snapshot)return {qa,c:engine.state.characters[0],engine,h:ctx.depthHooks,listeners,timeouts};
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,10);
 const c=engine.state.characters[0];c.run.active=true;
 qa.startStage(1);return {qa,c,engine,h:ctx.depthHooks,listeners,timeouts};
}


(async()=>{
 const {qa,c,engine,h,listeners,timeouts}=await create('assassin','bleed');
 const base=structuredClone(qa.cardDatabase().bleed_x_armed);
 c.hand=[{...structuredClone(base),instanceId:'choice-alpha'},{...structuredClone(base),instanceId:'choice-beta'}];
 c.currentEnergy=3;let b=h.state();const enemy=b.enemies.find(e=>e.index===b.targetIndex);
 enemy.hp=enemy.maxHp=10000;
 const original=JSON.stringify(c.hand),hp=enemy.hp,count=b.cardsPlayedThisTurn||0;
 assert(h.play(0));assert.equal(b.pendingCardChoice.phase,'open');assert.equal(b.isCardAnimating,false);
 const first=structuredClone(b.pendingCardChoice);
 assert.equal(JSON.stringify(c.hand),original);assert.equal(c.currentEnergy,3);assert.equal(enemy.hp,hp);
 assert.equal(JSON.stringify(c.run.stage.uiBattleSnapshot.combatState.pendingCardChoice),JSON.stringify(first));
 h.pause();assert.equal(h.state().cardsPlayedThisTurn,count);assert.equal(c.currentEnergy,3);assert.equal(h.state().paused,true);
 assert.equal(h.state().pendingCardChoice.token,first.token);
 h.resume();assert.equal(h.state().pendingCardChoice.token,first.token);
 assert(h.restore(c));b=h.state();assert.equal(b.pendingCardChoice.token,first.token);assert.equal(c.currentEnergy,3);assert.equal(JSON.stringify(c.hand),original);
 assert(h.cancel(first.token));assert.equal(b.pendingCardChoice,undefined);assert.equal(c.currentEnergy,3);
 assert(h.play(0));const second=structuredClone(b.pendingCardChoice);assert.notEqual(first.token,second.token);
 assert(!h.accept(first.token,'alternate'),'old token cannot accept newly open pending modal');
 assert(h.accept(second.token,'alternate'));assert.equal(b.pendingCardChoice.phase,'accepted');assert.equal(b.isCardAnimating,true);
 assert(!h.accept(second.token,'alternate'),'repeated click cannot enqueue');
 const stale=timeouts[timeouts.length-1],acceptedDisk=structuredClone(engine.state);
 // Fresh VM simulates a hard process restart after accepted intent was saved,
 // before the old animation callback ran. Explicit Continue renders the same
 // arena and resumes exactly that mode once, not the chooser.
 const fresh=await create('assassin','bleed',acceptedDisk),fb=fresh.h.state();
 assert.equal(fb.pendingCardChoice.phase,'accepted');assert.equal(fb.pendingCardChoice.acceptedMode,'alternate');assert.equal(fresh.c.currentEnergy,3);
 fresh.h.resumeSaved();assert.equal(fresh.h.state().isCardAnimating,true);
 fresh.h.pause();assert.equal(fresh.h.state().cardsPlayedThisTurn,count+1);assert.equal(fresh.c.currentEnergy,1);assert.equal(fresh.c.hand[0].instanceId,'choice-beta');assert.equal(fresh.h.state().pendingCardChoice,undefined);
 fresh.h.resume();fresh.listeners.pagehide();assert.equal(fresh.h.state().cardsPlayedThisTurn,count+1);
 h.pause();b=h.state();assert.equal(b.pendingCardChoice,undefined);assert.equal(b.cardsPlayedThisTurn,count+1);assert.equal(c.currentEnergy,1);assert.equal(c.hand.length,1);assert.equal(c.hand[0].instanceId,'choice-beta');
 const savedAfter=c.run.stage.uiBattleSnapshot;assert.equal(savedAfter.combatState.pendingCardChoice,undefined);
 h.resume();stale();listeners.pagehide();assert.equal(h.state().cardsPlayedThisTurn,count+1);assert.equal(c.currentEnergy,1);
 assert(h.restore(c));assert.equal(h.state().pendingCardChoice,undefined);assert.equal(h.state().cardsPlayedThisTurn,count+1);assert.equal(c.hand[0].instanceId,'choice-beta');
 console.log('Roadmap 31 real lifecycle: open persists without spend, focus/reload restore exact token, cancel stale, accepted blur/pagehide exactly once');
})().catch(err=>{console.error(err);process.exitCode=1});
