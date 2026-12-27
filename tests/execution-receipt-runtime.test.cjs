'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=process.env.TB_TEST_ROOT||path.join(__dirname,'..'),read=name=>fs.readFileSync(name==='rpg-rework-ui.js'&&process.env.TB_UI?process.env.TB_UI:path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch){
 const r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-card-history','run-deck-systems','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,hit:applyEnemyHit,make:createCardInstance,ensure:ensureCardDeck,finish:finishCurrentEnemy,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,choose:chooseCombatPosition,offer:maneuverCardOffer,queue:queueCombatManeuver,trigger:triggerReservedReaction,settle:settleCombatManeuvers,positionMultiplier:positionCardMultiplier,mitigate:(enemy,raw)=>mitigatedStrike(live(),enemy,raw,1,engine.getCombatStats(live())),markup:combatManeuverMarkup};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,10);
 const c=engine.state.characters[0];c.run.active=true;
 qa.startStage(1);return {qa,c,engine,h:ctx.depthHooks,ctx};
}



(async()=>{
 async function attempt(hp,maxHp,classId='assassin',branch=null){
  const {c,h,qa,ctx}=await create(classId,branch),b=h.state(),enemy=b.enemies.find(e=>e.alive),receipts=[];
  ctx.TowerboundPveCinema={isActive:()=>true,hit:(actor,damage,type,fatal,fast,crit,max,receipt)=>receipts.push({damage,fatal,receipt}),banner:noop,reaction:noop,clear:noop,clearForecast:noop,sync:noop,log:noop};
  Object.assign(enemy,{hp,maxHp,shield:0,weakness:null,resistance:null,reflectTurns:0,champion:false});
  let card=c.hand.find(x=>x.id==='strike');if(!card){const i=c.deck.findIndex(x=>x.id==='strike');assert.ok(i>=0);card=c.deck.splice(i,1)[0];c.hand.push(card)}
  c.currentEnergy=3;qa.playCard(c.hand.indexOf(card));
  assert.ok(receipts.length,'real attack emits receipt');return receipts[0];
 }
 const low=await attempt(3,100);assert.equal(low.fatal,true);assert.equal(low.receipt.execution,true);
 const high=await attempt(5,5);assert.equal(high.fatal,true);assert.equal(high.receipt.execution,false);
 const survive=await attempt(20,100);assert.equal(survive.fatal,false);assert.equal(survive.receipt.execution,false);
 const branches=require(path.join(root,'configs/balance/classes.json')).classes;
 let total=0;
 for(const [classId,definition] of Object.entries(branches))for(const {id:branch} of definition.branches){
  const hit=await attempt(1,100,classId,branch);assert.equal(hit.fatal,true);assert.equal(hit.receipt.execution,true);assert.equal(hit.receipt.classId,classId);assert.equal(hit.receipt.branch,branch);total++;
 }
 assert.equal(total,21);
 console.log('Execution only from genuine paid qualifying fatal hit; all 21 real specialization receipts PASS');
})().catch(err=>{console.error(err);process.exitCode=1});
