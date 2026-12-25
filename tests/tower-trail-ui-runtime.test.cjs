'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};const test=require("node:test");
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(){
 const r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,price:tacticalPrice,markup:towerTrailMarkup,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,make:createCardInstance,preview:(card,target)=>previewCardOutcome(card,target),style:styleHintMarkup};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур','assassin');
 const c=engine.state.characters[0];c.progress.highestEver=4;c.progress.currentStage=5;c.run.active=true;c.run.id='test-run';engine.state.account.familiarChest.owned.push('raven');engine.chooseFamiliar(c.id,'raven');
 qa.startStage(5);return {qa,c,engine,h:ctx.depthHooks};
}


test("live UI uses locked raven price and does not subtract energy; selection shown",async()=>{
 const {qa,c,engine,h}=await create();assert.match(h.markup(c),/Ворон сумрака/);assert.match(h.markup(c),/ВЫБРАН/);
 assert.equal(c.run.stage.familiarV1.id,"raven");
 const battle=h.state();assert.ok(battle);
 // Seek a deterministic proc at a paid-card ordinal. All earlier attempts use the actual ledger.
 let attempts=0;while(!engine.familiarPrice(c.id,1,false)&&attempts++<200)engine.familiarSpend(c.id,1,false);
 assert.equal(engine.familiarPrice(c.id,1,false),true);
 c.hand=[h.make("defend")];c.currentEnergy=3;
 assert.equal(h.price(c.hand[0],c,battle).cost,0);
 qa.playCard(0);
 assert.equal(c.currentEnergy,3);assert.equal(c.run.stage.familiarV1.proc.effect,"free");
 c.hand=[h.make("defend")];assert.equal(h.price(c.hand[0],c,h.state()).cost,1);
 qa.playCard(0);assert.equal(c.currentEnergy,2);
});
