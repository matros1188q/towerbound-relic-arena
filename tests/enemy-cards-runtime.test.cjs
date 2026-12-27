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
 for(const file of ['combat-card-history','enemy-cards','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','run-deck-systems'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,forecast:tacticalForecast,hits:enemyIntentHits,markup:battleCardHistoryMarkup,death:endFromDamage};boot();'),ctx);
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
 assert.equal(Object.keys(api.catalog).length,60);
 for(let c=1;c<=5;c++)for(let n=1;n<=12;n++){
  const id='enemy_ch'+c+'_'+String(n).padStart(2,'0'),card=api.get(id);
  assert.ok(card.name&&card.description&&card.cost>=1&&card.cost<=2);assert.equal(api.artPath(id),'./assets/cards/enemy/'+id+'.webp');const art=fs.readFileSync(path.join(root,api.artPath(id)));assert.equal(art.toString('ascii',0,4),'RIFF');assert.equal(art.toString('ascii',8,12),'WEBP');
 }
 for(let floor of [1,51,101,151,201]){
  for(let role of ['normal','tank','healer','poison','bleed','saboteur']){
   const enemy={id:role,role,turnsTaken:0,type:'normal'};
   const chosen=api.plan(enemy,floor,{type:'attack',turn:1});
   assert.equal(api.get(chosen.enemyCardId).chapter,api.chapterFor(floor));
   assert.ok(enemy.enemyCardDeck.hand.includes(chosen.enemyCardId));
   const snapshot=JSON.parse(JSON.stringify(enemy)),again=api.plan(snapshot,floor,{type:'attack',turn:1});
   assert.equal(again.enemyCardId,chosen.enemyCardId);
   snapshot.turnsTaken=1;assert.ok(api.accept(snapshot,again));assert.equal(api.accept(snapshot,again),null);
   assert.ok(snapshot.enemyCardDeck.discard.includes(chosen.enemyCardId));
  }
 }
 for(const role of ['poison','bleed','saboteur']){
  const enemy={id:role,index:0,role,type:'normal',turnsTaken:0},actions=new Set();
  for(let turn=1;turn<=12;turn++){
   const intent=api.plan(enemy,101,{type:role==='saboteur'?'sabotage':role,turn});
   actions.add(intent.type);enemy.turnsTaken=turn;assert.ok(api.accept(enemy,intent));
  }
  assert.ok(actions.size>1,role+' deck must play different effects, not always the same role action');
 }
 const player=await create('assassin','bleed');let playerBattle=setup(player,8,[{role:'normal',hp:1000,maxHp:1000}]);
 const hitIndex=player.c.hand.findIndex(card=>Number(card.effects?.damage)>0),hpBefore=playerBattle.enemies[0].hp;
 assert.ok(hitIndex>=0);player.qa.playCard(hitIndex);
 const heroReceipt=playerBattle.cardHistory.at(-1);assert.equal(heroReceipt.side,'hero');assert.equal(heroReceipt.damage,hpBefore-playerBattle.enemies[0].hp);assert.ok(heroReceipt.damage>0);
 assert.match(player.h.markup(playerBattle),/data-history-id="1"/);
 player.h.save();assert.equal(player.h.restore(player.c),true);playerBattle=player.h.state();assert.equal(playerBattle.cardHistory[0].damage,heroReceipt.damage);
 player.h.death();assert.equal(player.c.run.lastDefeatAnalysis.played,1);
 const a=await create('assassin','bleed');let b=setup(a,8,[{role:'normal'}]);
 let enemy=b.enemies[0],announced=enemy.intent.enemyCardId;
 assert.equal(announced,'enemy_ch1_04');assert.equal(enemy.intent.type,'adaptive_brace');
 a.h.save();assert.equal(a.h.restore(a.c),true);b=a.h.state();a.h.plan();enemy=b.enemies[0];
 assert.equal(enemy.intent.enemyCardId,announced);
 a.h.enemyTurn(enemy);assert.equal(enemy.shield,12);assert.equal(enemy.enemyCardLastPlayed.id,announced);assert.equal(enemy.enemyCardDeck.energy,1);assert.equal(b.cardHistory.length,1);assert.equal(b.cardHistory[0].cardId,announced);assert.ok(b.cardHistory[0].effects.some(x=>x.includes('щит')));
 a.h.enemyTurn(enemy);assert.equal(enemy.shield,12);assert.equal(enemy.enemyCardDeck.energy,1);
 const jam=await create('assassin','poison');b=setup(jam,101,[{role:'saboteur'}],S);enemy=b.enemies[0];
 assert.equal(enemy.intent.enemyCardId,'enemy_ch3_10');jam.h.enemyTurn(enemy);
 assert.ok([...jam.c.hand,...jam.c.discard].some(card=>card.id==='status_slime'));assert.equal(enemy.enemyCardLastPlayed.id,'enemy_ch3_10');
 const heal=await create('bishop','healing');b=setup(heal,51,[{role:'healer',turnsTaken:2},{role:'normal',hp:22}]);enemy=b.enemies[0];
 assert.equal(enemy.intent.enemyCardId,'enemy_ch2_06');heal.h.enemyTurn(enemy);assert.equal(b.enemies[1].hp,42);
 const stun=await create('assassin','poison');b=setup(stun,1,[{role:'poison'}],null);enemy=b.enemies[0];enemy.stunned=true;
 stun.h.enemyTurn(enemy);assert.ok(!enemy.enemyCardLastPlayed);assert.equal(enemy.enemyCardDeck.energy,2);
 const daily=await create('assassin','poison');b=setup(daily,1,[{role:'normal'}],null);b.dailyBoss=true;daily.h.plan();assert.ok(b.enemies[0].intent.enemyCardId);delete b.dailyBoss;b.guildRaid=true;daily.h.plan();assert.ok(!b.enemies[0].intent.enemyCardId);
 console.log('60 enemy cards · live execution, save/reload, once-only, adaptive support, stun and side encounter deck and raid isolation PASS');
})().catch(error=>{console.error(error);process.exitCode=1;});
