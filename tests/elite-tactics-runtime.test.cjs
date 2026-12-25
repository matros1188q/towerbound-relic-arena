'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch){
 const r={...element(),contains:()=>false},body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-card-history','elite-tactics','enemy-cards','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,forecast:tacticalForecast,hits:enemyIntentHits,markup:battleCardHistoryMarkup,historyArt,cardArtPath,death:endFromDamage,kill:finishCurrentEnemy,eligible:eligibleRewardCard,queueTrophy:queueEliteTrophyReward,deckLimit:deckCardLimit,cardOpen:cardIsOpen,claim:handleOverlayClick};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,10);
 const c=engine.state.characters[0];c.run.active=true;
 qa.startStage(1);return {qa,c,engine,h:ctx.depthHooks,document};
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
 const E=require('../elite-tactics.js');
 assert.equal(Object.keys(E.cards).length,6);
 assert.equal(new Set(Object.keys(E.profiles).map(role=>JSON.stringify(E.pool({role})))).size,6);
 for(const card of Object.values(E.cards)){
  assert.equal(card.cost,1);assert.equal(card.rarity,'rare');assert.equal(card.classId,'common');assert.equal(card.eliteTrophy,true);
  assert.match(card.image,/assets\/cards\/enemy\/enemy_ch1_\d+\.webp$/);
 }
 const specs={normal:'boss_heavy',tank:'boss_guard',healer:'boss_drain',poison:'boss_hex',bleed:'boss_double',saboteur:'boss_hex'};
 for(const [role,action] of Object.entries(specs)){
  const t=await create('assassin','poison'),b=setup(t,1,[{role,type:'elite',turnsTaken:2,hp:50,maxHp:100}],null),enemy=b.enemies[0];
  assert.equal(enemy.intent.type,action,role+' special');assert.ok(enemy.intent.eliteTactic&&enemy.intent.eliteDetails);assert.match(enemy.intent.label,/ЭЛИТА/);
  const planned=enemy.intent.enemyCardId,oldHp=t.c.run.playerHp,shield=enemy.shield;
  t.h.save();assert.equal(t.h.restore(t.c),true);const restored=t.h.state(),e=restored.enemies[0];t.h.plan();assert.equal(e.intent.enemyCardId,planned);
  t.h.enemyTurn(e);assert.equal(e.enemyCardLastPlayed.id,planned);
  const receipt=restored.cardHistory.at(-1);assert.equal(receipt.cardId,planned);assert.equal(receipt.damage,oldHp-t.c.run.playerHp);
  if(role==='tank'){assert.equal(e.shield,shield+10);assert.equal(receipt.damage,0);}
  if(role==='poison'||role==='saboteur')assert.equal(restored.playerWeakTurns,2);
  if(role==='bleed')assert.equal(e.intent.hits.length,2);
 }
 const t=await create('assassin','poison');let b=setup(t,1,[{role:'poison',type:'elite'}],null),e=b.enemies[0];
 assert.ok(E.cards.elite_trophy_poison);assert.equal(t.h.deckLimit(E.cards.elite_trophy_poison),1);
 assert.equal(t.h.cardOpen(E.cards.elite_trophy_poison,t.c),false);
 e.hp=0;e.alive=false;t.h.kill();
 assert.ok(t.c.pendingCardReward?.some(x=>x.id==='elite_trophy_poison'),'actual canonical elite victory creates a trophy offer');
 assert.ok(t.c.eliteTrophyOfferFloors.includes(1));assert.equal(t.h.eligible(t.c,E.cards.elite_trophy_poison),true);
 assert.equal(t.c.deck.some(x=>x.id==='elite_trophy_poison'),false,'a reward choice does not pre-claim');
 const offer=JSON.stringify(t.c.pendingCardRewardOffer);t.h.kill();assert.equal(JSON.stringify(t.c.pendingCardRewardOffer),offer);
 assert.equal(t.h.queueTrophy(t.c,{id:'elite_trophy_poison',floor:1,role:'poison'},true),false);
 const index=t.c.pendingCardReward.findIndex(card=>card.id==='elite_trophy_poison'),overlay={isConnected:true,dataset:{rewardCharacter:String(t.c.id),rewardOffer:t.c.pendingCardRewardOffer.id},remove(){this.isConnected=false;}};
 const button={dataset:{cardRewardPick:String(index)},isConnected:true,closest:()=>overlay};
 const event={target:{closest:()=>button},preventDefault:noop};
 t.document.querySelector=selector=>selector==='.card-reward-overlay'&&overlay.isConnected?overlay:null;
 t.h.claim(event);assert.equal(t.c.pendingCardReward,null);
 assert.equal(t.c.deck.filter(x=>x.id==='elite_trophy_poison').length,1,'real reward click creates one playable copy');
 assert.ok(t.engine.state.account.unlockedCards.includes('elite_trophy_poison'),'real reward click unlocks collection');
 assert.equal(t.h.cardOpen(E.cards.elite_trophy_poison,t.c),true);
 t.h.claim(event);assert.equal(t.c.deck.filter(x=>x.id==='elite_trophy_poison').length,1,'stale click cannot duplicate trophy');

 // No repeat reward when returning to the same floor, training, daily, temporary or replay.
 const stage={stage:4,mobs:[{type:'elite'}]},foe={type:'elite',role:'tank',index:0},result={firstClear:true,killedIndex:0};
 assert.ok(E.candidate(t.c,foe,stage,result,{owned:[]}));
 assert.equal(E.candidate(t.c,foe,stage,{...result,firstClear:false}),null);
 for(const flags of [{autoReplay:true},{temporaryEncounterType:'tower'},{expeditionRoute:'swift'}])assert.equal(E.candidate(t.c,foe,{...stage,...flags},result),null);
 assert.equal(E.candidate(t.c,foe,stage,result,{owned:['elite_trophy_tank']}),null);
 assert.equal(E.candidate({...t.c,run:{...t.c.run,dailyChallengeActive:true}},foe,stage,result),null);
 assert.equal(E.candidate(t.c,{...foe,type:'boss'},stage,result),null);
 // Original mirror must use its copied hero card, not an elite replacement.
 const mirror={type:'elite',role:'tank',champion:true,name:'Зеркальный Страж'};
 assert.equal(E.plan(mirror,{type:'attack',turn:3}).type,'attack');
 assert.equal(E.plan({type:'elite',role:'tank'},{type:'heal',turn:3,adaptive:'triage'}).type,'heal');
 console.log('Six distinct elite decks & tactics, actual accepted actions and first-clear trophy offer, isolation/dedup PASS');
})().catch(err=>{console.error(err);process.exitCode=1;});
