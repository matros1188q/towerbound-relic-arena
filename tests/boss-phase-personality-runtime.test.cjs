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
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','run-deck-systems'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,profile:bossProfile,portrait:enemyPortrait,markup:bossPhaseMarkup,forecast:forecastBossIntent,hit:applyTargetDamage,render};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,stage>=250?100:stage>=120?70:10);
 const c=engine.state.characters[0];c.run.active=true;c.progress.currentStage=stage;c.progress.highestEver=stage-1;
 qa.startStage(stage);return {qa,c,engine,h:ctx.depthHooks,errors,ctx};
}
(async()=>{
 const expected={10:'abyss-queen',20:'ash-patriarch',120:'ash-patriarch',250:'mirror-executioner'};
 for(const stage of [10,20,120,250]){
  const {c,h,ctx,errors}=await create('assassin','bleed',stage),b=h.state(),enemy=b.enemies.find(e=>e.type==='boss');
  assert.ok(enemy,`boss at stage ${stage}`);assert.equal(enemy.bossArchetype,expected[stage]);
  const profile=h.profile(enemy);assert.equal(profile.id,expected[stage]);assert.ok(profile.name&&profile.name!=='Босс');assert.match(h.portrait(enemy),new RegExp('/'+expected[stage]+'\\.png$'));
  assert.equal(new Set(profile.phases).size,4);assert.match(h.markup(enemy),/ФАЗА 1/);
  const originalHP=c.run.playerHp;enemy.maxHp=100;enemy.hp=69;enemy.shield=0;
  let banners=0;ctx.TowerboundAnim={bossPhase:()=>banners++};ctx.__TB_BALANCE_TEST_MODE=false;h.phase(enemy);ctx.__TB_BALANCE_TEST_MODE=true;
  assert.equal(enemy.phase,2);assert.equal(enemy.shield,12);assert.equal(b.enemies.filter(e=>String(e.id).startsWith('boss-add-')).length,2);assert.equal(c.run.playerHp,originalHP);assert.equal(banners,1);
  h.phase(enemy);assert.equal(enemy.shield,12,'idempotent same phase');assert.equal(b.enemies.filter(e=>String(e.id).startsWith('boss-add-')).length,2);
  enemy.hp=29;h.phase(enemy);assert.equal(enemy.phase,3);assert.equal(enemy.shield,18,'phase 3 respects cap even if the previous shield remains');assert.equal(enemy.phaseSurgePending,true);h.plan();assert.equal(enemy.intent.type,'boss_heavy');assert.ok(enemy.intent.phaseSurge);assert.match(h.markup(enemy),/ФАЗА 3/);
  enemy.stunned=true;h.plan();assert.match(enemy.intent.label,/отложена/);h.enemyTurn(enemy);assert.equal(enemy.phaseSurgePending,true,'stun defers rather than spends surge');
  enemy.hp=9;h.phase(enemy);assert.equal(enemy.phase,4);assert.equal(enemy.shield,18,'phase 4 does not add a new shield at the cap');assert.ok(b.bossDeadlineTurns!=null);assert.match(h.markup(enemy),/ФАЗА 4/);
  const deadline=b.bossDeadlineTurns;h.phase(enemy);assert.equal(b.bossDeadlineTurns,deadline);assert.equal(c.run.playerHp,originalHP);
  h.save();assert.equal(h.restore(c),true);const restored=h.state().enemies.find(e=>e.type==='boss');assert.equal(restored.bossArchetype,expected[stage]);assert.equal(restored.phaseSurgePending,true);assert.equal(h.state().bossDeadlineTurns,deadline);assert.equal(h.state().enemies.filter(e=>String(e.id).startsWith('boss-add-')).length,2);
  assert.deepEqual(errors,[]);
 }
 // A real enemy-turn DOT used to announce 14 then hit for 19 on phase transition.
 const {c,h,errors}=await create('assassin','bleed',10);let b=h.state(),e=b.enemies[0];Object.assign(e,{maxHp:100,hp:71,poison:2,bleed:0,turnsTaken:0,shield:0,weak:0,alive:true,phase:1});c.run.playerHp=100000;b.cardBlock=0;b.nextDamageShield=0;b.objectiveStats={hpStart:c.run.playerHp,damageTaken:0};
 h.plan();assert.equal(e.intent.type,'boss_poison');assert.equal(e.intent.bossPhase,2);assert.equal(e.intent.hits.length,2);assert.match(e.intent.label,/Ф2/);const predicted=e.intent.damage,initialBoss={hp:e.hp,shield:e.shield,phase:e.phase};for(let n=0;n<4;n++)h.plan();assert.deepEqual({hp:e.hp,shield:e.shield,phase:e.phase},initialBoss);h.enemyTurn(e);assert.equal(e.phase,2);assert.equal(b.objectiveStats.damageTaken,predicted);
 // End-turn burn crosses phase BEFORE intent selection. The original resolver still replans on real burn, and must match preview.
 const burn=await create('assassin','bleed',20);b=burn.h.state();e=b.enemies[0];Object.assign(e,{hp:31,maxHp:100,phase:2,shield:0,burn:2,poison:0,bleed:0,turnsTaken:0,weakness:'fire'});burn.c.run.playerHp=100000;b.bossBreak=0;b.bossAddsSummoned=true;b.cardBlock=0;b.nextDamageShield=0;
 burn.h.plan();assert.equal(e.intent.type,'boss_heavy');assert.ok(e.intent.phaseSurge);assert.equal(e.intent.bossPhase,3);assert.match(e.intent.label,/Ф3/);assert.equal(e.phase,2);const planned=JSON.stringify(e.intent.hits);
 b.isPlayerTurn=false;b.actionDamageLedger={};b.actionIsPrimaryHit=false;burn.h.hit(e,e.burn,'fire');e.burn=0;burn.h.plan();assert.equal(e.phase,3);assert.equal(e.intent.type,'boss_heavy');assert.equal(JSON.stringify(e.intent.hits),planned);const before=burn.c.run.playerHp;b.objectiveStats={hpStart:before,damageTaken:0};burn.h.enemyTurn(e);assert.equal(b.objectiveStats.damageTaken,e.intent.damage);assert.equal(e.phaseSurgePending,false);
 // The first jump across multiple thresholds keeps a single shield restore and summon, and does not change player HP.
 const jump=await create('assassin','bleed',250);b=jump.h.state();e=b.enemies[0];Object.assign(e,{hp:9,maxHp:100,phase:1,shield:0});let oneBanner=0;jump.ctx.TowerboundAnim={bossPhase:()=>oneBanner++};jump.ctx.__TB_BALANCE_TEST_MODE=false;const heroHP=jump.c.run.playerHp;jump.h.phase(e);jump.ctx.__TB_BALANCE_TEST_MODE=true;assert.equal(oneBanner,1);assert.equal(e.phase,4);assert.equal(e.shield,12);assert.equal(jump.c.run.playerHp,heroHP);assert.equal(b.enemies.filter(x=>String(x.id).startsWith('boss-add-')).length,2);
 b.bossTurns=15;jump.h.plan();assert.match(e.intent.label,/ЯРОСТЬ.*СМЕРТЬ/);assert.equal(e.intent.hits.length,0);assert.ok(e.intent.bossFatal);assert.match(jump.h.markup(e),/СМЕРТЬ/);
 b.bossTurns=0;b.bossDeadlineTurns=(b.playerTurnCount||0)+1;jump.h.plan();assert.ok(e.intent.bossFatal);assert.match(e.intent.label,/Срок/);
 // A reached boss phase is monotonic even after healing; no repeated phase barrier.
 e.hp=50;jump.h.phase(e);assert.equal(e.phase,4);assert.equal(e.shield,12);e.hp=0;jump.h.phase(e);assert.equal(e.hp,0);
 const heart=await create('assassin','bleed',100);b=heart.h.state();e=b.enemies[0];Object.assign(e,{phase:1,turnsTaken:0});b.bossAddsSummoned=true;heart.h.plan();assert.equal(e.intent.type,'boss_summon');assert.match(e.intent.label,/без призыва/);assert.match(e.intent.bossDetails,/исчерпан/);
 assert.deepEqual(errors,[]);assert.deepEqual(burn.errors,[]);assert.deepEqual(jump.errors,[]);assert.deepEqual(heart.errors,[]);
 console.log('Boss phases: roster identity 10/20/120/250, no free damage, once per transition, reload, DOT/burn forecast, stun/surge, deadline, summon and monotonic phase after healing PASS');
})().catch(error=>{console.error(error);process.exitCode=1});
