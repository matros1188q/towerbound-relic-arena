'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=process.env.TB_TEST_ROOT||path.join(__dirname,'..'),read=name=>fs.readFileSync(name==='rpg-rework-ui.js'&&process.env.TB_UI?process.env.TB_UI:path.join(root,name),'utf8');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),balance=require(path.join(root,'configs/balance/bundle.json')).configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch){
 const r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-card-history','run-deck-systems','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,hit:applyEnemyHit,make:createCardInstance,ensure:ensureCardDeck,finish:finishCurrentEnemy,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,choose:chooseCombatPosition,offer:maneuverCardOffer,queue:queueCombatManeuver,trigger:triggerReservedReaction,settle:settleCombatManeuvers,positionMultiplier:positionCardMultiplier,mitigate:(enemy,raw)=>mitigatedStrike(live(),enemy,raw,1,engine.getCombatStats(live())),markup:combatManeuverMarkup};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,10);
 const c=engine.state.characters[0];c.run.active=true;
 qa.startStage(1);return {qa,c,engine,h:ctx.depthHooks};
}


(async()=>{
 async function fixture(cost=1,block=20){
  const f=await create('assassin',null),{c,h,qa}=f,b=h.state(),enemy=b.enemies.find(e=>e.alive);
  Object.assign(enemy,{hp:10000,maxHp:10000,shield:0,weakness:null,resistance:null,reflectTurns:0,champion:false,intent:{type:"attack"}});
  c.run.playerHp=f.engine.maxHp(c);c.currentEnergy=3;b.cardBlock=0;b.nextDamageShield=0;
  c.hand.push({id:'test-defense',name:'Защита',type:'skill',cost,effects:{block},instanceId:'test-defense'});
  qa.playCard(c.hand.length-1);
  assert.ok(b.cardBlock>0);assert.equal(c.currentEnergy,3-cost);
  b.actor={type:'enemy'};return {...f,b,enemy};
 }
 const a=await fixture();let {b,enemy,c,h}=a;const hp=c.run.playerHp,enemyHp=enemy.hp;
 assert.equal(b.guardRiposteRound,b.round,'paid defense arms the reaction');
 h.save();assert.equal(h.restore(c),true);b=h.state();enemy=b.enemies.find(e=>e.alive);
 b.actor={type:'enemy'};b.cardBlock=10000;
 h.hit(enemy,20);assert.equal(c.run.playerHp,hp);assert.ok(enemy.hp<enemyHp,'full paid block deals an actual response');
 const after=enemy.hp;h.hit(enemy,20);assert.equal(enemy.hp,after,'one response per round');
 h.save();assert.equal(h.restore(c),true);b=h.state();enemy=b.enemies.find(e=>e.alive);b.actor={type:'enemy'};b.cardBlock=10000;h.hit(enemy,20);assert.equal(enemy.hp,after,'reload cannot duplicate response');
 const f=await fixture(0),foe=f.enemy;f.b.cardBlock=10000;f.h.hit(foe,20);assert.equal(foe.hp,10000,'free defense cannot arm response');
 const p=await fixture();p.b.cardBlock=1;p.b.nextDamageShield=10000;p.h.hit(p.enemy,200);assert.equal(p.enemy.hp,10000,'shield absorption does not qualify as full card block');
 const z=await fixture();z.b.cardBlock=1;z.h.hit(z.enemy,100);assert.ok(z.c.run.playerHp<z.engine.maxHp(z.c));assert.equal(z.enemy.hp,10000,'partial block does not qualify');
 const q=await fixture();q.b.cardBlock=10000;q.b.parryChance=1;q.h.hit(q.enemy,20);const parried=q.enemy.hp;q.h.hit(q.enemy,20);assert.equal(q.enemy.hp,parried,'existing parry cannot stack with new counter');
 // Compare two actual one-energy card decisions on identical isolated characters.
 async function decision(id,classId='assassin'){
  const f=await create(classId,null),{c,h,qa}=f,b=h.state(),enemy=b.enemies.find(e=>e.alive);
  Object.assign(enemy,{hp:10000,maxHp:10000,shield:0,weakness:null,resistance:null,reflectTurns:0,champion:false,intent:{type:"attack"}});
  c.run.playerHp=f.engine.maxHp(c);c.currentEnergy=3;b.cardBlock=0;b.nextDamageShield=0;
  let card=c.hand.find(x=>x.id===id);
  if(!card){const i=c.deck.findIndex(x=>x.id===id);assert.ok(i>=0);card=c.deck.splice(i,1)[0];c.hand.push(card)}
  qa.playCard(c.hand.indexOf(card));assert.equal(c.currentEnergy,2);b.actor={type:'enemy'};
  return {...f,b,enemy};
 }
 const attack=await decision('strike'),defense=await decision('defend');
 assert.ok(defense.b.cardBlock>0);const raw=Array.from({length:200},(_,i)=>i+1).filter(n=>defense.h.mitigate(defense.enemy,n)<=defense.b.cardBlock).at(-1);
 assert.ok(raw>0);const hpa=attack.c.run.playerHp,hpd=defense.c.run.playerHp,defenseHp=defense.enemy.hp,attackHp=attack.enemy.hp;
 attack.h.hit(attack.enemy,raw);defense.h.hit(defense.enemy,raw);
 assert.ok(hpa-attack.c.run.playerHp>0);assert.equal(hpd-defense.c.run.playerHp,0);assert.ok(defense.enemy.hp<defenseHp);
 assert.equal(attack.enemy.hp,attackHp);
 console.log('Same enemy strike: unguarded HP loss '+(hpa-attack.c.run.playerHp)+', guarded loss '+(hpd-defense.c.run.playerHp)+', counter '+(defenseHp-defense.enemy.hp)+', attack card dealt '+(10000-attackHp));
 for(const classId of ['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman']){
  const d=await decision('defend',classId),raw=Array.from({length:200},(_,i)=>i+1).filter(n=>d.h.mitigate(d.enemy,n)<=d.b.cardBlock).at(-1);
  assert.ok(raw>0,classId);const before=d.enemy.hp,health=d.c.run.playerHp;d.h.hit(d.enemy,raw);
  assert.ok(d.enemy.hp<before,classId+' can retaliate');assert.equal(d.c.run.playerHp,health);
 }
 const energy=await create('assassin',null);let eb=energy.h.state();energy.c.currentEnergy=1;
 energy.qa.endTurn();assert.equal(energy.h.state()?.actor?.type,'player');
 assert.ok(energy.c.currentEnergy>=4,'one unused energy reaches the next turn');
 const r=await fixture();r.b.cardBlock=10000;r.b.guildRaid=true;r.h.hit(r.enemy,20);assert.equal(r.enemy.hp,10000,'raid is excluded');
 console.log('Guard riposte: real paid block, reload, one receipt, partial block, separate shield, parry and restricted mode PASS');
})().catch(err=>{console.error(err);process.exitCode=1});
