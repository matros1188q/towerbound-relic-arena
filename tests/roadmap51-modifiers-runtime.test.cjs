'use strict';
// Real engine, disposable hero. No production saves or accounts.
// Test baseline via TB_OLD_ROOT optional, all 80 normal combinations.
const assert=require('node:assert/strict'),path=require('node:path');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const clone=x=>JSON.parse(JSON.stringify(x)),seasonPool=config.seasons.modifiers,dailyPool=config.heroic.map_modifiers,runPool=config.run_modifiers.modifiers;
let time=Date.UTC(2026,11,23),draws=0;
const boot=(state,create=createEngine)=>create(clone(config),{state,now:()=>time,random:()=>((++draws*31)%997)/997});
function hero(e){const made=e.createCharacter('Артур','assassin'),c=e.state.characters.find(x=>x.id===made.id);c.run.active=true;c.run.playerHp=e.maxHp(c);return c;}
function locked(c,season,daily,chosen){c.run.active=true;c.run.season={id:0,modifier:clone(season)};c.run.dailyModifier=clone(daily);c.run.runModifierId=chosen?.id??null;}
const plan=(e,c,id)=>e.getRunModifierPlan(c.id,id);
const results=[];function check(name,fn){try{fn();console.log('PASS',name)}catch(e){results.push(name);console.error('FAIL',name,e.message)}}
check('same modifier id applies only once: season takes precedence, daily explicitly ignored',()=>{
 const e=boot(),c=hero(e);locked(c,seasonPool[0],dailyPool[0],runPool[1]);const p=plan(e,c);
 assert.equal(p.maxActive,3);assert.equal(p.maxSelected,1);assert.equal(p.locked,true);assert.equal(p.entries.find(x=>x.source==='daily').status,'duplicate');assert.deepEqual(p.activeIds,['swift_enemies','iron_skin']);assert.equal(p.multipliers.silver,1.1);assert.equal(p.multipliers.xp,1.5);
});
check('distinct compatible combination and exact multiplier projection; capped source count',()=>{
 const e=boot(),c=hero(e);locked(c,seasonPool[1],dailyPool[3],runPool[1]);const p=plan(e,c);
 assert.equal(p.activeIds.length,3);assert.equal(p.multipliers.xp,1.15*1.1*1.5);assert.equal(p.multipliers.cursed,2);assert.equal(p.multipliers.eliteChance,2);
});
check('prospective candidate preview uses current day, current season only, does not mutate or draw RNG',()=>{
 const e=boot(),c=hero(e);c.run.active=false;c.run.stage=null;locked(c,seasonPool[0],dailyPool[0],runPool[0]);c.run.active=false;
 e.state.season={id:Math.floor(time/(config.seasons.season_length_days*86400000)),modifier:clone(seasonPool[3])};
 c.run.offeredModifierIds=runPool.slice(0,3).map(x=>x.id);const before=JSON.stringify(e.state),rng=draws,p=plan(e,c,runPool[2].id);
 assert.equal(p.locked,false);assert.equal(p.entries.find(x=>x.source==='season').modifier.id,seasonPool[3].id);assert.equal(p.entries.find(x=>x.source==='run').modifier.id,runPool[2].id);assert.equal(p.entries.find(x=>x.source==='daily').modifier.id,dailyPool[Math.floor(time/86400000)%dailyPool.length].id);
 assert.equal(JSON.stringify(e.state),before);assert.equal(draws,rng);assert.throws(()=>plan(e,c,runPool[4].id),/предлож/);
 e.setRunModifier(c.id,runPool[2].id);assert.equal(c.run.runModifierId,runPool[2].id);assert.equal(plan(e,c).activeIds.includes(runPool[0].id),false);
});
check('stale season is not advertised, new start uses actual generated locked season; refresh cannot alter active combination',()=>{
 const e=boot(),c=hero(e);c.run.active=false;c.run.stage=null;e.state.season={id:-1,modifier:clone(seasonPool[0])};c.run.offeredModifierIds=runPool.slice(0,3).map(x=>x.id);
 assert.equal(plan(e,c).entries.find(x=>x.source==='season').status,'pending');
 e.setRunModifier(c.id,runPool[0].id);e.beginStage(c.id,1);const p=plan(e,c);
 assert.equal(p.locked,true);assert.equal(p.entries.find(x=>x.source==='season').modifier.id,c.run.season.modifier.id);
 const id=c.id,timeBefore=time;time+=31*86400000;const reloaded=boot(clone(e.state));const restored=reloaded.state.characters.find(x=>x.id===id);assert.deepEqual(plan(reloaded,restored),p);assert.throws(()=>reloaded.setRunModifier(id,runPool[2].id),/Перед началом/);time=timeBefore;
});
check('no campaign stack in temporary encounters and Endless uses explicit own potion restriction',()=>{
 const e=boot(),c=hero(e);locked(c,seasonPool[2],dailyPool[3],runPool[0]);c.progress.currentStage=5;c.progress.highestEver=4;
 e.beginStage(c.id,5);const mob={type:'boss',role:'boss'};const normal=e.getEnemyStats(c.id,5,mob),isolated=e.getEnemyStats(c.id,5,mob,{ignoreRunModifiers:true});assert(normal.damage>isolated.damage);assert(normal.hp>isolated.hp);
 c.run.stage.mobs=[mob];c.run.stage.targetIndex=0;
 for(const type of ['training','guildRaid','dailyBoss','tower']){c.run.stage.temporaryEncounterType=type;assert.deepEqual(e.getEnemyStats(c.id,5,mob),isolated);assert.deepEqual(plan(e,c).activeIds,[]);}
 c.run.stage.temporaryBossNoPotion=true;let stock=c.bag.find(x=>x.type==='healing_potion');assert(stock);const qty=stock.quantity;assert.throws(()=>e.useHealingPotion(c.id,stock.id),/модификатор/);assert.equal(stock.quantity,qty);
 c.run.stage.temporaryBossNoPotion=false;c.run.playerHp=1;e.useHealingPotion(c.id,stock.id);assert.equal(stock.quantity,qty-1);
});
check('all 80 ordinary combinations preserve exact existing stats, reward multipliers, loot outcomes and RNG consumption',()=>{
 const oldRoot=process.env.TB_OLD_ROOT;if(!oldRoot)return;
 const old=require(path.join(oldRoot,'rpg-rework-v2.js')).createEngine;
 for(const s of seasonPool)for(const d of dailyPool)for(const m of runPool){
  const source=boot(),c=hero(source);locked(c,s,d,m);c.progress.currentStage=155;c.progress.highestEver=154;source.beginStage(c.id,155);
  const state=clone(source.state),a=boot(clone(state),old),b=boot(clone(state)),ca=a.state.characters[0],cb=b.state.characters[0];
  const enemy={type:'elite',role:'normal'},flags={};
  assert.deepEqual(b.getEnemyStats(cb.id,155,enemy),a.getEnemyStats(ca.id,155,enemy));
  assert.equal(b.xpMultiplier(cb,155,flags),a.xpMultiplier(ca,155,flags));
  draws=0;const ar=a.finishEnemy(ca.id,{targetIndex:0}),used=draws;draws=0;const br=b.finishEnemy(cb.id,{targetIndex:0});assert.equal(draws,used);assert.deepEqual(br,ar);assert.deepEqual(clone(b.state),clone(a.state));
 }
});
if(results.length)process.exitCode=1;
