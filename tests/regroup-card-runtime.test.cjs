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
 async function scenario(order,freeGuard=false){
  const {c,h,qa}=await create('assassin',null),b=h.state(),enemy=b.enemies.find(e=>e.alive);
  enemy.hp=1000;enemy.maxHp=1000;c.currentEnergy=5;
  const db=qa.cardDatabase(),put=(id,index)=>{const copy=structuredClone(db[id]);copy.instanceId='regroup-'+index;return copy};
  c.hand=order.map((id,i)=>put(id,i));if(freeGuard)c.hand.find(x=>x.id==='defend').cost=0;
  let guardResult;
  let guards=0;
  for(const id of order){
   const index=c.hand.findIndex(x=>x.id===id);assert.ok(index>=0,id);const before=c.hand.length,played=b.cardsPlayedThisTurn;
   qa.playCard(index);assert.equal(b.cardsPlayedThisTurn,played+1,id+' actually resolved');
   if(id==='defend'){guardResult={draw:c.hand.length-before+1,used:!!b.comboUsed['response:regroup']};guards++;if(guards===1&&order.length>3)c.currentEnergy=3;}
  }
  return guardResult;
 }
 assert.deepEqual(await scenario(['strike','assassin_shadow','defend']),{draw:1,used:true});
 assert.deepEqual(await scenario(['assassin_shadow','strike','defend']),{draw:0,used:false});
 assert.deepEqual(await scenario(['strike','assassin_shadow','defend'],true),{draw:0,used:false});
 assert.deepEqual(await scenario(['strike','assassin_shadow','defend','strike','assassin_shadow','defend']),{draw:0,used:true});
 console.log('Actual card sequence: attack → skill → paid guard draws once; reversed and free guard do not');
})().catch(err=>{console.error(err);process.exitCode=1});
