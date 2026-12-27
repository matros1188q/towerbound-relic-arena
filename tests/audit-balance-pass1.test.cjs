'use strict';
// Regression cases found while auditing v1765. Test only canonical card effects and the
// existing PvE/PvP entry points; no production account or remote service is touched.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const A=require('../arena-tournament.js'),P=require('../arena-tournament-profile.js');
const C=require('../supabase/functions/towerbound-arena-v1/catalog.json');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8'),noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function liveCardFixture(){
 let seed=100;const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
 const engine=createEngine(structuredClone(balance),{random:rand}),r=element(),fixedMath=Object.create(Math);fixedMath.random=rand;
 const document={...element(),body:element(),documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},Math:fixedMath,location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['tower-expedition-map','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','run-deck-systems'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.auditHooks={make:createCardInstance,upgrade:upgradeCardInstance,state:()=>battle};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;qa.createCharacter('Audit','assassin');qa.prepareSpecialization('bleed',10);const c=engine.state.characters[0];c.run.active=true;qa.startStage(1);return{qa,c,h:ctx.auditHooks};
}
async function summons(mode){
 const {qa,c,h}=await liveCardFixture();const card=h.make('summon_daggers');c.hand=[card];c.currentEnergy=3;
 if(mode==='direct')h.upgrade(card);
 if(mode==='old-save'){h.upgrade(card);delete card.upgradedGenerateCards;}
 if(mode==='temporary')card.battleUpgraded=true;
 if(mode==='guard'){card.isUpgraded=true;card.mutation={choice:'guard'};card.effects={block:5};card.upgradedEffects={block:5};}
 qa.playCard(0);
 return [...c.hand,...c.discard].filter(x=>x.id==='dagger'&&x.battleGenerated).length;
}
test('real PvE summon_daggers: base 2; upgraded/old-save/temporary 3; alternate mutation remains 2',async()=>{
 assert.equal(await summons('base'),2,'base deck card');
 assert.equal(await summons('direct'),3,'permanent upgraded card promises three daggers');
 assert.equal(await summons('old-save'),3,'legacy upgraded save reads canonical upgraded generator');
 assert.equal(await summons('temporary'),3,'temporary in-combat upgrade should generate three daggers');
 assert.equal(await summons('guard'),2,'non-power mutation adds block, not extra generation');
});
const profile=P.rankedProfile({id:'a',name:'A',classId:'assassin'},C,A),opponent={...profile,id:'b',name:'B'};
const deckFor=(ids)=>{const rest=[...Array(7).fill('strike'),...Array(7).fill('defend'),...Array(6).fill('dash')];return [...ids,...rest.slice(0,20-ids.length)];};
test('real PvP upgraded summon generates exactly three finite unique Daggers',()=>{
 const deck=deckFor(['apotheosis_lite','summon_daggers']);let b,up,summon;
 for(let seed=1;seed<10000;seed++){b=A.begin(profile,opponent,deck,deck,C,seed,0);up=b.sides[0].hand.find(x=>x.id==='apotheosis_lite');summon=b.sides[0].hand.find(x=>x.id==='summon_daggers');if(up&&summon)break;}
 assert.ok(up&&summon,'fixture deck draws both actual cards naturally');
 A.lock(b,0,[up.uid,summon.uid],C,1);A.lock(b,1,[],C,1);A.advance(b,C,1);
 const generated=b.sides[0].hand.filter(x=>x.id==='dagger');
 assert.equal(generated.length,3,'upgraded effect promises three cards');
 assert.equal(new Set(generated.map(x=>x.uid)).size,3);
 assert.ok(!b.sides[0].hand.some(x=>x.uid===summon.uid||x.uid===up.uid),'spent cards never return');
});
test('real PvP Armory never wastes its upgrade on a card spent earlier in the submitted plan',()=>{
 const deck=deckFor(['armory']);let b,armory,prior;
 for(let seed=1;seed<20000;seed++){b=A.begin(profile,opponent,deck,deck,C,seed,0);armory=b.sides[0].hand.find(x=>x.id==='armory');prior=b.sides[0].hand.find(x=>x.id==='strike');if(armory&&prior){const oldPool=b.sides[0].hand.filter(x=>x.uid!==armory.uid&&C[x.id]?.upgradedEffects);if(A.shuffle(oldPool,b.seed+':'+b.round+':'+armory.uid)[0]?.uid===prior.uid)break;}else continue;armory=null;}
 assert.ok(armory&&prior,'fixture finds the shipped deterministic upgrade picking spent card');
 const remainingBefore=b.sides[0].hand.filter(x=>x.uid!==armory.uid&&x.uid!==prior.uid).map(x=>x.uid);
 A.lock(b,0,[prior.uid,armory.uid],C,1);A.lock(b,1,[],C,1);A.advance(b,C,1);
 assert.equal(b.sides[0].hand.filter(x=>remainingBefore.includes(x.uid)&&x.upgraded).length,1,'one actual remaining hand card must receive the promised upgrade');
});
test('auto replay values the real generator card and uses generated attacks, not zero-effect dead turns',()=>{
 const prior=globalThis.TowerboundCards;globalThis.TowerboundCards={database:C};
 try{
  const e=createEngine(structuredClone(balance),{random:()=>.5,now:()=>1700000000000});e.createCharacter('Auto QA','assassin');const c=e.state.characters[0];
  c.progress.highestEver=11;c.progress.currentStage=1;c.run.active=true;
  // A deliberately generator-only test deck demonstrates an otherwise invisible
  // AI decision: the card doesn't deal direct damage but its zero-cost Daggers do.
  c.deck=Array.from({length:10},(_,i)=>({...structuredClone(C.summon_daggers),isUpgraded:true,instanceId:'summon-'+i}));
  c.hand=[];c.discard=[];c.exhaustPile=[];c.energy=3;c.currentEnergy=3;
  const before=c.deck.map(x=>x.instanceId).sort();
  const result=e.autoBattle(c.id,{maxStages:1});
  assert.ok(result.cardsPlayed>0,'an affordable generator is a useful play');
  assert.ok(result.cardDamage>0,'the generated Daggers must deal real damage');
  assert.deepEqual(c.deck.map(x=>x.instanceId).sort(),before,'generated cards never become permanent');
 }finally{if(prior===undefined)delete globalThis.TowerboundCards;else globalThis.TowerboundCards=prior;}
});

test('actual automatic battle preserves mixed area damage and the area card growth bonus',()=>{
 function run(effects,magicNumber=0){
  const e=createEngine(structuredClone(balance),{random:()=>.5,now:()=>1700000000000});e.createCharacter('Auto area QA','assassin');const c=e.state.characters[0];
  c.progress.highestEver=11;c.progress.currentStage=1;c.run.active=true;
  c.deck=Array.from({length:10},(_,i)=>({id:'qa-area',name:'QA area',classId:'assassin',type:'attack',rarity:'common',cost:1,effects:{...effects},instanceId:'qa-area-'+i,magicNumber}));
  c.hand=[];c.discard=[];c.exhaustPile=[];c.energy=3;c.currentEnergy=3;return e.autoBattle(c.id,{maxStages:1});
 }
 const area=run({damageAll:20}),mixed=run({damage:1,damageAll:20}),unbuffed=run({damageAll:1}),buffed=run({damageAll:1},20);
 assert.equal(area.cleared,1);assert.equal(mixed.cleared,1);
 assert.ok(mixed.turns<=area.turns,'adding the small single-target attack cannot shrink the 20-area attack');
 assert.ok(buffed.turns<unbuffed.turns,'area card growth must strengthen automatic combat as in the actual player UI');
});
