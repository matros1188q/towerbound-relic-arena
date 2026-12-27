'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch,stage){
 const errors=[],r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console:{...console,error:(...args)=>{errors.push(args.map(x=>String(x)).join(" "));console.error(...args)}},document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 let seed=([...classId+branch+stage].reduce((n,c)=>n*31+c.charCodeAt(0),12345)>>>0)||1;const seededMath=Object.create(Math);seededMath.random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};ctx.Math=seededMath;
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-card-history','enemy-cards','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','run-deck-systems'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,profile:bossProfile,portrait:enemyPortrait,markup:bossPhaseMarkup,forecast:forecastBossIntent,hit:applyTargetDamage,render};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,stage>=250?100:stage>=120?70:10);
 const c=engine.state.characters[0];c.run.active=true;c.progress.currentStage=stage;c.progress.highestEver=stage-1;
 if(engine.gateAt(stage)){engine.beginStage(c.id,stage);engine.setExpeditionEncounter(c.id,"elite",true,false);}qa.startStage(stage);return {qa,c,engine,h:ctx.depthHooks,errors,ctx};
}


const A=require('../enemy-cards.js');
(async()=>{
 const stages=[...Array.from({length:10},(_,i)=>(i+1)*10),...Array.from({length:5},(_,i)=>[5,15,25,35].map(x=>x+50*i)).flat()];
 const seen=new Set(),actions=new Set();
 for(const stage of stages){
  const t=await create('bishop','exorcism',stage);let b=t.h.state(),e=b.enemies.find(x=>x.type==='boss');assert.ok(e);
  const id=t.h.profile(e).id;seen.add(id);
  // Actual opening and then phase transitions in the live controller.
  for(let phase=1;phase<=4;phase++){
   b.lastPlayerTactics=null;b.bossTurns=0;b.cardBlock=0;b.nextDamageShield=0;t.c.run.playerHp=100000;
   Object.assign(e,{maxHp:100000,hp:[80000,60000,30000,5000][phase-1],poison:0,bleed:0,weak:0,stunned:false});
   t.h.phase(e);assert.equal(e.phase,phase);
   if(e.phaseSurgePending){t.h.plan();assert.ok(e.intent.phaseSurge);assert.equal(e.intent.type,'boss_heavy');t.h.enemyTurn(e);assert.equal(e.phaseSurgePending,false);}
   t.h.plan();assert.equal(e.intent.bossMiniPhase,phase,id+' actual deck phase');
   assert.ok(A.BOSS_DECKS[id][phase-1].includes(e.intent.type.slice(5)));
   const type=e.intent.type,card=e.intent.enemyCardId;assert.ok(card);
   const mini=JSON.stringify(e.enemyCardDeck.bossMini);
   t.h.save();assert.equal(t.h.restore(t.c),true);b=t.h.state();e=b.enemies.find(x=>x.type==='boss');
   assert.equal(JSON.stringify(e.enemyCardDeck.bossMini),mini);t.h.plan();assert.equal(e.intent.type,type);assert.equal(e.intent.enemyCardId,card);
   b.cardBlock=0;b.nextDamageShield=0;t.c.run.playerHp=100000;b.objectiveStats={hpStart:t.c.run.playerHp,damageTaken:0};t.h.plan();const predicted=e.intent.damage;
   const before=t.c.run.playerHp,shield=e.shield,announcedGuard=Number(e.intent.amount)||0;
   t.h.enemyTurn(e);assert.equal(e.enemyCardLastPlayed.id,card);assert.equal(e.enemyCardLastPlayed.type,type);
   assert.ok(e.enemyCardDeck.bossMini.discard.includes(type));assert.equal(b.objectiveStats.damageTaken,predicted);
   if(type==='boss_guard'){assert.equal(e.shield,shield+announcedGuard,'announced guard honors campaign barrier cap');assert.equal(t.c.run.playerHp,before);}
   if(type==='boss_mirror')assert.equal(e.reflectTurns,1);
   actions.add(type);
  }
  assert.deepEqual(t.errors,[]);
 }
 assert.equal(seen.size,30);assert.ok(actions.size>=8);
 console.log('PASS real 30 boss profiles × all 4 phases; phase surge, reload, actual cards, effects and exact hit forecast');
})().catch(err=>{console.error(err);process.exitCode=1;});
