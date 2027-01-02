'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,remove:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch){
 const r={...element(),contains:()=>false},body=element(),engine=createEngine(structuredClone(balance),{random:()=>.25});
 const nodes=[];body.appendChild=n=>{nodes.push(n);n.isConnected=true};const document={...element(),body,querySelector:selector=>nodes.find(n=>n.isConnected&&selector==='.'+n.className)||null,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>({...element(),isConnected:false,remove(){this.isConnected=false}})};
 let force=false;const math=Object.create(Math);math.random=()=>force?.999999:.25;const ctx={Math:math,console,document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams, __TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-card-history','elite-tactics','enemy-cards','combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy','run-deck-systems','deep-build-combos','combat-forecast-display'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.__forecastHits=[];const __oldDamage=applyTargetDamage;applyTargetDamage=function(target,raw,type,options){const direct=!!battle?.actionIsSkill,crit=!!battle?.animCrit;const result=__oldDamage(target,raw,type,options);window.__forecastHits.push({index:target.index,direct,crit,...result});return result;};window.depthHooks={state:()=>battle,plan:planEnemyIntents,save,restore:character=>{const restored=restoreSavedBattle(character);if(restored)screen="battle";return restored},phase:updateBossPhase,enemyTurn,damage:damagePlayerHp,forecast:tacticalForecast,hits:enemyIntentHits,markup:battleCardHistoryMarkup,historyArt,cardArtPath,death:endFromDamage,kill:finishCurrentEnemy,eligible:eligibleRewardCard,planCard:(index,target)=>previewCardOutcome(live().hand[index],battle.enemies[target]),spawnCard:createCardInstance,render,select:selectBattleTarget,hitAudit:()=>window.__forecastHits,forecast:tacticalForecast,hits:enemyIntentHits,deckLimit:deckCardLimit,cardOpen:cardIsOpen,claim:handleOverlayClick};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;
 qa.createCharacter('Артур',classId);
 if(branch)qa.prepareSpecialization(branch,10);
 const c=engine.state.characters[0];c.run.active=true;
 return {qa,c,engine,h:ctx.depthHooks,document,ctx,force:()=>{force=true}};
}



const cases=[
 ['strike','duelist',null,'strike',1,{}],
 ['shield','assassin','bleed','strike',9,{shield:25}],
 ['shield-only','assassin','bleed','strike',9,{shield:100000}],
 ['bleed-weak-vulnerable','assassin','bleed','bleed_x_scaler',9,{bleed:7,vulnerable:2,weak:2,combo:3,playerWeakTurns:1}],
 ['poison','assassin','poison','poison_x_scaler',9,{poison:8,vulnerable:1}],
 ['area','assassin','bleed','bleed_x_bigaoe',9,{multi:true}],
 ['xcost','assassin','bleed','bleed_x_xcost',9,{energy:3}],
 ['faith','bishop','exorcism','exorcism_x_xcost',9,{faith:3,energy:3}],
 ['magic','elemental','water','water_x_atk1',9,{magicCharge:5}],
 ['boss','assassin','bleed','bleed_x_atk1',20,{}],
 ['guaranteed','assassin','bleed','bleed_x_atk1',9,{guaranteed:true}],
 ['block','bishop','buffs','bishop_buffs_edge',9,{}],
 ['basic-block','duelist',null,'defend',1,{}]
];
const inventory=c=>({hp:c.run.playerHp,energy:c.currentEnergy,deck:c.deck.map(x=>x.instanceId),hand:c.hand.map(x=>x.instanceId),discard:c.discard.map(x=>x.instanceId),exhaust:c.exhaustPile.map(x=>x.instanceId),combo:c.combo,faith:c.faith,magicCharge:c.magicCharge,charges:c.charges,silver:c.silver,gear:c.gear,bag:c.bag});
function snapshot(t){const b=t.h.state();return JSON.stringify({hero:inventory(t.c),foes:b.enemies.map(x=>[x.index,x.hp,x.shield,x.bleed,x.poison,x.weak,x.vulnerable]),block:b.cardBlock,round:b.round,played:b.cardsPlayedThisTurn});}
(async()=>{const results=[];
for(const [name,cls,branch,id,floor,opts] of cases){
 const t=await create(cls,branch);if(!t.qa.cardDatabase()[id]){console.log('SKIP_UNKNOWN_CARD',name,id);continue;}
 t.c.progress.highestEver=floor-1;t.c.progress.currentStage=floor;t.c.run.active=true;t.c.run.id='forecast-qa';t.c.run.stage=null;t.c.run.playerHp=t.engine.maxHp(t.c);t.qa.startStage(floor);const b=t.h.state();assert(b, name);
 if(floor%10!==0){for(const e of b.enemies){e.hp=e.maxHp=100000;e.shield=0;}}
 const target=b.enemies.find(e=>e.alive&&e.hp>0&&(!opts.multi||e.index>0))||b.enemies[0];Object.assign(target,Object.fromEntries(['shield','bleed','poison','weak','vulnerable'].filter(k=>opts[k]!==undefined).map(k=>[k,opts[k]])));for(const k of ['combo','faith','magicCharge'])if(opts[k]!==undefined)t.c[k]=opts[k];if(opts.playerWeakTurns)b.playerWeakTurns=opts.playerWeakTurns;if(opts.guaranteed)b.nextHitGuaranteedCrit=true;t.c.currentEnergy=opts.energy||3;
 t.h.select(target.index,false);t.c.hand=[t.h.spawnCard(id)];const before=snapshot(t),plan=t.h.planCard(0,target.index),after=snapshot(t);assert.equal(before,after,name+' preview mutates mechanics');assert.ok(plan&&!plan.lock&&!plan.deadFromCost,name+' preview locked '+plan?.lock);
 t.force();const result=t.qa.playCard(0),accepted=b.cardsPlayedThisTurn;assert.equal(accepted,1,name+' actual card not accepted');const direct=t.h.hitAudit().filter(x=>x.direct);const mismatch=[];
 for(const [idx,p] of Object.entries(plan.byTarget)){const hits=direct.filter(x=>x.index===Number(idx)),actual=hits.reduce((a,x)=>a+Number(x.dealt||0),0),shield=hits.reduce((a,x)=>a+Number(x.absorbed||0),0);if(actual!==p.damage||shield!==p.shieldDamage)mismatch.push({idx,normal:p.damage,critical:p.critical,actual,shieldExpected:p.shieldDamage,shield,conditional:p.conditional});}
 const resultRow={name,card:id,floor,target:target.index,count:b.enemies.length,conditional:plan.conditional,mayCrit:plan.mayCrit,block:plan.block,actualBlock:b.cardBlock,energy:t.c.currentEnergy,mismatch,receipt:b.cardHistory?.at(-1)};results.push(resultRow);console.log('FORECAST_RESOLVER '+JSON.stringify(resultRow));
}
console.log('CASE_COUNT '+results.length+' mismatches '+results.reduce((a,x)=>a+x.mismatch.length,0));
})().catch(e=>{console.error(e);process.exitCode=1;});
