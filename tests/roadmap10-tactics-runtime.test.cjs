'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=process.env.TB_ROOT||path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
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
 qa.startStage(1);return {qa,c,engine,h:ctx.depthHooks,T:ctx.TowerboundTactics};
}
// Every group is a real test-only battle created via the existing balance QA API.
// Intent planning and enemyTurn are the actual current runtime functions, not a simulator.
async function fixture(tactic,count=3){
 const f=await create('assassin',null),b=f.h.state(),base=b.enemies[0];
 b.enemies=Array.from({length:count},(_,index)=>({...base,index,id:'qa-enemy-'+index,name:'Враг '+index,type:'normal',role:'normal',tactic:index===0?tactic:undefined,alive:true,hp:100,maxHp:100,turnsTaken:index===0?1:0,summonsUsed:0,shield:0,poison:0,bleed:0,weak:0,stunned:false,intent:null}));
 b.targetIndex=0;b.enemy=b.enemies[0];b.count=count;b.cardBlock=0;b.nextDamageShield=0;
 f.c.run.stage.mobs=b.enemies.map(e=>({index:e.index,type:e.type,role:e.role,tactic:e.tactic}));
 b.actor={type:'player',id:'player'};b.isPlayerTurn=true;
 return{...f,b,host:b.enemies[0],phase(){b.actor={type:'enemy',id:'enemy-phase'};b.isPlayerTurn=false;b.enemyQueueState={indices:b.enemies.map(e=>e.index),cursor:0};}};
}
(async()=>{
 // Combined death: all existing effects execute once and are reported.
 const {T}=await fixture('warlord');
 for(const tactic of ['warlord','guardian','bomber']){
  const dead={index:0,tactic,hp:0,alive:false},avenger={index:1,tactic:'avenger',hp:100,alive:true,weak:0},ally={index:2,hp:100,alive:true,weak:0};
  const text=T.onDeath(dead,[dead,avenger,ally]);
  assert.match(text,/Мститель/,'the avenger reaction must not disappear behind '+tactic);
  assert.equal(avenger.weak,tactic==='warlord'?2:0,'warlord weak is applied once; other reactions do not apply it');
  assert.equal(T.damageDealtMultiplier(avenger,[dead,avenger,ally],{}),1.3,'one fallen ally grants exactly one rage increment');
 }
 // Original full-slot attack cannot become a surprise summon after another ally dies in enemy phase.
 {
  const {h,b,c,host,phase}=await fixture('summoner',6);
  h.plan();assert.equal(host.intent.type,'attack');phase();
  b.enemies[1].hp=0;b.enemies[1].alive=false;h.plan();
  assert.equal(host.intent.type,'attack','same announced turn stays an attack after a slot opens');
  const before=b.enemies.length,mobs=c.run.stage.mobs.length;
  h.enemyTurn(host);
  assert.equal(b.enemies.length,before);assert.equal(c.run.stage.mobs.length,mobs);
  assert.equal(host.summonsUsed,0,'unannounced summon must not take place');
 }
 // Announced summon genuinely creates exactly one ally and deals no extra attack.
 {
  const {h,b,c,host,phase}=await fixture('summoner',5);
  h.plan();assert.equal(host.intent.type,'summon_minion');phase();
  const hp=c.run.playerHp,mobs=c.run.stage.mobs.length;
  h.enemyTurn(host);assert.equal(c.run.playerHp,hp,'summon has no hidden direct attack');
  assert.equal(b.enemies.length,6);assert.equal(c.run.stage.mobs.length,mobs+1);assert.equal(host.summonsUsed,1);
 }
 // If an announced summon becomes impossible because another summoner fills the last slot,
 // it is a single cancelled action, not an attack.
 {
  const {h,b,c,host,phase}=await fixture('summoner',5);
  h.plan();assert.equal(host.intent.type,'summon_minion');phase();
  b.enemies.push({...b.enemies[1],index:5}); const hp=c.run.playerHp; h.plan();
  assert.equal(host.intent.type,'summon_minion','crowding does not rewrite an announced summon into an attack');
  h.enemyTurn(host);assert.equal(c.run.playerHp,hp);assert.equal(b.enemies.length,6);assert.equal(host.summonsUsed,0);
 }
 // Support plan should strike no hero, preserve an announced living target, show its name.
 {
  const {h,b,c,host,phase}=await fixture('shielder',3);
  const a=b.enemies[1],other=b.enemies[2];a.hp=40;other.hp=80;
  h.plan();assert.equal(host.intent.type,'shield_ally');assert.equal(host.intent.targetIndex,a.index);assert.ok(host.intent.label.includes(a.name),'named ally in shield intent');
  phase();other.hp=5;h.plan();assert.equal(host.intent.targetIndex,a.index,'announced living target remains selected');
  const hp=c.run.playerHp;h.enemyTurn(host);
  assert.equal(a.shield,20);assert.equal(other.shield,0);assert.equal(c.run.playerHp,hp);
 }
 {
  const {h,b,c,host,phase}=await fixture('shielder',3);
  const a=b.enemies[1],other=b.enemies[2];a.hp=40;other.hp=80;
  h.plan();phase();a.hp=0;a.alive=false;h.plan();
  const hp=c.run.playerHp;h.enemyTurn(host);
  assert.equal(a.shield,0,'dead target cannot receive shield');
  assert.equal(other.shield,20,'remaining legal ally receives one shield');
  assert.equal(c.run.playerHp,hp,'retarget cannot include a hidden attack');
 }
 // Poison-only vulnerability must retain +60% actual multiplier; conditional warning is not a guaranteed hit.
 {
  const {h,b,T,host}=await fixture('executioner',3);
  b.enemies[1].role='poison';b.poisonStacks=0;b.playerBleed=0;h.plan();
  assert.ok(/яд|кров|60%/i.test(host.intent.label),'executioner intent signals conditional tactic');
  assert.equal(T.damageDealtMultiplier(host,b.enemies,b),1);
  b.poisonStacks=1;h.plan();assert.equal(T.damageDealtMultiplier(host,b.enemies,b),1.6);
 }
 console.log('Roadmap 10: combined death, reserved summon, slot crowding, single-action support, conditional executioner passed.');
})().catch(error=>{console.error(error);process.exitCode=1});
