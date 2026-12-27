'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,focus:noop,hasAttribute:()=>false,removeAttribute:noop,remove:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(stage=20){
 const r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-card-history','elite-tactics','enemy-cards','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','run-deck-systems'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,plan:planEnemyIntents,make:createCardInstance,finish:finishCurrentEnemy,release:releaseCombatManeuvers,endDamage:endFromDamage,ensure:ensureCardDeck,preview:previewCardOutcome,options:cardChoiceOptions,resolve:resolveCardPlay,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,affinities:enemyAffinityText,handMarkup:renderHand};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур','assassin');qa.prepareSpecialization('poison',10);
 const c=engine.state.characters[0];c.run.active=true;c.progress.currentStage=stage;c.progress.highestEver=stage-1;
 qa.startStage(stage);const h=ctx.depthHooks;const b=h.state();c.run.playerHp=engine.maxHp(c);
 function hand(){const card=JSON.parse(JSON.stringify(qa.cardDatabase().poison_x_weaken));card.instanceId='prepared-attack-test';c.hand=[card];c.currentEnergy=3;return card;}
 return {qa,c,engine,h,b,hand,ctx};
}

const all=c=>[...c.deck,...c.hand,...c.discard,...c.exhaustPile];
function sameCount(c,card){return all(c).filter(item=>item.instanceId===card.instanceId).length;}
async function encounter(stage=21){
 const f=await create(stage),{c,h,b}=f;
 const enemy=b.enemies.find(e=>e.alive&&e.type!=="boss");
 assert.ok(enemy,"normal fight");
 Object.assign(enemy,{type:"normal",role:"saboteur",tactic:null,champion:false,mechanic:null,turnsTaken:1,hp:10000,maxHp:10000,intent:null,stunned:false});
 c.run.stage.mobs[enemy.index]={...c.run.stage.mobs[enemy.index],type:"normal",role:"saboteur",tactic:null,champion:false,mechanic:null};
 for(const foe of b.enemies)if(foe!==enemy){foe.stunned=true;foe.role="normal";foe.tactic=null;foe.champion=false;}
 b.round=2;b.cardsPlayedThisTurn=0;b.turnCards=[];b.adaptiveMobPlan={round:2,choices:{}};
 c.currentEnergy=3;c.run.playerHp=f.engine.maxHp(c);
 // Use real cards from existing piles, not duplicate definitions or synthetic copies.
 c.hand.push(...c.deck.splice(0,Math.max(0,5-c.hand.length)));
 const card=c.hand.find(x=>x.id==="assassin_poison_blade")||all(c).find(x=>x.id==="assassin_poison_blade");
 if(!c.hand.includes(card)){const pile=[c.deck,c.discard,c.exhaustPile].find(x=>x.includes(card));pile.splice(pile.indexOf(card),1);c.hand.push(card)}
 assert.ok(card);card.cost=3;card.isUpgraded=true;card.mutation={choice:"guard",testReceipt:"unchanged"};card.effects={...card.effects,block:5};
 // Exact duplicate ID but not exact instance: eligible cards with lower cost cannot redirect theft.
 for(const x of c.hand)if(x!==card&&x.cost>2)x.cost=1;
 return {...f,enemy,card};
}
(async()=>{
 // An announcement is exact, stable across preview/replans and visibly marks only one copy.
 const f=await encounter(),{h,c,b,enemy,card,qa}=f;
 h.plan();assert.equal(enemy.intent.type,"card_theft");
 assert.equal(enemy.intent.damage,0);assert.deepEqual(Array.from(enemy.intent.hits),[]);
 assert.ok(enemy.intent.theftDetails.includes(card.name));
 assert.equal(b.cardTheftPlan.instanceId,card.instanceId);
 const markup=h.handMarkup();assert.equal((markup.match(/data-card-theft-target="true"/g)||[]).length,1);assert.match(markup,/Кража/);
 const planned=JSON.stringify(b.cardTheftPlan);h.plan();assert.equal(JSON.stringify(b.cardTheftPlan),planned);
 assert.equal(sameCount(c,card),1);h.save();assert(h.restore(c));let live=h.state();
 assert.equal(live.cardTheftPlan.instanceId,card.instanceId);
 // Leaving the targeted card in hand on the announced turn causes a real theft.
 qa.endTurn();live=h.state();assert.ok(live);assert.equal(live.cardTheftPlan.state,"stolen");
 assert.equal(c.exhaustPile.filter(x=>x.instanceId===card.instanceId).length,1);
 assert.equal(sameCount(c,card),1);assert.ok(!c.hand.some(x=>x.instanceId===card.instanceId));
 // The held card is part of the durable deck inventory, not an exhausted duplicate generated by ensureCardDeck.
 const held=c.exhaustPile.find(x=>x.instanceId===card.instanceId);
 assert.equal(held.isUpgraded,true);assert.equal(held.mutation.testReceipt,"unchanged");
 h.ensure(c);assert.equal(sameCount(c,card),1);
 h.save();assert(h.restore(c));live=h.state();assert.equal(live.cardTheftPlan.state,"stolen");
 assert.equal(c.exhaustPile.filter(x=>x.instanceId===card.instanceId).length,1);
 const wrong=live.enemies.find(e=>e.alive&&e.index!==enemy.index);
 if(wrong){wrong.hp=0;h.finish();live=h.state();assert.ok(live);assert.equal(live.cardTheftPlan.state,"stolen");}
 const thief=live.enemies.find(e=>e.index===enemy.index);thief.hp=0;h.finish();
 assert.equal(sameCount(c,card),1);assert.ok(!c.exhaustPile.some(x=>x.instanceId===card.instanceId));
 assert.ok(c.hand.some(x=>x.instanceId===card.instanceId)||c.discard.some(x=>x.instanceId===card.instanceId)||c.deck.some(x=>x.instanceId===card.instanceId));
 assert.equal(all(c).find(x=>x.instanceId===card.instanceId).mutation.testReceipt,"unchanged");
 h.finish();assert.equal(sameCount(c,card),1);
 // Playing exactly that card before the thief's turn evades. No second targeting or fallback.
 const p=await encounter();p.h.plan();
 const id=p.card.instanceId,index=p.c.hand.findIndex(x=>x.instanceId===id);
 p.h.resolve(index,"default");assert.ok(p.h.state());p.h.plan();assert.equal(p.h.state().cardTheftPlan.state,"evaded");
 p.qa.endTurn();assert.ok(p.h.state());assert.notEqual(p.h.state().cardTheftPlan.state,"stolen");assert.equal(sameCount(p.c,p.card),1);
 // Stun / intervention, defeat cleanup, and restricted modes.
 const s=await encounter();s.h.plan();s.enemy.stunned=true;s.qa.endTurn();assert.notEqual(s.h.state()?.cardTheftPlan?.state,"stolen");assert.equal(sameCount(s.c,s.card),1);
 const d=await encounter();d.h.plan();d.qa.endTurn();assert.equal(d.h.state()?.cardTheftPlan?.state,"stolen");
 d.h.release(d.c,d.h.state());assert.ok(!d.c.exhaustPile.some(x=>x.instanceId===d.card.instanceId));assert.equal(sameCount(d.c,d.card),1);
 d.h.release(d.c,d.h.state());assert.equal(sameCount(d.c,d.card),1);
 // Saved enemy phase before theft: the precise card is eligible at end-turn,
 // never a card played/discarded earlier in the turn.
 const q=await encounter();q.h.plan();q.ctx.__TB_BALANCE_SYNC_TURNS=false;q.qa.endTurn();
 let qb=q.h.state();assert.equal(qb.cardTheftPlan.state,"ready");
 q.h.save();assert(q.h.restore(q.c));qb=q.h.state();assert.equal(qb.cardTheftPlan.state,"ready");
 const qo=qb.enemies.find(e=>e.index===q.enemy.index);q.h.enemyTurn(qo);
 assert.equal(qb.cardTheftPlan.state,"stolen");assert.equal(sameCount(q.c,q.card),1);
 q.h.enemyTurn(qo);assert.equal(sameCount(q.c,q.card),1);
 // A saved death receipt must recover the card even before normal kill rewards finish.
 qo.hp=0;qo.alive=false;q.h.save();assert(q.h.restore(q.c));
 assert.equal(q.h.state().cardTheftPlan.state,"returned");assert.equal(sameCount(q.c,q.card),1);
 assert.ok(!q.c.exhaustPile.some(x=>x.instanceId===q.card.instanceId));
 const handFull=await encounter();handFull.h.plan();handFull.qa.endTurn();
 let hb=handFull.h.state();
 assert.equal(hb.cardTheftPlan.state,"stolen");
 while(handFull.c.hand.length<10&&(handFull.c.deck.length||handFull.c.discard.length))handFull.c.hand.push((handFull.c.deck.length?handFull.c.deck:handFull.c.discard).shift());
 const ht=hb.enemies.find(x=>x.index===handFull.enemy.index);ht.hp=0;handFull.h.finish();
 assert.equal(sameCount(handFull.c,handFull.card),1);assert.ok(handFull.c.hand.length<=10);
 assert.ok(!handFull.c.exhaustPile.some(x=>x.instanceId===handFull.card.instanceId));
 const death=await encounter();death.h.plan();death.qa.endTurn();assert.equal(death.h.state().cardTheftPlan.state,"stolen");
 death.c.run.playerHp=0;death.h.endDamage("enemy-attack");
 assert.equal(sameCount(death.c,death.card),1);assert.ok(!death.c.exhaustPile.some(x=>x.instanceId===death.card.instanceId));
 const scarce=await encounter();scarce.c.deck.push(...scarce.c.hand.splice(2));scarce.h.plan();assert.equal(scarce.b.cardTheftPlan,undefined);
 const replay=await encounter();replay.c.run.stage.autoReplay={version:1};replay.h.plan();assert.equal(replay.b.cardTheftPlan,undefined);
 const daily=await encounter();daily.c.run.dailyChallengeActive=true;daily.h.plan();assert.equal(daily.b.cardTheftPlan,undefined);
 for(const key of ["guildRaid","dailyBoss","towerFloor","endlessChallenge"]){const x=await encounter();x.b[key]=true;x.h.plan();assert.notEqual(x.enemy.intent?.type,"card_theft");assert.equal(x.b.cardTheftPlan,undefined);}
 const easy=await encounter(3);easy.h.plan();assert.notEqual(easy.enemy.intent?.type,"card_theft");
 console.log("Card theft runtime: announced exact copy, real enemy phase, save/restore, wrong/right kills, no duplicated copy, play/stun counter and disabled modes PASS");
})().catch(err=>{console.error(err);process.exitCode=1});
