'use strict';
// Prospective RED for the actual live autobattle controller (not its legacy simulator).
// Contract for #14 implementation: startAutoReplay(options) and dispatchAutoReplayAction(action)
// are production functions; controller picks the action then calls dispatch. Explicit action injection
// occurs ONLY in the VM hook below, never in the app or the account's game state.
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TOWERBOUND_REPO||process.cwd(),read=n=>fs.readFileSync(path.join(root,n),'utf8'),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const clone=x=>JSON.parse(JSON.stringify(x)),noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId='assassin',branch='poison',mode='manual'){
 const E=createEngine(clone(config),{random:()=>.25,now:()=>Date.UTC(2026,11,23)}),r=element(),local=new Map(),timers=new Map();let ticket=0;const fixedMath=Object.create(Math);fixedMath.random=()=>.25;
 const document={...element(),body:element(),documentElement:element(),getElementById:k=>k==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console,document,navigator:{},Math:fixedMath,location:{search:''},localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v)},setTimeout:fn=>{timers.set(++ticket,fn);return ticket},clearTimeout:id=>timers.delete(id),setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(E),TowerboundRework:E,TowerboundReworkCore:{createEngine},TowerboundSaveManager:{save:s=>local.set('tb-rpg-v2',JSON.stringify(s)),load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const name of ['tower-expedition-map','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(name+'.js'),ctx);
 const source=read('rpg-rework-ui.js'),marker=' boot();';assert.ok(source.includes(marker));
 vm.runInContext(source.replace(marker,`window.parityHooks={battle:()=>battle,screen:()=>screen,save,flush:flushPendingCardAction,play:playCard,target:setBattleTarget,end:endPlayerTurn,plan:planEnemyIntents,stage:n=>{selectedStage=n;screen="map"},autoStart:typeof startAutoReplay==="function"?startAutoReplay:null,autoDispatch:typeof dispatchAutoReplayAction==="function"?dispatchAutoReplayAction:null,autoTimer:()=>typeof autoReplayTimer!=="undefined"?autoReplayTimer:null,autoSession:()=>typeof autoReplaySession!=="undefined"?autoReplaySession:null,stopAuto:()=>stopAutoReplay(),restore:c=>{battle=null;const ok=restoreSavedBattle(c);if(ok)screen="battle";return ok},death:endFromDamage};boot();`),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA,h=ctx.parityHooks;qa.createCharacter('Parity QA',classId);qa.prepareSpecialization(branch,20);
 const c=E.state.characters[0],floor=13;c.progress.highestEver=40;c.progress.currentStage=floor;c.run.active=true;c.run.playerHp=E.maxHp(c);c.run.mapEvents={[floor]:null};c.run.completedMapEvents=[floor];h.stage(floor);
 if(mode==='manual')qa.startStage(floor);else{
  assert.equal(typeof h.autoStart,'function','actual auto replay entry point must exist');assert.equal(typeof h.autoDispatch,'function','actual controller dispatch reused for scripted parity');
  h.autoStart({maxStages:1});
 }
 const b=h.battle();assert.ok(b?.actor?.type==='player','real arena started');assert.equal(b.stage,floor);assert.ok(b.enemies.length);
 // Same detached deterministic fixture in both live arenas, not two arithmetic simulations.
 // Raise enemy HP to avoid finishing while comparing individual card/queue effects.
 b.enemies.forEach(e=>{e.hp=e.maxHp=1000000;e.shield=17;e.weak=1;e.vulnerable=1;e.poison=3;e.bleed=2;e.burn=4;e.stunned=false;});h.plan();
 const db=qa.cardDatabase(),instances=['strike','defend','x_barrage','status_slime'].map((id,i)=>({...clone(db[id]),instanceId:'parity-'+i,isUpgraded:i===0}));assert.ok(instances.every(card=>card.id));
 // Actual upgraded damage/status/dynamic cost cases exercised by resolver. Other draws use
 // real seeded specialization deck; fixture hand is identical regardless of controller mode.
 c.deck.push(...c.hand);c.hand=instances;c.currentEnergy=3;b.energyCapacity=3;b.nextCardCostReduction=1;b.nextCardCostReductionCards=1;
 return{qa,h,c,E,mode,ctx,timers};
}
function snapshot(f){const b=f.h.battle(),c=f.c,card=k=>(c[k]||[]).map(x=>[x.id,String(x.instanceId||'').startsWith('parity-')?x.instanceId:null,!!x.isUpgraded,!!x.battleUpgraded,x.battleBonus||null,x.magicNumber??null]);assert.ok(b,'nonlethal parity fixture must remain active');return clone({hp:c.run.playerHp,energy:c.currentEnergy,energyMax:b.energyCapacity,resource:c.resource,classResources:[c.combo,c.charges,c.rage,c.faith,c.magicCharge,c.totem,c.element],hand:card('hand'),deck:card('deck'),discard:card('discard'),exhaust:card('exhaustPile'),target:b.targetIndex,round:b.round,actor:b.actor?.type,turn:b.playerTurnCount,cards:b.cardsPlayedThisTurn,block:b.cardBlock,poison:b.poisonStacks||0,bleed:b.playerBleed||0,weak:b.playerWeakTurns||0,discount:b.nextCardCostReduction||0,discountCards:b.nextCardCostReductionCards||0,comboUsed:b.comboUsed||{},resonance:b.specializationResonance||0,cooldowns:b.skillCooldowns||{},enemies:b.enemies.map(e=>({index:e.index,hp:e.hp,shield:e.shield,alive:e.alive,poison:e.poison,bleed:e.bleed,burn:e.burn,weak:e.weak,vulnerable:e.vulnerable,stunned:e.stunned||false,turns:e.turnsTaken,role:e.role,tactic:e.tactic,intent:e.intent?.type}))})}
function apply(f,action){if(f.mode==='auto')f.h.autoDispatch(action);else if(action.type==='target')f.h.target(action.index);else if(action.type==='card')f.h.play(action.index);else if(action.type==='endTurn')f.h.end();else throw Error('unsupported manual fixture action');f.h.flush();}
function compare(a,b,label){assert.deepEqual(snapshot(b),snapshot(a),label)}
function actions(f){const b=f.h.battle();return[{type:'target',index:b.enemies.length>1?1:0},{type:'card',index:0},{type:'card',index:0},{type:'card',index:0},{type:'endTurn'}]}
test('baseline real manual wrapper handles upgraded card, energy and end-turn',async()=>{const f=await create();const before=snapshot(f),steps=actions(f);apply(f,steps[0]);apply(f,steps[1]);const after=snapshot(f);assert.equal(after.cards,before.cards+1);assert.equal(after.discount,0);assert.ok(after.enemies[after.target].hp<before.enemies[after.target].hp);assert.ok(after.discard.some(card=>card[0]==='strike'));apply(f,{type:'endTurn'});assert.equal(snapshot(f).round,2)});
test('RED: same target/cards/end-turn dispatched through real auto controller equal manual effects across all 21 branches',async()=>{
 let scenarios=0;for(const [classId,definition] of Object.entries(config.classes.classes))for(const branch of definition.branches){
  const manual=await create(classId,branch.id,'manual'),auto=await create(classId,branch.id,'auto');
  compare(manual,auto,`${classId}/${branch.id} initial combat state (except replay economy marker)`);
  for(const action of actions(manual)){apply(manual,action);apply(auto,action);compare(manual,auto,`${classId}/${branch.id} ${JSON.stringify(action)}`)}scenarios++;
 }
 assert.equal(scenarios,21);
});
function fireAuto(f){const id=f.h.autoTimer(),fn=f.timers.get(id);assert.equal(typeof fn,'function','actual scheduled auto ticket');f.timers.delete(id);fn();f.h.flush()}
function economy(f){const c=f.c;return clone({xp:c.xp,silver:c.silver,kills:c.stats.kills,bag:c.bag,relics:c.relics,itemsFound:c.stats.items_found||0,found:c.run.foundItemIds,weekly:c.weekly?.progress||{},daily:c.daily?.progress||{},highest:c.progress.highestEver,stage:c.progress.currentStage,bonus:c.run.bonusReward??null,pendingCards:c.pendingCardReward??null,pendingRelics:c.run.pendingRelicChoices??null})}
test('actual scheduled policy, not scripted actions, clears one replay with only the old bounded rewards',async()=>{
 const f=await create('assassin','poison','auto'),before=economy(f),b=f.h.battle(),c=f.c,plan=clone(c.run.stage.autoReplay.originalMobs);
 c.hand=Array.from({length:10},(_,i)=>({...clone(f.qa.cardDatabase().strike),instanceId:'auto-win-'+i,cost:0,effects:{damage:10000},isUpgraded:false}));
 for(const e of b.enemies){e.hp=1;e.shield=0;e.tactic=null;e.mechanic=null;}
 for(let n=0;n<40&&f.h.battle();n++)fireAuto(f);
 assert.equal(f.h.battle(),null);assert.equal(f.h.autoSession(),null);assert.equal(f.h.screen(),'map');const after=economy(f);
 assert.equal(after.stage,before.stage+1);assert.equal(after.kills-before.kills,plan.length);assert.ok(after.xp>before.xp);
 assert.deepEqual({...after,xp:before.xp,kills:before.kills,stage:before.stage},before,'no duplicate loot/silver/cards/relics/quests');
});
test('cancelled or stale auto ticket never plays a card; reload keeps replay marker without restarting controller',async()=>{
 const f=await create('assassin','poison','auto'),old=f.timers.get(f.h.autoTimer());assert.equal(typeof old,'function');f.h.stopAuto();const before=snapshot(f);old();assert.deepEqual(snapshot(f),before);assert.equal(f.h.autoSession(),null);
 f.h.save();const saved=clone(f.c.run.stage.uiBattleSnapshot);f.c.run.stage.uiBattleSnapshot=saved;assert.equal(f.h.restore(f.c),true);assert.deepEqual(snapshot(f),before);assert.equal(f.h.autoSession(),null);assert.ok(f.c.run.stage.autoReplay);
 assert.equal(f.h.autoStart({maxStages:1}),true);assert.ok(f.h.autoSession());const b=f.h.battle();b.playerTurnCount=120;b.round=121;fireAuto(f);assert.equal(f.h.autoSession(),null);assert.equal(f.h.battle(),b);assert.equal(f.c.run.stage.stage,13);assert.ok(f.c.run.playerHp>0,'alive timeout never becomes a death/restart');
});
test('lethal real enemy strike stops live auto and persists death instead of granting phantom victory',async()=>{
 const f=await create('assassin','poison','auto'),before=economy(f),b=f.h.battle();f.c.run.playerHp=1;b.cardBlock=0;b.nextDamageShield=0;for(const e of b.enemies){e.tactic=null;e.mechanic=null;e.role='normal';e.hp=e.maxHp=1000000;e.stunned=false;e.weak=0;e.poison=0;e.bleed=0;e.burn=0;e.intent=null;}f.h.plan();
 apply(f,{type:'endTurn'});assert.equal(f.c.run.playerHp,0);assert.equal(f.h.battle(),null);assert.equal(f.h.autoSession(),null);assert.equal(f.h.screen(),'death');assert.ok(f.c.run.autoReplayDeathPending);assert.equal(f.c.run.stage.uiBattleSnapshot,undefined);assert.deepEqual(economy(f),before);assert.equal(f.h.autoStart({maxStages:1}),false);assert.equal(f.h.screen(),'death');assert.deepEqual(economy(f),before);
});
