'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch){
 const r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,10);
 const c=engine.state.characters[0];c.run.active=true;
 qa.startStage(1);return {qa,c,engine,h:ctx.depthHooks};
}
(async()=>{
 let count=0;
 for(const [id,cls] of Object.entries(balance.classes.classes))for(const branch of cls.branches){
  const {qa,c,h}=await create(id,branch.id);
  let b=h.state();assert.ok(b?.actor?.type==='player',id+':'+branch.id);
  b.turnCards=['attack','defense'];b.comboUsed={water:true};b.nextCardCostReduction=2;b.duelistFreeSkill=true;b.elementalElements=['fire','ice'];b.bishopProcCooldownTurns=2;
  h.save();assert.ok(c.run.stage.uiBattleSnapshot.combatState.turnCards.length===2);
  assert.equal(h.restore(c),true);b=h.state();
  assert.equal(JSON.stringify(b.turnCards),'["attack","defense"]');assert.equal(b.comboUsed.water,true);assert.equal(b.nextCardCostReduction,2);assert.equal(b.duelistFreeSkill,true);assert.equal(JSON.stringify(b.elementalElements),'["fire","ice"]');assert.equal(b.bishopProcCooldownTurns,2);
  const target=b.enemies.find(e=>e.alive);assert.ok(target?.intent?.label);
  const index=c.hand.findIndex(card=>Number(card.cost)<=c.currentEnergy&&!['curse','status'].includes(card.type));if(index>=0)qa.playCard(index);
  if(h.state()?.actor?.type==='player')qa.endTurn();
  assert.ok(!h.state()||h.state().round>=2||!h.state().enemies.some(e=>e.alive&&e.hp>0),'round advances or encounter completes '+id+' '+branch.id+' '+JSON.stringify({round:h.state()?.round,actor:h.state()?.actor,busy:h.state()?.busy,queue:h.state()?.enemyQueueState}));
  count++;
 }
 const {qa,c,engine,h}=await create('assassin',null);let b=h.state(),enemy=b.enemies[0];
 enemy.role='saboteur';h.plan();const chosen=enemy.intent.cardId;for(let i=0;i<6;i++)h.plan();assert.equal(enemy.intent.cardId,chosen,'announced sabotage does not reroll');
 enemy.role='normal';enemy.type='boss';enemy.phase=2;enemy.maxHp=100;enemy.hp=35;enemy.shield=0;b.objectiveStats={hpStart:c.run.playerHp,damageTaken:0};
 const before=c.run.playerHp;h.phase(enemy);assert.equal(enemy.phase,3);assert.equal(c.run.playerHp,before,'phase transition cannot hit mid-card');assert.ok(enemy.phaseSurgePending);
 h.plan();assert.equal(enemy.intent.type,'boss_heavy');assert.ok(enemy.intent.phaseSurge);assert.equal(enemy.intent.hits.length,2);
 const forecast=enemy.intent.damage;b.cardBlock=0;b.nextDamageShield=0;h.enemyTurn(enemy);assert.equal(enemy.phaseSurgePending,false);assert.equal(b.objectiveStats.damageTaken,Math.min(before,forecast),'forecast matches actual hits');
 enemy.phase=2;enemy.hp=0;h.phase(enemy);assert.equal(enemy.hp,0,'lethal damage cannot revive boss');
 const health=c.run.playerHp;b.objectiveStats={hpStart:health,damageTaken:0};h.damage(c,1);c.run.playerHp=health;assert.equal(b.objectiveStats.damageTaken,1,'heal preserves damage total');
 console.log('Runtime checks passed for all '+count+' specializations; reload, stable sabotage, phase surge, forecast and objective accounting.');
})().catch(error=>{console.error(error);process.exitCode=1});
