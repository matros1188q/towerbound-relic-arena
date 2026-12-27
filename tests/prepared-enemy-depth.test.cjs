'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,focus:noop,hasAttribute:()=>false,removeAttribute:noop,remove:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(stage=20){
 const r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-card-history','elite-tactics','enemy-cards','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','run-deck-systems'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,preview:previewCardOutcome,options:cardChoiceOptions,resolve:resolveCardPlay,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,affinities:enemyAffinityText,handMarkup:renderHand};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);
 const c=engine.state.characters[0];c.run.active=true;c.progress.currentStage=stage;c.progress.highestEver=stage-1;
 qa.startStage(stage);const h=ctx.depthHooks;const b=h.state();c.run.playerHp=engine.maxHp(c);
 function hand(){const card=JSON.parse(JSON.stringify(qa.cardDatabase().poison_x_weaken));card.instanceId='prepared-attack-test';c.hand=[card];c.currentEnergy=3;return card;}
 return {qa,c,engine,h,b,hand,ctx};
}
(async()=>{
 // Fresh monster identities keep their elemental affinities across floors and repeated draws.
 const f=await create(),{h,c,engine,b,hand}=f;
 const pair=new Map();
 for(let stage=1;stage<=250;stage++)for(const mob of engine.stagePlan(c,stage).mobs){
  if(mob.type==='boss'||!mob.mobId)continue;
  const p=[mob.weakness,mob.resistance];
  assert.notEqual(p[0],p[1]);assert.ok(p.every(t=>balance.mobs.damage_types.includes(t)));
  if(pair.has(mob.mobId))assert.deepEqual(p,pair.get(mob.mobId),'fixed affinity for '+mob.mobId);
  else pair.set(mob.mobId,p);
  assert.equal(engine.damageTypeMultiplier(mob,p[0]),1.1);assert.equal(engine.damageTypeMultiplier(mob,p[1]),.9);
 }
 assert.equal(pair.size,15);assert.equal(new Set([...pair.values()].map(x=>x[0])).size,4);
 assert.equal(new Set([...pair.values()].map(x=>x[1])).size,4);
 for(const [hp,phase] of [[100,1],[71,1],[70,2],[40,2],[31,2],[30,3],[11,3],[10,4]])assert.equal(engine.bossPhaseInfo(hp,100).phase,phase);
 assert.equal(balance.bosses.phases[1].min_hp,.3);assert.equal(balance.bosses.phases[2].max_hp,.3);
 // Real Ash Patriarch's initial mini deck announces a heavy attack.
 const enemy=b.enemies.find(e=>e.type==='boss');
 assert.ok(enemy);h.plan();assert.equal(enemy.intent.type,'boss_heavy');
 let card=hand(),before=JSON.stringify([c,b]),normal=h.preview(card,enemy,null,false,'default'),react=h.preview(card,enemy,null,false,'interrupt');
 assert.ok(normal.effects.weak>=3&&normal.effects.draw>=1);
 assert.ok(react?.reaction?.active);assert.equal(react.effects.stun,1);assert.equal(Number(react.effects.weak)||0,0);assert.equal(Number(react.effects.draw)||0,0);
 assert.equal(JSON.stringify([c,b]),before,'previews must not mutate combat');
 assert.match(enemy.intent.bossDetails,/Прерывание/);
 assert.match(h.handMarkup(),/data-card-interrupt="true"[^>]*>Срыв/);assert.match(h.handMarkup(),/hint-break/);
 c.currentEnergy=0;assert.doesNotMatch(h.handMarkup(),/data-card-interrupt="true"/);c.currentEnergy=3;
 const playerHp=c.run.playerHp,enemyTurn=enemy.turnsTaken;
 h.resolve(0,'interrupt');assert.equal(c.currentEnergy,2);assert.equal(enemy.stunned,true);assert.equal(enemy.preparedAttackInterrupted,true);
 h.save();assert.equal(h.restore(c),true);const resumed=h.state(),saved=resumed.enemies.find(e=>e.type==='boss');
 assert.equal(saved.preparedAttackInterrupted,true);assert.equal(saved.stunned,true);
 h.enemyTurn(saved);assert.equal(saved.turnsTaken,enemyTurn+1);assert.equal(saved.stunned,false);assert.equal(c.run.playerHp,playerHp);
 // Force another real heavy phase transition after the accepted one-time interruption.
 saved.maxHp=100; saved.hp=30; saved.phase=2;h.phase(saved);h.plan();assert.equal(saved.intent.type,'boss_heavy');assert.ok(saved.intent.phaseSurge);
 card=hand();assert.equal(h.preview(card,saved,null,false,'interrupt'),null,'no repeated heavy lock in one encounter');
 assert.equal(h.preview(card,saved,null,false,'default').effects.stun||0,0);
 // A lethal deadline is never interruptible.
 delete saved.preparedAttackInterrupted;resumed.bossTurns=15;h.plan();assert.ok(saved.intent.bossFatal);assert.equal(h.preview(card,saved,null,false,'interrupt'),null);
 // Actual elite role special predicts heavy attack at its third turn.
 const elite=await create(1),foe=elite.b.enemies.find(e=>e.alive);
 Object.assign(foe,{type:"elite",role:"normal",champion:false,tactic:null,mechanic:null,hp:100,maxHp:100,turnsTaken:2,intent:null});
 delete foe.enemyCardDeck;delete foe.enemyCardLastPlayed;elite.c.run.stage.mobs[foe.index]={...elite.c.run.stage.mobs[foe.index],type:"elite",role:"normal",tactic:null,mechanic:null};
 elite.b.targetIndex=foe.index;elite.b.enemy=foe;
 elite.h.plan();assert.equal(foe.intent.type,"boss_heavy");assert.match(foe.intent.eliteDetails,/Прерывание/);
 const eliteCard=elite.hand(),heroBefore=elite.c.run.playerHp;
 assert.ok(elite.h.preview(eliteCard,foe,null,false,"interrupt")?.reaction?.preparedAttack);
 for(const key of ["guildRaid","endlessChallenge"]){
  const restricted={...elite.b,[key]:true};
  assert.deepEqual(Array.from(elite.h.options(eliteCard,elite.c,foe,restricted),o=>o.id),["default"]);
 }
 for(const key of ["dailyBoss","towerFloor"]){const side={...elite.b,[key]:true};assert.deepEqual(Array.from(elite.h.options(eliteCard,elite.c,foe,side),o=>o.id),["default","interrupt"]);}
 elite.h.resolve(0,"interrupt");assert.equal(foe.stunned,true);assert.equal(foe.preparedAttackInterrupted,true);
 elite.h.enemyTurn(foe);assert.equal(elite.c.run.playerHp,heroBefore);
 // Early severe wounds trigger real tactical support, but budget remains one move.
 const T=require('../combat-tactics.js');
 const foes=[{index:0,role:'healer',type:'normal',hp:100,maxHp:100,alive:true,turnsTaken:2},{index:1,role:'normal',type:'normal',hp:18,maxHp:100,alive:true,turnsTaken:2},{index:2,role:'tank',type:'normal',hp:100,maxHp:100,alive:true,turnsTaken:2}];
 const plan=T.planAdaptiveMobs({stage:8,enemies:foes,history:{attacks:2,skills:0,defenses:0,block:0,played:2}});
 assert.equal(Object.keys(plan).length,1);assert.equal(plan[0].adaptive,'triage');assert.equal(plan[0].targetIndex,1);
 assert.equal(T.adaptiveSupport(plan[0],foes[0],foes).amount,20);assert.equal(T.adaptiveSupport(plan[0],foes[0],foes.map(e=>e.index===1?{...e,hp:0,alive:false}:e)).amount,0);
 assert.equal(h.affinities({weakness:'fire',resistance:'ice'}),'Огонь +10% · Лёд −10%');
 console.log('Prepared enemy tactics: affinity identity, actual boss phase/interrupt, reload, no lethal bypass, adaptive support PASS');
})().catch(err=>{console.error(err);process.exitCode=1});
