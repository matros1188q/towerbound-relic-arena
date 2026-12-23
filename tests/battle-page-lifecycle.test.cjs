'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch){
 const listeners={},timeouts=[],r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:(fn)=>{timeouts.push(fn);return timeouts.length;},clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:(type,fn)=>{listeners[type]=fn},scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,play:playCard,pause:pauseForFocusLoss,resume:resumeAfterFocusLoss};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,10);
 const c=engine.state.characters[0];c.run.active=true;
 qa.startStage(1);return {qa,c,engine,h:ctx.depthHooks,listeners,timeouts};
}

(async()=>{
 const {qa,c,engine,h,listeners,timeouts}=await create('assassin',null);
 const b=h.state();assert.equal(b.cardsPlayedThisTurn,0);c.hand=[0,1,2].map(n=>({id:"defend",instanceId:"qa-defend-"+n,name:"Защита",type:"defense",cost:1,effects:{block:5}}));c.currentEnergy=3;
 const choose=()=>c.hand.findIndex(card=>Number(card.effects?.block)>0 && (Number(card.cost)||0)<=c.currentEnergy);
 const idx=choose();assert.ok(idx>=0,'test fixture contains a defensive card');
 h.play(idx);assert.equal(b.isCardAnimating,true,'card is in the pre-commit animation');
 const delayed=timeouts[timeouts.length-1];
 h.pause();assert.equal(h.state().cardsPlayedThisTurn,1,'backgrounding commits the already accepted card exactly once');
 assert.equal(h.state().paused,true);
 assert.equal(c.run.stage.uiBattleSnapshot.combatState.cardsPlayedThisTurn,1,'committed card persisted in local battle snapshot');
 h.resume();assert.equal(h.state().isCardAnimating,false,'resuming unlocks card input');
 delayed();assert.equal(h.state().cardsPlayedThisTurn,1,'a stale timer cannot repeat the card');
 const idx2=choose();assert.ok(idx2>=0,'another defensive card remains');
 engine.state.account.settings={auto_pause_on_blur:false};
 h.play(idx2);assert.ok(h.state().isCardAnimating);listeners.pagehide();
 assert.equal(h.state().cardsPlayedThisTurn,2,'pagehide commits even if auto-pause is disabled');
 assert.equal(c.run.stage.uiBattleSnapshot.combatState.cardsPlayedThisTurn,2);
 assert.equal(h.restore(c),true);assert.equal(h.state().cardsPlayedThisTurn,2,'restore keeps exact count of accepted cards');
 assert.equal(h.state().isCardAnimating,false,'reloaded battle never retains animation lock');
 console.log('Safari lifecycle: focus loss, stale timer, pagehide and exact card snapshot passed.');
})().catch(error=>{console.error(error);process.exitCode=1});
