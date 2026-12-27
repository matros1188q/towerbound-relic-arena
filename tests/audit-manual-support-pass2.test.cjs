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
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.auditHooks={make:createCardInstance,upgrade:upgradeCardInstance,state:()=>battle,preview:previewCardOutcome};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;qa.createCharacter('Audit',classId);qa.prepareSpecialization(branchId,70);const c=engine.state.characters[0];c.run.active=true;c.progress.currentStage=121;c.progress.highestEver=120;c.run.playerHp=Math.floor(engine.maxHp(c)*.55);qa.startStage(121);return{qa,c,h:ctx.auditHooks,engine};
}

test('all 21 actual branches: late armor/heal preview matches manual application, no invented damage',async()=>{
 const rows=[];
 for(const [classId,cls] of Object.entries(balance.classes.classes))for(const branch of cls.branches)for(const kind of ['block1','heal']){
  const {qa,c,h,engine}=await liveCardFixture(classId,branch.id,rows.length);
  const card=h.make(branch.id+'_x_'+kind);assert.ok(card);
  c.discard.push(...c.hand);c.hand=[card];c.currentEnergy=3;c.run.playerHp=Math.floor(engine.maxHp(c)*.55);
  const b=h.state();assert.ok(b);const target=b.enemies.find(e=>e.index===b.targetIndex);
  const snapshot=JSON.stringify([c,b]),price=h.preview(card,target);
  assert.equal(JSON.stringify([c,b]),snapshot,'pure preview '+branch.id+' '+kind);
  assert.ok(!price.lock&&!price.deadFromCost);assert.ok(price.block>0);if(kind==='heal')assert.ok(price.heal>0);
  const hp=c.run.playerHp,block=b.cardBlock,enemyHp=b.enemies.map(x=>x.hp),energy=c.currentEnergy;
  qa.playCard(0);
  assert.equal(energy-c.currentEnergy,price.price.cost,branch.id+' '+kind+' price');
  assert.equal(b.cardBlock-block,price.block,branch.id+' '+kind+' block');
  assert.equal(c.run.playerHp-hp,price.heal,branch.id+' '+kind+' heal');
  assert.deepEqual(b.enemies.map(x=>x.hp),enemyHp,branch.id+' '+kind+' must not deal attack damage');
  rows.push({classId,branch:branch.id,kind,block:price.block,heal:price.heal,maxHp:engine.maxHp(c)});
 }
 assert.equal(rows.length,42);
 console.log(JSON.stringify({scenarios:rows.length,rows}));
});
