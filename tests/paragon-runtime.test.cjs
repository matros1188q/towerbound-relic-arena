'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createEngine}=require('../rpg-rework-v2.js');

const configNames=[
 'combat','xp_curve','map','elite_mechanics','death','healing','auto_battle','drop_tables',
 'equipment','economy','heroic','pvp','classes','skill_effects','mobs','bosses',
 'character_curves','item_level','bp','difficulty','materials','account','stash',
 'tutorial','achievements','lore','settings','seasons','paragon','pvp_store'
];
const balance=Object.fromEntries(configNames.map(name=>[
 name,JSON.parse(fs.readFileSync(path.join(__dirname,'../configs/balance/'+name+'.json'),'utf8'))
]));
let clock=0;
const engine=createEngine(balance,{random:()=>0.2,now:()=>Date.UTC(2026,11,2,9)+clock++});
const hero=engine.createCharacter('Paragon QA','assassin');
const live=engine.state.characters.find(character=>character.id===hero.id);
const paragon=balance.paragon,threshold=Array.from({length:paragon.unlock_level-1},(_,index)=>engine.requiredXp(index+1)).reduce((sum,value)=>sum+value,0);
const pointsXp=paragon.xp_per_point;

assert.equal(live.level,1,'new hero starts at level one');
engine.awardXp(live,threshold);
assert.equal(live.level,100,'cumulative hero XP reaches level 100');
assert.equal(live.paragon.level,1,'one Paragon point unlocks immediately at level 100');
assert.equal(live.paragon.xp,0,'unlocking the first point does not require extra XP');
engine.awardXp(live,4*pointsXp+12345);
assert.equal(live.paragon.level,5,'four additional Paragon points are awarded at the configured XP cadence');
assert.equal(live.paragon.xp,12345,'Paragon keeps the exact partial XP remainder');

engine.awardXp(live,pointsXp-12345);
assert.equal(live.paragon.level,6,'the next point is awarded exactly once');
assert.equal(live.paragon.xp,0,'Paragon remainder resets at the point threshold');

const before=engine.getCombatStats(hero.id);
const beforePower=engine.combatPower(live);
for(const stat of paragon.stats)engine.assignParagon(hero.id,stat);
const after=engine.getCombatStats(hero.id);
assert.ok(after.attack>before.attack,'Paragon attack increases combat attack');
assert.ok(after.maxHp>before.maxHp,'Paragon health increases maximum HP');
assert.ok(after.defense>before.defense,'Paragon defense increases defense');
assert.ok(after.critChance>before.critChance,'Paragon critical increases critical chance');
assert.ok(after.damageReduction>before.damageReduction,'Paragon resistance reduces incoming damage');
assert.ok(engine.combatPower(live)>beforePower,'Paragon allocations contribute to displayed combat power');

live.silver=paragon.reset_cost_silver+250;
engine.resetParagon(hero.id);
const reset=engine.getCombatStats(hero.id);
assert.deepEqual(live.paragon.stats,{},'respec clears all Paragon allocations');
assert.equal(live.silver,250,'respec deducts the configured silver cost');
assert.equal(reset.attack,before.attack,'respec removes Paragon attack bonus');
assert.equal(reset.maxHp,before.maxHp,'respec removes Paragon health bonus');
assert.equal(reset.defense,before.defense,'respec removes Paragon defense bonus');
assert.equal(reset.critChance,before.critChance,'respec removes Paragon critical bonus');
assert.equal(reset.damageReduction,before.damageReduction,'respec removes Paragon resistance bonus');

engine.awardXp(live,24*pointsXp);
assert.equal(live.paragon.level,30,'additional XP creates the correct total available points');
for(let point=0;point<30;point++)engine.assignParagon(hero.id,'attack');
assert.equal(live.paragon.stats.attack,30,'a Paragon branch can receive up to thirty points');
engine.awardXp(live,pointsXp);
assert.equal(live.paragon.level,31,'the account receives a point after the branch reaches its cap');
assert.throws(()=>engine.assignParagon(hero.id,'attack'),/Достигнут предел вложения/,'the branch rejects a thirty-first point');

const junior=engine.createCharacter('Junior QA','bishop');
assert.throws(()=>engine.assignParagon(junior.id,'attack'),/Парагон открывается/,'Paragon points cannot be allocated before level 100');

console.log('Paragon runtime checks passed: lifetime XP, exact point accounting, five combat bonuses, respec, per-stat cap and level gate.');
