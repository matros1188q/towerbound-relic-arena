'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch){
 const r={...element(),contains:()=>false},body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const nodes=[];body.appendChild=n=>{nodes.push(n);n.isConnected=true};const document={...element(),body,querySelector:selector=>nodes.find(n=>n.isConnected&&selector==='.'+n.className)||null,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>({...element(),isConnected:false,remove(){this.isConnected=false}})};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-card-history','elite-tactics','enemy-cards','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,forecast:tacticalForecast,hits:enemyIntentHits,markup:battleCardHistoryMarkup,historyArt,cardArtPath,death:endFromDamage,kill:finishCurrentEnemy,eligible:eligibleRewardCard,offer:offerCardReward,createOffer:createBossCardRewardOffer,shouldOffer:shouldOfferCardReward,validate:ensurePendingCardRewardOffer,deckLimit:deckCardLimit,cardOpen:cardIsOpen,claim:handleOverlayClick};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,10);
 const c=engine.state.characters[0];c.run.active=true;
 return {qa,c,engine,h:ctx.depthHooks,document,ctx};
}


function cardPool(c){return [...(c.deck||[]),...(c.hand||[]),...(c.discard||[]),...(c.exhaustPile||[])].filter(x=>x?.instanceId).map(x=>x.instanceId).sort();}
function defeat(t){const b=t.h.state();assert.ok(b);for(const e of b.enemies){e.hp=0;e.alive=false;}t.h.kill();}
function begin(t,floor){t.c.progress.currentStage=floor;t.c.progress.highestEver=floor-1;t.c.run.active=true;t.c.run.id='qa-run';t.c.run.stage=null;t.c.run.playerHp=t.engine.maxHp(t.c);t.qa.startStage(floor);assert.equal(t.h.state()?.stage,floor);}
(async()=>{
 let specs=0,unbranched=0;
 for(const [cls,def] of Object.entries(balance.classes.classes)){
  const base=await create(cls,null);begin(base,10);defeat(base);assert.ok((base.c.pendingCardReward||[]).every(card=>card.classId===cls&&!card.branchId),cls+' unbranched');if(base.c.pendingCardReward?.length)assert.ok(base.h.validate(base.c));unbranched++;
  for(const branch of def.branches){
   const t=await create(cls,branch.id);begin(t,10);assert.ok(t.c.run.stage.boss);
   const before=cardPool(t.c),original=t.c.run.stage;defeat(t);
   assert.equal(t.c.progress.highestEver,10,cls+'/'+branch.id);
   assert.ok(t.c.pendingCardReward?.length,cls+'/'+branch.id);
   assert.ok(t.c.pendingCardReward.every(card=>card.classId===cls&&card.branchId===branch.id&&!card.eliteTrophy),cls+'/'+branch.id);
   assert.equal(t.c.pendingCardRewardOffer.stage,10);
   assert.equal(t.h.validate(t.c)?.id,t.c.pendingCardRewardOffer.id);
   assert.ok(before.every(id=>cardPool(t.c).includes(id)));
   assert.ok(original.killedIndices.length===original.mobs.length);
   const pending=JSON.stringify(t.c.pendingCardReward),offer=JSON.stringify(t.c.pendingCardRewardOffer);t.h.kill();assert.equal(JSON.stringify(t.c.pendingCardReward),pending);assert.equal(JSON.stringify(t.c.pendingCardRewardOffer),offer);
   specs++;
  }
 }
 const branch=balance.classes.classes.bishop.branches[0].id;
 for(const floor of [1,5,9,10,11,20,250]){
  const t=await create('bishop',branch);begin(t,floor);const before=cardPool(t.c),stage=t.c.run.stage;defeat(t);assert.equal(!!t.c.pendingCardReward?.length,floor%10===0,'floor '+floor);assert.equal(t.c.progress.highestEver,floor);assert.ok(before.every(id=>cardPool(t.c).includes(id)));if(floor%10===0){assert.ok(stage.boss);assert.equal(t.h.validate(t.c)?.stage,floor);}
 }
 const t=await create('bishop',branch);begin(t,10);const stage=t.c.run.stage,b=t.h.state();assert.equal(t.h.shouldOffer(t.c,b,stage,{stageComplete:true,encounterComplete:true,playerHp:100}),false);t.c.run.playerHp=0;t.h.death('test');assert.equal(!!t.c.pendingCardReward?.length,false);
 console.log('PASS',specs,'actual class/branch victories + '+unbranched+' unbranched classes + 7 canonical floors + death + duplicate callback + deck identity preservation');
})().catch(e=>{console.error(e);process.exitCode=1;});
