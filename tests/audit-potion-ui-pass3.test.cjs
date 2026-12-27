'use strict';
// Native PvE manual resolver/preview parity for support at late levels. No production data.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const A=require('../arena-tournament.js'),P=require('../arena-tournament-profile.js');
const C=require('../supabase/functions/towerbound-arena-v1/catalog.json');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8'),noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function liveCardFixture(classId,branchId,seedOffset,cardId){
 let seed=100+seedOffset;const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
 const engine=createEngine(structuredClone(balance),{random:rand}),r=element(),fixedMath=Object.create(Math);fixedMath.random=rand;
 const document={...element(),body:element(),documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},Math:fixedMath,location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['tower-expedition-map','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','run-deck-systems'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(fs.readFileSync(process.env.TB_AUDIT_POTION_UI||path.join(root,'rpg-rework-ui.js'),'utf8').replace(' boot();',' window.auditHooks={make:createCardInstance,upgrade:upgradeCardInstance,state:()=>battle,preview:previewCardOutcome,potion:useBattlePotion};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;qa.createCharacter('Audit',classId);qa.prepareSpecialization(branchId,70);const c=engine.state.characters[0];c.run.active=true;c.progress.currentStage=121;c.progress.highestEver=120;c.run.playerHp=Math.floor(engine.maxHp(c)*.55);qa.startStage(121);return{qa,c,h:ctx.auditHooks,engine};
}


test('Native battle potion uses actual purchased strength with talent multiplier, exact selected stack and full HP cap',async()=>{
 for(const [index,fraction] of [.1,.25,.35,.5].entries()){
  const {qa,c,h,engine}=await liveCardFixture('assassin','bleed',index);
  c.silver=100000;engine.state.account.diamonds=1000;
  engine.purchase(c.id,fraction<=.25?'silver':'diamond','heal_'+Math.round(fraction*100));
  const selected=c.bag.find(x=>x.type==='healing_potion'&&x.healFraction===fraction);assert.ok(selected);
  // Fixture's cache models the already-earned +25% effective talent. Actual UI reads
  // treeEffect and applies it to selected bottle, not to the unrelated global default.
  Object.defineProperty(c,'_treeCache',{value:{potionHealingMultiplier:.25},writable:true,configurable:true});
  const max=engine.maxHp(c);c.run.playerHp=1;const qty=selected.quantity;
  assert.ok(h.potion(selected.id));assert.equal(c.run.playerHp,Math.min(max,1+Math.round(Math.round(max*fraction)*1.25)));assert.equal(selected.quantity,qty-1);
  const bag=JSON.stringify(c.bag),hp=c.run.playerHp;assert.equal(h.potion(selected.id),false);assert.equal(JSON.stringify(c.bag),bag);assert.equal(c.run.playerHp,hp);
 }
 const {c,h,engine}=await liveCardFixture('assassin','bleed',77);c.run.playerHp=engine.maxHp(c);
 const potion=c.bag.find(x=>x.type==='healing_potion'),qty=potion.quantity;
 assert.equal(h.potion('missing'),false);assert.equal(potion.quantity,qty);
 assert.ok(h.potion(potion.id));assert.equal(c.run.playerHp,engine.maxHp(c));assert.equal(potion.quantity,qty-1);
});
