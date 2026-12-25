'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs,{setupBuild}=require('./balance-sim.cjs');
const noop=()=>{};
function element(){return{style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},addEventListener:noop,removeEventListener:noop,setAttribute:noop,appendChild:noop,querySelector:()=>null,querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false}}}
async function create(classId,branch,stage,refine=0){
 const errors=[],r=element(),body=element(),engine=createEngine(structuredClone(balance),{random:()=>.42});
 const document={...element(),body,documentElement:element(),getElementById:key=>key==='tbRpg'?r:null,createElement:()=>element()};
 const ctx={console:{...console,error:(...args)=>{errors.push(args.map(x=>String(x)).join(' '));console.error(...args)}},document,navigator:{},location:{search:''},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,addEventListener:noop,scrollTo:noop,matchMedia:()=>({matches:false,addEventListener:noop}),fetch:async()=>({json:async()=>({})}),URLSearchParams,__TB_BALANCE_TEST_MODE:true,__TB_BALANCE_SYNC_TURNS:true,TowerboundReworkReady:Promise.resolve(engine),TowerboundRework:engine,TowerboundSaveManager:{save:noop,load:()=>null}};
 ctx.Math=Object.create(Math);ctx.Math.random=()=>.99;ctx.window=ctx;vm.createContext(ctx);
 for(const file of ['combat-tactics','combat-combos','cards-expansion','cards-battle-mods','combat-objectives','combat-depth','card-unlocks','deck-synergy'])vm.runInContext(read(file+'.js'),ctx);
 vm.runInContext(read('rpg-rework-ui.js').replace(' boot();',' window.pacingHooks={state:()=>battle,preview:previewCardOutcome,label:handPrimaryText,base:getCardDamageWithTalents,armor:previewArmor,ensure:ensureCardDeck,plan:planEnemyIntents,guard:bossGuardAmount,spend:classResourceSpend};boot();'),ctx);
 await new Promise(setImmediate);const qa=ctx.TowerboundBalanceQA;qa.createCharacter('Артур',classId);
 const reference=setupBuild(classId,branch,stage,123).character;qa.prepareSpecialization(branch,Math.max(5,reference.level));
 const c=engine.state.characters[0];c.gear=structuredClone(reference.gear);for(const g of c.gear)if(g)g.refine=refine;c.talents=structuredClone(reference.talents);c.run.active=true;c.progress.currentStage=stage;c.progress.highestEver=stage-1;c.run.playerHp=engine.maxHp(c);
 qa.startStage(stage);const h=ctx.pacingHooks,b=h.state();return{qa,c,engine,b,h,errors};
}
function loadCard(t,id){const c=t.c,b=t.b,card=t.qa.cardDatabase()[id];assert(card,id);c.hand=[{...structuredClone(card),instanceId:'pacing-probe'}];c.currentEnergy=3;c.combo=0;c.rage=0;c.charges=0;c.faith=0;c.magicCharge=0;b.strength=0;b.nextAttackDamageBonus=0;b.nextHitDamageMultiplier=1;b.nextSkillDamageMultiplier=1;b.firstAttackDouble=false;b.nextHitGuaranteedCrit=false;b.cardsPlayedThisTurn=0;b.turnCards=[];b.playerWeakTurns=0;b.specializationResonance=0;t.h.ensure(c);return c.hand[0];}
async function testReceipts(){
 // Reproduce the reported late-floor one-shot with actual card calculation and a strong +10 reference build.
 const a=await create('assassin','poison',178,10),target=a.b.enemies.find(e=>e.alive&&e.hp>0);
 const strike=loadCard(a,'strike'),p=a.h.preview(strike,target),damage=p.byTarget[target.index].damage;
 console.log('late ordinary attack baseline',{hp:target.maxHp,dmg:damage,refine:10,heroHp:a.engine.maxHp(a.c)});
 assert(damage>0&&damage<target.maxHp*.80,'single basic strike should not erase a fresh late-floor enemy');
 const armorCard=loadCard(a,'defend'),before=a.b.cardBlock||0,blockPlan=a.h.preview(armorCard,target);
 console.log('late armor baseline',{block:blockPlan.block,heroHp:a.engine.maxHp(a.c)});
 assert(blockPlan.block>=a.engine.maxHp(a.c)*.012,'one defense card should scale to at least 1.2% late hero HP');
 a.qa.playCard(0);assert.equal(a.b.cardBlock-before,blockPlan.block,'actual block equals displayed block');
 for(const [cls,branch,id] of [['bishop','healing','healing_x_heal'],['shaman','nature','nature_x_heal']]){
  const t=await create(cls,branch,178,0),c=t.c,e=t.engine,enemy=t.b.enemies.find(x=>x.alive&&x.hp>0);
  c.run.playerHp=Math.floor(e.maxHp(c)*.45);const card=loadCard(t,id),plan=t.h.preview(card,enemy),hpBefore=c.run.playerHp;
  console.log('late healing baseline',{cls,heal:e.cardHealAmount(c,6),maxHp:e.maxHp(c),text:t.h.label(card,plan,enemy)});
  assert(e.cardHealAmount(c,6)>=e.maxHp(c)*.025,'healing cards must be material on late levels');
  const label=t.h.label(card,plan,enemy);assert(plan.heal>0&&label.includes('Лечение +'+plan.heal),'actual scaled healing shown on card');
  // Dual-mode cards resolve the default through the QA entry point.
  t.qa.playCard(0);assert.equal(c.run.playerHp-hpBefore,plan.heal,'real receipt and healing forecast match');
 }
 const e=a.engine,raw={type:'normal',role:'normal',raw:true};assert(e.getEnemyStats(a.c.id,178,raw).hp>0);
 const ordinary={type:'normal',role:'normal'},elite={type:'elite',role:'poison'},boss={type:'boss',role:'boss'};
 assert.equal(typeof e.cardEnemyStats,'function','new card battle pacing is implemented separately from legacy stats');
 for(const stage of [29,178,249]){const n=e.getEnemyStats(a.c.id,stage,ordinary),paced=e.cardEnemyStats(a.c.id,stage,ordinary);assert(paced.hp>n.hp&&paced.damage>n.damage,'ordinary campaign gains floor-based pressure');}
 assert(e.cardEnemyStats(a.c.id,178,elite).hp>e.getEnemyStats(a.c.id,178,elite).hp);
 assert(e.cardEnemyStats(a.c.id,180,boss).hp<e.getEnemyStats(a.c.id,180,boss).hp,'midgame boss remains beatable after damage normalization');
 assert.deepEqual(e.cardEnemyStats(a.c.id,178,raw),e.getEnemyStats(a.c.id,178,raw),'raw mode unchanged');
 assert.deepEqual(e.cardEnemyStats(a.c.id,178,ordinary,{legacy:true}),e.getEnemyStats(a.c.id,178,ordinary),'non-campaign modes unchanged');
 const guardFight=await create('bishop','buffs',180,10),bossEnemy=guardFight.b.enemies.find(x=>x.type==='boss');assert(bossEnemy);
 bossEnemy.shield=Math.round(bossEnemy.maxHp*.18);assert.equal(guardFight.h.guard(bossEnemy),0,'boss cannot stack repeated barriers past 18% maximum health');
 const guardedStrike=loadCard(guardFight,'strike'),guardPreview=guardFight.h.preview(guardedStrike,bossEnemy),guardRow=guardPreview.byTarget[bossEnemy.index],guardBefore=bossEnemy.shield;
 assert(guardRow.shieldDamage>0&&guardRow.damage===0,'attack on intact shield forecasts real progress rather than zero');
 assert.match(guardFight.h.label(guardedStrike,guardPreview,bossEnemy),/Щит −/);
 guardFight.qa.playCard(0);assert.equal(guardBefore-bossEnemy.shield,guardRow.shieldDamage,'shield forecast matches accepted attack');
 bossEnemy.shield=0;assert(guardFight.h.guard(bossEnemy)>0,'boss still uses a meaningful guard');
 const destroy=await create('destroyer','fists',178,0);destroy.c.rage=3;destroy.b.classResourceSpentRound=null;const oldBlock=destroy.b.cardBlock||0;assert(destroy.h.spend(destroy.c,destroy.b));assert(destroy.b.cardBlock-oldBlock>destroy.engine.maxHp(destroy.c)*.012,'late rage shield keeps pace with armor cards');
 const dragon=await create('dragonkin','ice_dragon',178,0);dragon.c.element='fire';const ice=loadCard(dragon,'dragonkin_frost'),foe=dragon.b.enemies.find(e=>e.alive),plan=dragon.h.preview(ice,foe);assert(plan.block>dragon.engine.maxHp(dragon.c)*.012,'late dragon element shift keeps meaningful armor');const beforeBlock=dragon.b.cardBlock||0;dragon.qa.playCard(0);assert.equal(dragon.b.cardBlock-beforeBlock,plan.block,'dragon element shield preview matches receipt');
 const missing=await create('destroyer','fists',178,10),missingFoe=missing.b.enemies.find(x=>x.alive);missingFoe.hp=missingFoe.maxHp=100000;missingFoe.shield=0;missing.c.run.playerHp=Math.floor(missing.engine.maxHp(missing.c)*.5);
 const missingCard=loadCard(missing,'fists_x_scaler'),missingPreview=missing.h.preview(missingCard,missingFoe).byTarget[missingFoe.index];assert(missingPreview.damage<missing.engine.maxHp(missing.c)*.65,'missing-health percentage is not multiplied by equipment again');
 const faithFight=await create('bishop','buffs',30,0),faithEnemy=faithFight.b.enemies.find(x=>x.type==='boss');assert(faithEnemy);
 assert.equal(typeof faithFight.engine.bishopFaithDamagePerPoint,'function');
 assert(faithFight.engine.bishopFaithDamagePerPoint(faithFight.c,30)>=5,'support bishop has a real payoff for charging faith in early solo fights');
 assert.equal(faithFight.engine.bishopFaithDamagePerPoint(faithFight.c,178),3,'late faith remains bounded');
 console.log('Campaign damage, block, healing forecast and receipts PASS');
}
if(require.main===module)testReceipts().catch(err=>{console.error(err);process.exitCode=1});
module.exports={create,loadCard,testReceipts};
