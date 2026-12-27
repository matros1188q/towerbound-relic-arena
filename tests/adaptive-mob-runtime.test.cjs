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
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','run-deck-systems'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,forecast:tacticalForecast,hits:enemyIntentHits};boot();'),ctx);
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
 // Actual selected intent must stay unchanged when the current player changes strategy and after save/restore.
 const a=await create('assassin','bleed');let b=setup(a,8,[{role:'normal'}]);
 assert.equal(b.enemies[0].intent.type,'adaptive_brace');assert.equal(b.enemies[0].intent.damage,0);
 const saved=JSON.stringify(b.adaptiveMobPlan);b.lastPlayerTactics=D;a.h.plan();assert.equal(JSON.stringify(b.adaptiveMobPlan),saved);
 a.h.save();assert.equal(a.c.run.stage.uiBattleSnapshot.combatState.adaptiveMobPlan.round,2);
 assert.equal(a.h.restore(a.c),true);b=a.h.state();a.h.plan();assert.equal(b.enemies[0].intent.type,'adaptive_brace');
 a.h.enemyTurn(b.enemies[0]);assert.equal(b.enemies[0].shield,12);assert.ok(b.enemies[0].adaptiveLastPlannedTurn===2);
 // A fixed cover target can be attacked/killed, and the enemy won't silently redirect the shield.
 const cover=await create('destroyer','greatsword');b=setup(cover,51,[{role:'tank'},{role:'normal',hp:30},{role:'normal',hp:80}]);
 assert.equal(b.enemies[0].intent.adaptive,'cover');assert.equal(b.enemies[0].intent.targetIndex,1);
 b.enemies[1].alive=false;b.enemies[1].hp=0;cover.h.plan();assert.equal(b.enemies[0].intent.amount,0);
 cover.h.enemyTurn(b.enemies[0]);assert.equal(b.enemies[2].shield,0);
 // Actual healing on an odd enemy turn; the provoked healer then cancels on the next fixture.
 const heal=await create('bishop','healing');b=setup(heal,51,[{role:'healer',turnsTaken:2},{role:'normal',hp:22}]);
 assert.equal(b.enemies[0].intent.type,'heal');assert.equal(b.enemies[0].intent.turn,3);heal.h.enemyTurn(b.enemies[0]);assert.equal(b.enemies[1].hp,42);
 const interrupted=await create('bishop','healing');b=setup(interrupted,51,[{role:'healer'},{role:'normal',hp:22}]);b.enemies[0].provoked=true;interrupted.h.plan();assert.equal(b.enemies[0].intent.amount,0);
 interrupted.h.enemyTurn(b.enemies[0]);assert.equal(b.enemies[1].hp,22);
 // Actual saboteur uses the displayed type, not a random redraw.
 const jam=await create('assassin','poison');b=setup(jam,101,[{role:'saboteur'}],S);
 assert.equal(b.enemies[0].intent.cardId,'status_slime');jam.h.enemyTurn(b.enemies[0]);
 assert.ok([...jam.c.hand,...jam.c.discard].some(card=>card.id==='status_slime'&&card.sabotageSource==='adaptive-test-0'));
 // Same damage forecast and actual partial bypass despite enough blocking armor.
 const f=await create('destroyer','greatsword');b=setup(f,151,[{role:'normal'}],D);b.cardBlock=100000;
 assert.equal(b.enemies[0].intent.type,'adaptive_feint');const predicted=b.enemies[0].intent.damage,before=f.c.run.playerHp;
 const forecast=f.h.forecast(b.enemies,b.cardBlock,0,f.h.hits);
 assert.equal(forecast.loss,Math.floor(predicted*.25));
 f.h.enemyTurn(b.enemies[0]);assert.equal(before-f.c.run.playerHp,forecast.loss);assert.equal(b.cardBlock,100000-(predicted-forecast.loss));
 const cleanse=await create('shaman','nature');b=setup(cleanse,201,[{role:'tank'},{role:'normal',poison:7,bleed:1}]);
 assert.equal(b.enemies[0].intent.type,'adaptive_cleanse');assert.equal(b.enemies[0].intent.damage,0);cleanse.h.enemyTurn(b.enemies[0]);assert.equal(b.enemies[1].poison,5);
 // The observation comes from accepted cards in the preceding live hero turn, not from a hypothetical fixture.
 const history=await create('assassin','bleed');b=setup(history,8,[{role:'normal',hp:100000,maxHp:100000}],{played:0});
 history.c.currentEnergy=3;history.c.hand=Array.from({length:3},(_,i)=>({...JSON.parse(JSON.stringify(history.qa.cardDatabase().strike)),instanceId:'history-'+i}));
 for(let i=0;i<3;i++)history.qa.playCard(0);
 assert.equal(b.turnCards.filter(x=>x==='attack').length,3);assert.ok(!b.enemies[0].intent.adaptive);
 history.qa.endTurn();b=history.h.state();assert.equal(b.lastPlayerTactics.attacks,3);assert.equal(b.round,3);assert.equal(b.enemies[0].intent.adaptive,'brace');
 const opener=await create('destroyer','greatsword');b=setup(opener,151,[{role:'normal',turnsTaken:0},{role:'healer',turnsTaken:0}],null);
 assert.equal(b.enemies[0].intent.type,'adaptive_feint');assert.ok(b.enemies[0].intent.damage>0);
 b.dailyBoss=true;b.adaptiveMobPlan=null;opener.h.plan();assert.ok(!b.enemies[0].intent.adaptive,'daily encounter remains untouched');
 // A legacy save already mid-turn must not invent a new move after a player spent energy.
 const legacy=await create('destroyer','greatsword');b=setup(legacy,151,[{role:'normal',turnsTaken:0},{role:'healer',turnsTaken:0}],null);
 b.adaptiveMobPlan=null;b.cardsPlayedThisTurn=1;b.turnCards=['attack'];for(const e of b.enemies){e.intent=null;e.adaptiveLastPlannedTurn=0;}
 legacy.h.plan();assert.ok(!b.enemies.some(e=>e.intent.adaptive));assert.deepEqual(Object.keys(b.adaptiveMobPlan.choices),[]);
 console.log('Actual adaptive mob resolver: stable plan, reload, shield, cover cancel, triage, interrupt, jam, forecast and bypass, cleanse PASS');
})().catch(error=>{console.error(error);process.exitCode=1});
