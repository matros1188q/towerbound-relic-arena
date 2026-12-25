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
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.depthHooks={state:()=>battle,make:createCardInstance,ensure:ensureCardDeck,finish:finishCurrentEnemy,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,choose:chooseCombatPosition,offer:maneuverCardOffer,queue:queueCombatManeuver,trigger:triggerReservedReaction,settle:settleCombatManeuvers,positionMultiplier:positionCardMultiplier,mitigate:(enemy,raw)=>mitigatedStrike(live(),enemy,raw,1,engine.getCombatStats(live())),markup:combatManeuverMarkup};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,10);
 const c=engine.state.characters[0];c.run.active=true;
 qa.startStage(1);return {qa,c,engine,h:ctx.depthHooks};
}

(async()=>{
 const A=await create('assassin',null),{c,h,qa}=A;let b=h.state();
 assert.equal(h.positionMultiplier('close',false),1.12);assert.equal(h.positionMultiplier('far',true),1.12);assert.equal(h.positionMultiplier('cover',false),.85);
 const target=b.enemies.find(e=>e.alive),before=h.mitigate(target,10000),energy=c.currentEnergy;
 assert.equal(h.choose('cover'),true);assert.equal(c.currentEnergy,energy-1);assert.equal(h.choose('far'),false);assert.equal(h.mitigate(target,10000),Math.round(before*.85));
 h.save();assert.equal(h.restore(c),true);b=h.state();assert.equal(b.combatPosition,'cover');assert.equal(h.choose('far'),false);
 c.currentEnergy=3;
 c.hand.push({id:'test-defense',name:'Тест защиты',type:'skill',cost:1,effects:{block:10},instanceId:'test-defense-1'});
 let index=c.hand.length-1,offer=h.offer(c.hand[index],'reaction');assert.ok(offer,JSON.stringify(c.hand[index]));
 const block=offer.block;assert.equal(h.queue(index,'reaction'),true);assert.equal(c.currentEnergy,2);assert.ok(!c.hand.some(card=>card.id==='test-defense'));
 h.save();assert.equal(h.restore(c),true);b=h.state();assert.equal(b.reservedReaction.card.instanceId,'test-defense-1');assert.equal(c.currentEnergy,2);
 b.actor={type:'enemy'};b.cardBlock=5;assert.equal(h.trigger(c,4),false);
 assert.equal(h.trigger(c,100),true);assert.equal(b.cardBlock,5+block);assert.equal(h.trigger(c,1000),false);
 assert.equal(c.discard.filter(card=>card.id==='test-defense').length,1);
 // A skipped reaction goes to discard only once at next player turn, not exhaustion.
 b.actor={type:'player'};b.round++;c.currentEnergy=3;c.hand.push({id:'test-defense-2',name:'Щит',type:'skill',cost:1,effects:{block:6},instanceId:'test-defense-2',exhaust:true});
 assert.equal(h.queue(c.hand.length-1,'reaction'),true);b.round++;h.settle();h.settle();assert.equal(c.discard.filter(card=>card.id==='test-defense-2').length,1);assert.equal(c.exhaustPile.filter(card=>card.id==='test-defense-2').length,0);
 const B=await create('elemental',null),d=B.c,g=B.h;let st=g.state(),enemy=st.enemies[0];enemy.hp=1000;enemy.maxHp=1000;d.currentEnergy=3;
 d.hand.push({id:'test-charge',name:'Пламя',type:'spell',cost:2,effects:{damage:15,damageType:'fire'},instanceId:'test-charge-1'});
 assert.ok(g.offer(d.hand.at(-1),'charge'));assert.equal(g.queue(d.hand.length-1,'charge'),true);assert.equal(d.currentEnergy,1);assert.ok(!d.hand.some(card=>card.id==='test-charge'));
 g.save();assert.equal(g.restore(d),true);st=g.state();assert.equal(st.chargedSpell.card.instanceId,'test-charge-1');assert.equal(d.currentEnergy,1);
 const start=st.enemies[0].hp;g.settle();assert.equal(st.enemies[0].hp,start,'charge cannot resolve on same turn');
 st.round++;d.currentEnergy=3;g.settle();assert.ok(st.enemies[0].hp<start,'real attack resolved');assert.equal(d.currentEnergy,3);assert.equal(st.chargedSpell,undefined);assert.equal(d.discard.filter(card=>card.id==='test-charge').length,1);
 const later=st.enemies[0].hp;g.settle();assert.equal(st.enemies[0].hp,later,'one resolution only');
 st.round++;d.hand.push({id:'test-charge-2',name:'Лёд',type:'spell',cost:2,effects:{damage:8,damageType:'ice'},instanceId:'test-charge-2'});
 assert.equal(g.queue(d.hand.length-1,'charge'),true);g.damage(d,1);assert.equal(st.chargedSpell,undefined);assert.equal(d.discard.filter(card=>card.id==='test-charge-2').length,1);st.round++;g.settle();assert.equal(st.enemies[0].hp,later);

 // Exercise actual enemy queue and next player phase, not just direct helpers.
 const C=await create('assassin',null),hero=C.c,ch=C.h;let combat=ch.state(),foe=combat.enemies[0];
 hero.currentEnergy=3;foe.hp=1000;foe.maxHp=1000;foe.role='normal';foe.type='normal';combat.cardBlock=0;
 hero.hand.push({id:'queue-shield',name:'Щит ночи',type:'skill',cost:1,effects:{block:12},instanceId:'queue-shield'});
 assert.equal(ch.queue(hero.hand.length-1,'reaction'),true);ch.plan();
 C.qa.endTurn();combat=ch.state();assert.ok(combat?.round>=2);assert.equal(combat.reservedReaction,undefined);assert.equal(combat.objectiveStats.cardsPlayed,1);
 assert.ok([...hero.deck,...hero.hand,...hero.discard,...hero.exhaustPile].filter(card=>card.id==='queue-shield').length===1);
 const D=await create('elemental',null),mage=D.c,dh=D.h;combat=dh.state();foe=combat.enemies[0];foe.hp=1000;foe.maxHp=1000;for(const foe of combat.enemies)foe.stunned=true;dh.plan();
 mage.currentEnergy=3;mage.hand.push({id:'queue-fire',name:'Огонь',type:'spell',cost:2,effects:{damage:15,damageType:'fire'},instanceId:'queue-fire'});
 assert.equal(dh.queue(mage.hand.length-1,'charge'),true);const oldHp=foe.hp;
 D.qa.endTurn();combat=dh.state();assert.ok(combat?.round>=2);assert.ok(combat.enemies[0].hp<oldHp,JSON.stringify({hp:combat.enemies[0].hp,oldHp,charge:combat.chargedSpell,round:combat.round,actor:combat.actor,enemy:combat.enemies.map(x=>({hp:x.hp,stunned:x.stunned,intent:x.intent?.type})),hero:mage.run.playerHp}));assert.equal(combat.chargedSpell,undefined);
 assert.ok([...mage.deck,...mage.hand,...mage.discard,...mage.exhaustPile].filter(card=>card.id==='queue-fire').length===1);
 // Baseline cards are real required cards, not unattached test cards.
 const E=await create('assassin',null), e=E.c,eh=E.h;
 let eb=eh.state();
 e.currentEnergy=3;
 const piles=()=>[...e.deck,...e.hand,...e.discard,...e.exhaustPile];
 const original=piles().find(x=>x.id==='defend');
 assert.ok(original);
 if(!e.hand.includes(original)){for(const p of ['deck','discard','exhaustPile']){const i=e[p].indexOf(original);if(i>=0)e[p].splice(i,1);}e.hand.push(original);}
 const baseline=piles().filter(x=>x.id==='defend').length;
 assert.ok(eh.offer(original,'reaction'));assert.equal(eh.queue(e.hand.indexOf(original),'reaction'),true);
 eh.ensure(e);assert.equal(piles().filter(x=>x.id==='defend').length+1,baseline,'queued mandatory card must not regenerate');
 eh.save();assert.equal(eh.restore(e),true);eb=eh.state();eh.ensure(e);
 assert.equal(piles().filter(x=>x.id==='defend').length+1,baseline,'restored receipt must not regenerate base card');
 eb.actor={type:'enemy'};eb.cardBlock=0;assert.equal(eh.trigger(e,1000),true);
 assert.equal(piles().filter(x=>x.id==='defend').length,baseline,'trigger returns exactly one real card');
 const history=eb.cardHistory.find(x=>x.cardId==='defend');assert.ok(history);
 assert.ok(!history.effects.some(x=>/^(Энергия|Карты в руке) \+/.test(x)),JSON.stringify(history));
 // Win before a queued reaction can fire: no lost upgraded/persistent card.
 const G=await create('assassin',null),heroG=G.c,gh=G.h;
 const gb=gh.state(),shieldG=[...heroG.deck,...heroG.hand].find(card=>card.id==='defend');
 assert.ok(shieldG);heroG.currentEnergy=3;
 if(!heroG.hand.includes(shieldG)){heroG.deck.splice(heroG.deck.indexOf(shieldG),1);heroG.hand.push(shieldG);}
 const instance=shieldG.instanceId;
 assert.equal(gh.queue(heroG.hand.indexOf(shieldG),'reaction'),true);
 for(const enemy of gb.enemies){enemy.hp=0;enemy.alive=false;}
 gh.finish();
 assert.equal([...heroG.deck,...heroG.hand,...heroG.discard,...heroG.exhaustPile].filter(card=>card.instanceId===instance).length,1,'winning returns the exact paid card');
 // The 16-turn boss deadline is lethal independently of remaining HP.
 const F=await create('assassin',null), f=F.c,fh=F.h;
 const fb=fh.state(),boss=fb.enemies[0];boss.type='boss';boss.hp=1000;boss.maxHp=1000;fb.bossTurns=15;
 f.run.playerHp=12000;fh.enemyTurn(boss);
 assert.equal(f.run.playerHp,0);assert.equal(f.run.lastDefeatAnalysis.cause,'boss-deadline');
 assert.ok(f.run.lastDefeatAnalysis.hints.some(x=>/таймер|срок/i.test(x)));
 // Real secret and mutation pipeline, not just computed preview.
 const J=await create('assassin',null), j=J.c,jh=J.h;let jb=jh.state(),je=jb.enemies[0];je.hp=1000;je.maxHp=1000;j.currentEnergy=3;
 j.gear[0]={id:'secret-weapon',type:'equipment',slot:'weapon',rarity:'common',stats:{attack:0}};
 j.relics.push('ancient_assassin_eye');
 const poison=[...j.deck,...j.hand].find(card=>card.id==='assassin_poison_blade'), shadow=[...j.deck,...j.hand].find(card=>card.id==='assassin_shadow');
 assert.ok(poison&&shadow);
 if(!j.hand.includes(poison)){j.deck.splice(j.deck.indexOf(poison),1);j.hand.push(poison);}
 const runDeck=require('../run-deck-systems.js');
 assert(runDeck.applyMutation(poison,'guard',runDeck.mutations(poison,{effects:poison.upgradedEffects,description:poison.upgradedDescription}),'fixture-rest'));
 const oldBlock=Number(jb.cardBlock)||0;J.qa.playCard(j.hand.indexOf(poison));
 assert.equal(jb.secretBuildUsed,true);assert.ok(Number(jb.cardBlock)>oldBlock,'real guard mutation and secret both grant block');assert.ok(je.weak>=2);
 jh.save();assert.equal(jh.restore(j),true);jb=jh.state();assert.equal(jb.secretBuildUsed,true);
 const upgraded=[...j.deck,...j.hand,...j.discard,...j.exhaustPile].find(card=>card.instanceId===poison.instanceId);
 assert.equal(upgraded.mutation.choice,'guard');assert.equal(upgraded.upgradedEffects.block,5);
 console.log('PASS: positions (price, same round, restored cover forecast), reaction (saved card, real block, no double activation, unused discard), charged magic (saved actual card, real delayed damage, prepaid energy, interrupted by HP loss, no double activation).');
})().catch(error=>{console.error(error);process.exitCode=1});
