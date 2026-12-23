'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=process.env.TB_TEST_ROOT||path.join(__dirname,'..'),read=name=>fs.readFileSync(name==='rpg-rework-ui.js'&&process.env.TB_TEST_UI?process.env.TB_TEST_UI:path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,focus:noop,hasAttribute:()=>false,removeAttribute:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch,snapshot=null){
 const receipts=[],listeners={},timeouts=[],r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:(fn)=>{timeouts.push(fn);return timeouts.length;},clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:(type,fn)=>{listeners[type]=fn},scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>snapshot?structuredClone(snapshot):null}};
 ctx.TowerboundVisual210Cards={capture:()=>({mock:true}),accepted:(r,pile)=>receipts.push(pile),captureTurn:()=>({mock:true}),endTurn:(r,piles)=>receipts.push(['turn',JSON.parse(JSON.stringify(piles))]),sync:noop};ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,play:playCard,flush:flushPendingCardAction,end:endPlayerTurn,accept:acceptCardChoice,cancel:cancelCardChoice,resumeSaved:()=>{screen="battle";render();},pause:pauseForFocusLoss,resume:resumeAfterFocusLoss};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 if(snapshot)return {qa,c:engine.state.characters[0],engine,h:ctx.depthHooks,listeners,timeouts,receipts};
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,10);
 const c=engine.state.characters[0];c.run.active=true;
 qa.startStage(1);return {qa,c,engine,h:ctx.depthHooks,listeners,timeouts,receipts};
}



(async()=>{
 const {qa,c,h,receipts}=await create('assassin','bleed');
 const b=h.state(),enemy=b.enemies.find(e=>e.index===b.targetIndex);enemy.hp=enemy.maxHp=100000;
 const strike=structuredClone(qa.cardDatabase().strike),defend=structuredClone(qa.cardDatabase().defend);
 c.currentEnergy=3;c.hand=[{...strike,instanceId:'fx-strike'}, {...defend,exhaust:true,instanceId:'fx-exhaust'}, {...strike,instanceId:'fx-discard-turn'}, {...defend,ethereal:true,instanceId:'fx-ethereal-turn'}, {...defend,retain:true,instanceId:'fx-retained'}];
 assert(h.play(0));assert.deepEqual(receipts,[],'no receipt before actual resolve');
 assert(!h.play(0),'double tap blocked');h.flush();assert.deepEqual(receipts,['discard']);assert.ok(c.discard.some(x=>x.instanceId==='fx-strike'));
 assert(h.play(0));h.flush();assert.deepEqual(receipts,['discard','exhaust']);assert.ok(c.exhaustPile.some(x=>x.instanceId==='fx-exhaust'));
 h.end();assert.deepEqual(receipts[2],['turn',[{index:0,pile:'discard'},{index:1,pile:'exhaust'}]]);assert.ok(c.hand.some(x=>x.instanceId==='fx-retained'));
 console.log('Visual210 actual resolver: no premature receipt, double tap, true discard/exhaust, accepted end/retained');
})().catch(err=>{console.error(err);process.exitCode=1});
