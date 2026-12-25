'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};const test=require("node:test");
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(effect){
 const r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,price:tacticalPrice,markup:towerTrailMarkup,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,make:createCardInstance,preview:(card,target)=>previewCardOutcome(card,target),style:styleHintMarkup};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур','assassin');
 const c=engine.state.characters[0];c.progress.highestEver=200;c.progress.currentStage=201;c.run.active=true;c.run.id='test-run';engine.familiarOffer(c.id);c.towerTrail.trophies=[7,27,67,117,177].map((floor,i)=>({id:'hunt-'+i,floor,name:'old'}));const item=engine.familiarOffer(c.id).huntGear.items.find(x=>x.effect===effect);if(item)engine.chooseHuntTrophy(c.id,item.itemId);c.run.playerHp=1;
 qa.startStage(201);return {qa,c,engine,h:ctx.depthHooks};
}



test("live UI opens all five trophy effects and displays the actual selected named trophy",async()=>{
 const base=await create(null);
 for(const effect of ["heal","block","bleed","draw","weak"]){
  const {qa,c,engine,h}=await create(effect),b=h.state(),receipt=c.run.stage.huntTrophyV1.receipt;assert.equal(receipt.effect,effect);assert.match(h.markup(c),/ЛЕГЕНДАРНЫЙ ТРОФЕЙ/);assert.match(h.markup(c),/НАДЕТ/);
  if(effect==="heal")assert.equal(c.run.playerHp,1+receipt.amount);
  if(effect==="block")assert.equal(b.cardBlock,base.h.state().cardBlock+receipt.amount);
  if(effect==="bleed")assert.equal(b.enemies[0].bleed,1);
  if(effect==="draw")assert.equal(c.hand.length,base.c.hand.length+1);
  if(effect==="weak")assert.equal(b.enemies[0].weak,1);
  assert.equal(engine.huntTrophyOpening(c.id),null);
 }
});
