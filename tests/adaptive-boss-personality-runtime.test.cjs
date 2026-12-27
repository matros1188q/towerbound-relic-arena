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
 if(engine.gateAt(stage)){engine.beginStage(c.id,stage);engine.setExpeditionEncounter(c.id,"elite",true,false);}qa.startStage(stage);return {qa,c,engine,h:ctx.depthHooks,errors,ctx};
}

const D=require('../combat-depth.js');
const samples=[];for(let a=0;a<6;a++)for(let d=0;d<4;d++)for(let s=0;s<4;s++)for(const block of [0,8,16])samples.push({attacks:a,defenses:d,skills:s,block,played:a+d+s});
(async()=>{
 const stages=[...Array.from({length:10},(_,i)=>(i+1)*10),...Array.from({length:5},(_,i)=>[5,15,25,35].map(x=>x+50*i)).flat()];
 const seen=new Set(),actions=new Set();
 for(const stage of stages){
  const {c,h,engine,errors,ctx}=await create('bishop','exorcism',stage);let b=h.state(),e=b.enemies.find(x=>x.type==='boss');
  assert.ok(e,'real boss at '+stage);const id=h.profile(e).id;seen.add(id);
  Object.assign(e,{maxHp:100000,hp:60000,shield:0,turnsTaken:1,poison:5,bleed:5,weak:4,vulnerable:4,alive:true});h.phase(e);assert.equal(e.phase,2);
  for(const a of b.enemies.filter(x=>x!==e&&x.alive)){Object.assign(a,{hp:40,maxHp:100,shield:0});}
  const profile=D.BOSS_REACTIONS[id];assert.ok(profile);
  const history=samples.find(history=>D.planBossReaction(id,{enabled:true,enemy:e,enemies:b.enemies,turn:2,phase:2,history})?.type);
  assert.ok(history,id+' valid fixture');
  b.lastPlayerTactics=history;b.cardBlock=0;b.nextDamageShield=0;c.run.playerHp=100000;b.objectiveStats={hpStart:c.run.playerHp,damageTaken:0};delete e.bossReactionPlan;
  h.plan();assert.equal(e.intent.bossReactionId,id,id+' actual planner used personality');assert.equal(e.intent.type,profile.type);
  assert.match(e.intent.label,new RegExp(profile.name));assert.match(e.intent.bossDetails,/Триггер/);
  assert.match(h.markup(e),new RegExp(profile.name),id+' accessible boss info');
  const announced=e.intent.type; b.turnCards=['defense','defense','defense','skill'];b.cardBlock=20;h.plan();assert.equal(e.intent.type,announced);
  assert.equal(e.intent.bossReactionId,id);
  const savedPlan=JSON.stringify(e.bossReactionPlan);
  h.save();assert.ok(c.run.stage.uiBattleSnapshot.enemies.find(x=>x.index===e.index).bossReactionPlan);
  assert.equal(h.restore(c),true);b=h.state();e=b.enemies.find(x=>x.type==='boss');assert.equal(JSON.stringify(e.bossReactionPlan),savedPlan,'plan survives snapshot');
  assert.equal(e.intent.type,announced,'restored announced intent unchanged');
  b.lastPlayerTactics=history;b.cardBlock=0;b.nextDamageShield=0;c.run.playerHp=100000;b.objectiveStats={hpStart:c.run.playerHp,damageTaken:0};
  h.plan();
  const outcome=D.bossReactionOutcome(e.bossReactionPlan,e,b.enemies),target=b.enemies.find(x=>x.index===outcome.targetIndex);
  const heroHp=c.run.playerHp,shield=e.shield,allyShield=target?.shield,allyHp=target?.hp,handCount=[...c.hand,...c.discard].filter(x=>x.sabotageSource===e.id).length,predicted=e.intent.damage;
  actions.add(profile.type);
  h.enemyTurn(e);
  assert.equal(e.bossReactionUsed,1,id+' actual resolution consumes one reaction');
  assert.equal(e.bossReactionLastTurn,2);
  if(D.NON_ATTACK.has(announced)){
   assert.equal(predicted,0,id+' no hidden predicted strikes');assert.equal(c.run.playerHp,heroHp,id+' support forfeits attack');
   if(announced==='boss_adaptive_shell')assert.equal(e.shield,shield+outcome.amount);
   if(announced==='boss_adaptive_rally')assert.equal(target.shield,allyShield+outcome.amount);
   if(announced==='boss_adaptive_mend')assert.equal(target.hp,allyHp+outcome.amount);
   if(announced==='boss_adaptive_purge')for(const [k,n] of Object.entries(outcome.remove))assert.ok(Number(e[k])<=Math.max(0,5-n),id+' purge stacks');
   if(announced==='boss_adaptive_veil')assert.equal(e.reflectTurns,1);
   if(announced==='boss_adaptive_jam')assert.equal([...c.hand,...c.discard].filter(x=>x.sabotageSource===e.id).length,handCount+1);
  }else assert.equal(b.objectiveStats.damageTaken,predicted,id+' actual striking damage equals intent');
  h.plan();assert.notEqual(e.intent.bossReactionId,id,id+' cooldown prevents consecutive adaptive turns');
  assert.deepEqual(errors,[]);
 }
 assert.equal(seen.size,30);assert.ok(actions.size>=10);
 // A real announced support move loses its chosen target, not a replacement.
 const t=await create('bishop','exorcism',60);let b=t.h.state(),e=b.enemies.find(x=>x.type==='boss');Object.assign(e,{maxHp:10000,hp:6000,turnsTaken:1,shield:0});t.h.phase(e);
 b.lastPlayerTactics={attacks:1,defenses:1,skills:0,block:0,played:2};delete e.bossReactionPlan;t.h.plan();
 assert.equal(e.intent.type,'boss_adaptive_rally');const target=b.enemies.find(x=>x.index===e.bossReactionPlan.targetIndex);target.hp=0;target.alive=false;const other=b.enemies.find(x=>x!==e&&x!==target);const old=other.shield;t.h.plan();assert.match(e.intent.label,/нет цели/);t.h.enemyTurn(e);assert.equal(other.shield,old,'no surprise replacement');
 console.log('PASS 30 real roster boss actions, save/restore, displayed cue and actual effect/strike parity; target loss, bounded reactions');
})().catch(err=>{console.error(err);process.exitCode=1;});
