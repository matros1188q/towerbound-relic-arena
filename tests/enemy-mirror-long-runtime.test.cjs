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
 for(const file of ['combat-card-history','enemy-cards','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,forecast:tacticalForecast,hits:enemyIntentHits,markup:battleCardHistoryMarkup,historyArt,cardArtPath,death:endFromDamage};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,10);
 const c=engine.state.characters[0];c.run.active=true;
 qa.startStage(1);return {qa,c,engine,h:ctx.depthHooks};
}

const P={attacks:3,defenses:0,skills:0,block:0,played:3},D={attacks:0,defenses:2,skills:0,block:40,played:2},S={attacks:0,defenses:0,skills:2,block:0,played:2};
function setup(t,stage,roles,history=P){
 const b=t.h.state(),seed=b.enemies.find(e=>e.alive);
 b.stage=stage;b.round=2;b.playerTurnCount=1;b.lastPlayerTactics=history;b.adaptiveMobPlan=null;b.isPlayerTurn=true;b.cardBlock=0;
 b.enemies=roles.map((entry,index)=>({...seed,index,id:'adaptive-test-'+index,type:'normal',role:entry.role||'normal',champion:false,tactic:null,mechanic:null,alive:true,dead:false,hp:100,maxHp:100,turnsTaken:1,poison:0,bleed:0,burn:0,weak:0,vulnerable:0,shield:0,stunned:false,provoked:false,adaptiveLastPlannedTurn:0,intent:null,...entry}));
 // A local, isolated QA encounter uses the original stage for persistence; the
 // adaptive floor is also set on the canonical record so restoration agrees.
 t.c.run.stage.stage=stage;
 t.c.run.stage.mobs=b.enemies.map(e=>({index:e.index,type:e.type,role:e.role,mobId:e.mobId}));
 t.c.run.stage.count=b.enemies.length;t.c.run.stage.targetIndex=0;
 b.targetIndex=0;b.enemy=b.enemies[0];b.enemyHp=b.enemy.hp;b.count=b.enemies.length;
 t.h.plan();return b;
}
// Adversarial long battle: real production resolver, repeated turn requests,
// serialized/restored live snapshots, and bounded card history/deck sizes.
(async()=>{
 const t=await create('assassin','poison');
 t.c.deck=['strike','defend','assassin_poison_blade'].map(id=>JSON.parse(JSON.stringify(t.qa.cardDatabase()[id])));
 t.c.hand=[];t.c.discard=[];t.c.exhaustPile=[];
 let b=setup(t,1,[{champion:true,name:'Зеркальный Страж',mechanic:'reflect',maxHp:100000,hp:100000}],null);
 const cards=new Set();let total=0,restores=0;
 for(let i=0;i<80;i++){
  const e=b.enemies[0];
  b.lastPlayerTactics=null;b.adaptiveMobPlan=null;t.c.run.playerHp=t.engine.maxHp(t.c);b.poisonStacks=0;b.cardBlock=0;
  t.h.plan();const chosen=e.intent.enemyCardId,before=e.turnsTaken;
  t.h.enemyTurn(e);
  assert.equal(e.turnsTaken,before+1);
  assert.equal(e.enemyCardLastPlayed.id,chosen);
  const receipt=b.cardHistory.at(-1);assert.equal(receipt.cardId,chosen);assert.equal(receipt.side,'enemy');
  cards.add(receipt.cardId);total++;
  t.h.enemyTurn(e);assert.equal(e.turnsTaken,before+1,'duplicate enemy request must not execute a second card');
  assert.equal(b.cardHistory.at(-1).id,receipt.id,'duplicate request must not issue another receipt');
  b.round++;b.playerTurnCount++;
  const state=e.enemyCardDeck;
  assert.ok(state.hand.length+state.draw.length+state.discard.length<25,'normal enemy deck remains bounded');
  assert.equal(state.mirror.hand.length+state.mirror.draw.length+state.mirror.discard.length,3,'mirror pile conservation');
  assert.ok(b.cardHistory.length<=60,'battle receipt history is bounded');
  if(i%7===0){
   t.h.plan();const chosen2=e.intent.enemyCardId;
   t.h.save();assert.equal(t.h.restore(t.c),true);restores++;b=t.h.state();t.h.plan();
   assert.equal(b.enemies[0].intent.enemyCardId,chosen2,'announced card must not reroll after restoring');
  }
 }
 assert.equal(total,80);assert.equal(cards.size,3);assert.equal(b.cardHistory.length,60);assert.equal(restores,12);
 console.log('LONG ENEMY MIRROR VM PASS',JSON.stringify({turns:total,unique:[...cards],history:b.cardHistory.length,saveRestore:restores}));
})().catch(error=>{console.error(error);process.exitCode=1;});
