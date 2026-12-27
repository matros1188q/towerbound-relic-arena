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
(async()=>{
 const api=require('../enemy-cards.js');
 const profiles=[['strike','attack'],['defend','guard'],['assassin_poison_blade','poison']];
 for(const [cardId,family] of profiles){
  const t=await create('assassin','poison'),card=t.qa.cardDatabase()[cardId];assert.ok(card);
  t.c.deck=[JSON.parse(JSON.stringify(card))];t.c.hand=[];t.c.discard=[];t.c.exhaustPile=[];
  let b=setup(t,1,[{champion:true,name:'Зеркальный Страж',mechanic:'reflect'}],null),e=b.enemies[0];
  const receipt=e.intent.enemyMirrorCard;
  assert.ok(receipt,'real mirrored champion copies '+cardId);
  assert.equal(receipt.id,cardId);assert.equal(receipt.name,card.name);assert.equal(e.intent.type,{attack:'attack',guard:'boss_guard',poison:'poison'}[family]);
  assert.match(e.intent.label,new RegExp(card.name));
  const announced=JSON.stringify(e.intent.enemyMirrorCard);t.h.save();
  assert.equal(t.h.restore(t.c),true);b=t.h.state();t.h.plan();e=b.enemies[0];assert.equal(JSON.stringify(e.intent.enemyMirrorCard),announced);
  // Mutation of the hero's piles cannot change the enemy's announced card.
  t.c.deck=[];t.h.plan();assert.equal(JSON.stringify(e.intent.enemyMirrorCard),announced);
  const oldHp=t.c.run.playerHp;
  t.h.enemyTurn(e);
  assert.equal(e.enemyCardLastPlayed.id,cardId);assert.equal(e.enemyCardLastPlayed.card.description,receipt.description);
  const log=b.cardHistory.at(-1);assert.equal(log.cardId,cardId);assert.equal(log.name,card.name);assert.match(log.description,/Зеркальная копия/);
  assert.equal(log.damage,oldHp-t.c.run.playerHp);
  if(family==='guard'){assert.equal(log.damage,0);assert.equal(e.shield,10);assert.ok(log.effects.some(x=>x.includes('щит')));}
  if(family==='poison')assert.equal(b.poisonStacks,1);
  assert.ok(e.enemyCardDeck.mirror.discard.includes(cardId));
  const markup=t.h.markup(b);assert.match(markup,new RegExp(card.name));assert.ok(!markup.includes('enemy_ch'));assert.equal(t.h.historyArt(log),t.h.cardArtPath(card));
  const count=b.cardHistory.length;t.h.enemyTurn(e);assert.equal(b.cardHistory.length,count);
 }
 const fixture={id:'boss',type:'boss',bossArchetype:'mirror-executioner',turnsTaken:0};
 const guard={id:'defend',name:'Защита',effects:{block:9},cost:1};
 let intent=api.plan(fixture,50,{type:'boss_mirror',turn:1},[guard]);assert.equal(intent.enemyCardId,'defend');assert.equal(intent.type,'boss_mirror');
 fixture.turnsTaken=1;assert.ok(api.accept(fixture,intent));
 intent=api.plan(fixture,50,{type:'boss_heavy',turn:2,phaseSurge:true},[guard]);assert.equal(intent.enemyCardId,'enemy_ch1_02','phase surge retains original boss card');
 const ordinary={id:'normal',type:'normal',turnsTaken:0};
 assert.ok(!api.plan(ordinary,1,{type:'attack',turn:1},[guard]).enemyMirrorCard);
 const disabled=await create('assassin','poison');let b=setup(disabled,1,[{tactic:'mirror'}],null);b.dailyBoss=true;disabled.h.plan();assert.ok(b.enemies[0].intent.enemyMirrorCard);delete b.dailyBoss;b.guildRaid=true;disabled.h.plan();assert.ok(!b.enemies[0].intent.enemyMirrorCard);
 console.log('Mirror cards: actual champion uses attack, guard and poison; real journal, stable snapshot and boss phase safety PASS');
})().catch(error=>{console.error(error);process.exitCode=1;});
