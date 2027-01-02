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
let tick=0;
const baseTime=Date.UTC(2026,10,3,9);
const now=()=>baseTime+(tick++);
const makeEngine=(random=()=>0.2)=>createEngine(balance,{now,random});
const makeCharacter=(engine,name='QA Hero',classId='assassin')=>engine.createCharacter(name,classId);
const equipNine=(character,rarity='Эпическая')=>{
 character.gear=['weapon','chest','head','boots','hands','amulet','offhand','ring','belt'].map((slot,index)=>({
  id:'qa-'+slot+'-'+index,type:'equipment',classId:character.classId,slot,itemLevel:120,rarity,stats:{attack:0,defense:0,health:0},
  refine:0,sockets:[],socketsAvailable:0
 }));
};

assert.equal(configNames.length,30,'all runtime balance configs are covered');
for(const name of configNames)assert.ok(balance[name]&&typeof balance[name]==='object',name+' config parsed');

{
 const e=makeEngine(),c=makeCharacter(e),live=e.state.characters[0];
 assert.equal(c.level,1);
 assert.equal(c.silver,100,'a new level-one character starts with 100 silver');
 assert.equal(c.bag.find(item=>item.type==='healing_potion').quantity,3,'three healing potions are granted to every new character');
 const starterSkill=balance.classes.classes.assassin.base_skills.find(skill=>skill.type==='active'&&skill.unlock_level===1);
 assert.equal(c.activeSkillId,starterSkill.id,'level one starts with an active class skill');
 assert.ok(c.skillLoadout.includes(starterSkill.id),'the level-one skill is assigned to the combat bar');
 assert.ok(e.state.account.premiumUntil>now(),'one-time 24h account premium was granted');
 assert.equal(e.accountLevel(),1);
 e.awardXp(live,2_000_000);
 assert.equal(e.accountLevel(),2);
 for(let i=0;i<6;i++)makeCharacter(e,'Extra '+i,'bishop');
  assert.equal(e.state.characters.length,7,'an account can create seven independent characters');
  assert.equal(balance.account.max_characters,7,'all seven playable classes fit on one account');
  assert.throws(()=>makeCharacter(e,'Eighth Hero','bishop'),/максимум: 7/,'the eighth character is rejected after all seven classes fit on one account');
 assert.equal(balance.account.level_cap,50);
 assert.equal(balance.account.xp_per_level,2_000_000);
 assert.equal(balance.account.xp_silver_bonus_per_level,0.01);
}
{
 const e=makeEngine(),c=makeCharacter(e),live=e.state.characters[0];
 live.progress.highestEver=20;live.progress.currentStage=21;
 assert.equal(e.speed2Allowed(c.id,20),true);
 assert.equal(e.speed2Allowed(c.id,21),false);
 if(balance.combat.turn_based?.enabled){
  assert.equal(e.combatIntervalMs(c.id),1000,'turn-based action cadence is one second per turn');
  assert.equal(balance.combat.attack_interval_units,'turns');
  assert.equal(balance.combat.turn_based.enabled,true);
 }else{
  assert.equal(e.combatIntervalMs(c.id),2500);
  e.setSpeed2(c.id,true,20);
  assert.equal(e.combatIntervalMs(c.id),1250);
  assert.equal(e.xpMultiplier(e.getChar(c.id),20,{speed2:true}),0.4);
  assert.throws(()=>e.xpMultiplier(e.getChar(c.id),21,{speed2:true}),/недоступно/);
  assert.equal(balance.combat.combat_speed_base,0.5);
  assert.equal(balance.combat.speed_2x_multiplier,2);
  assert.equal(balance.combat.speed_2x_experience_multiplier,0.8);
  assert.equal(balance.combat.attack_interval,2.5);
 }
}
{
 const e=makeEngine(),c=makeCharacter(e),live=e.state.characters[0];
 const turnHpScale=balance.combat.turn_based?.player_hp_multiplier??1;
 assert.ok(Math.abs(e.maxHp(live)-Math.round(balance.character_curves.level_to_stage_anchors[0].hp/balance.character_curves.base_divisor*turnHpScale))<=1);
 live.level=75;equipNine(live,'Эпическая');
 const stats=e.getCombatStats(live),itemLevelSetBonus=9*120*balance.item_level.stat_bonus_per_level,anchor75=balance.character_curves.level_to_stage_anchors.find(anchor=>anchor.level===75);
 const baseLevel75Hp=e.maxHp({...live,gear:Array(9).fill(null)}),expectedLevel75Hp=Math.round(baseLevel75Hp*(1+itemLevelSetBonus)*(1+balance.equipment.set_bonus_by_rarity.epic.health));
 const expectedLevel75Dps=Math.round(anchor75.dps/balance.character_curves.base_divisor*(1+itemLevelSetBonus));
 assert.ok(Math.abs(stats.maxHp-expectedLevel75Hp)<200,`nine-slot gear-inclusive HP curve respects the selected combat mode (actual ${stats.maxHp}, expected about ${expectedLevel75Hp})`);
 assert.ok(Math.abs(stats.dps-expectedLevel75Dps)<20,`nine-slot gear-inclusive DPS follows level scaling (actual ${stats.dps}, expected about ${expectedLevel75Dps})`);
 const level75Power=e.combatPower(live);
 live.level=100;equipNine(live,'Легендарная');
 assert.ok(e.combatPower(live)>level75Power,'legendary nine-piece gear raises combat power at level 100');
 assert.equal(balance.item_level.max,250);
 assert.equal(balance.item_level.stat_bonus_per_level,0.0003);
 assert.equal(balance.item_level.full_set_level_250_bonus,0.675);
 assert.equal(balance.character_curves.base_divisor,1.5);
}
{
 const e=makeEngine(),c=makeCharacter(e),live=e.state.characters[0];
 live.level=20;live.branch="bleed";live.talents={};
 const slots=["weapon","chest","head","boots","hands","amulet","offhand","ring","belt"];
 const makePiece=(index,rarity)=>({id:"set-piece-"+index,type:"equipment",classId:"assassin",slot:slots[index],branch:"bleed",setId:"assassin.set."+({Эпическая:"epic",Легендарная:"legendary"}[rarity]),rarity,itemLevel:0,stats:{attack:0,defense:0,health:0}});
 live.gear=slots.map((slot,index)=>makePiece(index,index===8?"Эпическая":"Легендарная"));
 let set=e.getSetBonuses(c.id),stats=e.getCombatStats(live);
 assert.equal(set.pieces,9,"a complete class set has nine different slots");
 assert.equal(set.complete,true,"the class set bonus opens only after all nine slots are equipped");
 assert.equal(set.rarity,"Эпическая","one epic item makes eight legendary items count as an epic set");
 assert.ok(Math.abs(set.damage-balance.equipment.set_bonus_by_rarity.epic.damage)<1e-9,"mixed set damage bonus uses the weakest equipped rarity");
 assert.ok(Math.abs(set.health-balance.equipment.set_bonus_by_rarity.epic.health)<1e-9,"mixed set HP bonus uses the weakest equipped rarity");
 assert.ok(Math.abs(stats.damageReduction-set.damageReduction)<1e-9,"the full-set bonus is exposed to live combat stats");
 live.gear[8]=null;
 set=e.getSetBonuses(c.id);
 assert.equal(set.pieces,8,"the incomplete set reports its eight occupied slots");
 assert.equal(set.complete,false,"eight pieces do not activate the full set bonus");
 assert.equal(set.damage,0,"incomplete set gives no full-set damage bonus");
}
{
 const e=makeEngine(),c=makeCharacter(e),live=e.state.characters[0];
 live.branch="bleed";
 const uniques=balance.classes.classes.assassin.unique_items;
 assert.equal(uniques.length,3,"each class retains its three boss-only unique items");
 assert.ok(uniques.every(item=>item.effects&&Object.keys(item.effects).length),"every class unique item has a configured combat effect");
 live.gear=[{id:"unique-weapon",type:"equipment",classId:"assassin",rarity:uniques.find(item=>item.slot==="weapon").quality,uniqueId:uniques.find(item=>item.slot==="weapon").id,uniqueEffects:uniques.find(item=>item.slot==="weapon").effects,slot:"weapon",stats:{}},
  {id:"unique-armor",type:"equipment",classId:"assassin",rarity:uniques.find(item=>item.slot==="chest").quality,uniqueId:uniques.find(item=>item.slot==="chest").id,uniqueEffects:uniques.find(item=>item.slot==="chest").effects,slot:"chest",stats:{}},
  {id:"unique-charm",type:"equipment",classId:"assassin",rarity:uniques.find(item=>item.slot==="accessory").quality,uniqueId:uniques.find(item=>item.slot==="accessory").id,uniqueEffects:uniques.find(item=>item.slot==="accessory").effects,slot:"accessory",stats:{}}];
 const stats=e.getCombatStats(live);
 assert.equal(stats.specializationDamage,.06,"unique weapon boosts specialization-tagged card damage");
 assert.equal(stats.specializationPower,.08,"unique charm boosts specialization card power");
 assert.equal(stats.damageReduction,.04,"unique armor reduces incoming damage");
 assert.deepEqual(stats.uniqueItemEffects,{specializationDamage:.06,specializationPower:.08,damageReduction:.04});
 for(const cls of Object.values(balance.classes.classes))assert.equal(cls.unique_items.length,3,"all seven classes retain three unique boss drops");
}
{
 const e=makeEngine(),c=makeCharacter(e),live=e.state.characters[0];
 live.level=20;live.branch="bleed";live.talents={};
 const before=e.getCombatStats(live),beforePower=e.combatPower(live);
 const branch=balance.classes.classes.assassin.branches.find(item=>item.id==="bleed");
 const attackTalent=branch.talents.find(item=>item.effect_template==="attack");
 const healthTalent=branch.talents.find(item=>item.effect_template==="health");
 const defenseTalent=branch.talents.find(item=>item.effect_template==="defense");
 live.talents[attackTalent.id]=3;live.talents[healthTalent.id]=3;live.talents[defenseTalent.id]=3;
 const after=e.getCombatStats(live),afterPower=e.combatPower(live);
 assert.ok(after.attack>before.attack,"attack increases after investing in an attack talent");
 assert.ok(after.maxHp>before.maxHp,"HP increases after investing in a health talent");
 assert.ok(after.defense>before.defense,"defense increases after investing in a defense talent");
 assert.ok(afterPower>beforePower,"BP includes earned talent stat bonuses");
 const noGearPower=afterPower;
 live.gear[0]={id:"qa-v270-weapon",slot:"weapon",rarity:"Эпическая",itemLevel:50,stats:{attack:25,defense:0,health:0}};
 assert.ok(e.getCombatStats(live).attack>after.attack,"equipping a weapon increases attack shown by combat stats");
 assert.ok(e.combatPower(live)>noGearPower,"equipping equipment increases BP");
 const noGearStats=e.getCombatStats(live),noGearBp=e.combatPower(live);
 live.level=30;
 const levelStats=e.getCombatStats(live);
 assert.ok(levelStats.attack>noGearStats.attack&&levelStats.maxHp>noGearStats.maxHp&&levelStats.defense>noGearStats.defense,"level growth increases attack, HP and defense");
 assert.ok(e.combatPower(live)>noGearBp,"level growth increases BP");
}
{
 const e=makeEngine(()=>0.9),c=makeCharacter(e);
 assert.equal(e.stagePlan(c,1).count,5);
 for(const stage of [21,22,23,24,25,26,27])assert.ok([3,4,5].includes(e.stagePlan(c,stage).count),'no 7-mob gauntlets on 1–50');
 for(const stage of [71,72,73,74,75,76,77,78,79])assert.ok([3,4,5,7].includes(e.stagePlan(c,stage).count),'51–100 allow 3, 4, 5 or a rare 7');
 for(const stage of [151,152,153,154,155,156,157])assert.ok([3,4,5].includes(e.stagePlan(c,stage).count),'no 7-mob gauntlets on non-boss stages 101–199');
 for(const stage of [221,222,223,224,225,226,227])assert.ok([3,4,5,7].includes(e.stagePlan(c,stage).count),'200–250 allow 3, 4, 5 or a rare 7');
 for(const stage of [10,20,30,40,50]){const plan=e.stagePlan(c,stage);assert.equal(plan.count,1);assert.equal(plan.mobs[0].type,'boss');}
 assert.deepEqual(balance.map.gauntlet_ranges.map(range=>range.allowed),[[3,4,5],[3,4,5,7],[3,4,5],[3,4,5,7]]);
 assert.deepEqual(balance.map.gauntlet_ranges[1].weights,[0.45,0.25,0.22,0.08]);
}
{
 const e=makeEngine(),c=makeCharacter(e);
 const normal=e.getEnemyStats(c.id,50,{type:'normal'});
 const elite=e.getEnemyStats(c.id,50,{type:'elite'});
 const boss=e.getEnemyStats(c.id,50,{type:'boss'});
 if(balance.combat.turn_based?.enabled){
  assert.deepEqual([normal.hp,normal.damage],[205,76]); // enemy damage ramp: stage 50 is 3x base
  assert.deepEqual([elite.hp,elite.damage],[512,95]);
  assert.deepEqual([boss.hp,boss.damage],[1230,152]);
  assert.equal(normal.attackInterval,1);
  assert.equal(boss.attackIntervalMs,1000);
  const newbieBoss=e.getEnemyStats(c.id,10,{type:'boss'});
  assert.equal(newbieBoss.damage,18,'map10 newbie boss keeps the configured damage exception and card-combat scaling');
 }else{
  assert.deepEqual([normal.hp,normal.damage],[115,29]);
  assert.deepEqual([elite.hp,elite.damage],[288,36]);
  assert.deepEqual([boss.hp,boss.damage],[690,58]);
  assert.equal(normal.attackInterval,1);
  assert.equal(boss.attackIntervalMs,1000);
  const newbieBoss=e.getEnemyStats(c.id,10,{type:'boss'});
  assert.equal(newbieBoss.damage,18,'map10 boss uses the configured newbie exception');
 }
 assert.equal(balance.mobs.elite.hp_multiplier,2.5);
 assert.equal(balance.mobs.elite.damage_multiplier,1.25);
 assert.equal(balance.bosses.hp_multiplier,6);
 assert.equal(balance.bosses.damage_multiplier,2);
 assert.equal(balance.bosses.attack_interval_seconds,1);
 assert.equal(balance.combat.enemy_hp.elite_multiplier,2.5);
 assert.equal(balance.combat.enemy_hp.boss_multiplier,6);
 assert.equal(balance.combat.enemy_damage.elite_multiplier,1.25);
 assert.equal(balance.combat.enemy_damage.boss_multiplier,2);
}
if(balance.combat.turn_based?.enabled){
 assert.equal(balance.combat.turn_based.player_turn_actions.potions,1,'turn-based mode permits one potion per player turn');
 assert.equal(balance.healing.potion_heal_fraction,0.35);
}else{
 const e=makeEngine(),c=makeCharacter(e),live=e.state.characters[0];
 live.level=16;equipNine(live);
 const stats=e.getCombatStats(live),boss=e.getEnemyStats(c.id,50,{type:'boss'});
 const strikes=Math.ceil(boss.hp/stats.attack);
 const incoming=Math.round(boss.damage*e.mitigationMultiplier(stats.defense,50));
 let withoutPotion=stats.maxHp;
 for(let hit=0;hit<strikes;hit++)withoutPotion-=incoming;
 let withPotion=stats.maxHp;
 for(let hit=0;hit<strikes;hit++){
  if(hit===Math.floor(strikes/2))withPotion=Math.min(stats.maxHp,withPotion+Math.round(stats.maxHp*0.4));
  withPotion-=incoming;
 }
 assert.ok(withoutPotion<=0,'map50 boss kills without a potion');
 assert.ok(withPotion>0,'40% max-HP potion lets the same build survive map50 boss');
 assert.equal(balance.healing.potion_heal_fraction,0.4);
}
if(balance.combat.turn_based?.enabled){
 const e=makeEngine(()=>0.97),c=makeCharacter(e),live=e.state.characters[0];
 live.level=24;equipNine(live);
 const plan=e.stagePlan(live,75);assert.equal(plan.count,7);
 assert.ok(plan.mobs.every(enemy=>enemy.role),'turn-based gauntlet mobs carry their role actions');
}else{
 const e=makeEngine(()=>0.9),c=makeCharacter(e),live=e.state.characters[0];
 live.level=24;equipNine(live);
 const plan=e.stagePlan(live,75);assert.equal(plan.count,7);
 const stats=e.getCombatStats(live);let hp=stats.maxHp;
 for(const enemy of plan.mobs){
  const enemyStats=e.getEnemyStats(c.id,75,enemy);
  const hits=Math.ceil(enemyStats.hp/stats.attack);
  for(let hit=0;hit<hits;hit++)hp-=Math.round(enemyStats.damage*e.mitigationMultiplier(stats.defense,75));
 }
 const remainingPercent=hp/stats.maxHp*100;
 assert.ok(remainingPercent>=44&&remainingPercent<=51,'7-mob gauntlet leaves 44–51% HP; remaining='+remainingPercent.toFixed(2));
}
{
 const e=makeEngine(),c=makeCharacter(e),live=e.state.characters[0];
 live.progress.highestEver=10;live.progress.currentStage=11;
 live.bag.push({id:'second-stack',type:'healing_potion',quantity:2});
 e.beginStage(c.id,11);live.run.playerHp=Math.round(e.maxHp(live)*0.2);
 const first=live.bag.find(item=>item.type==='healing_potion');
 e.assignPotionBelt(c.id,0,'second-stack');
 const beforeFirst=first.quantity;
 assert.equal(e.potionBeltSnapshot(c.id)[0].available,2);
 e.usePotionBelt(c.id,0);
 assert.equal(first.quantity,beforeFirst,'unassigned stack is never consumed');
 assert.equal(live.bag.find(item=>item.id==='second-stack').quantity,1);
 assert.equal(live.run.playerHp,Math.round(e.maxHp(live)*0.2)+Math.round(e.maxHp(live)*0.35),'potion healing uses separately rounded current HP and potion amount');
 if(balance.combat.turn_based?.enabled){
  assert.equal(balance.healing.one_potion_per_enemy,false,'turn-based mode enforces potion use once per player turn in the UI');
  assert.equal(balance.combat.turn_based.player_turn_actions.potions,1);
 }else{
  assert.throws(()=>e.usePotionBelt(c.id,0),/slot/);
  assert.equal(balance.healing.one_potion_per_enemy,true);
 }
 assert.equal(balance.healing.potion_belt_slots,5);
 assert.equal(balance.healing.potion_stack_limit,25);
}
{
 const e=makeEngine(),c=makeCharacter(e),live=e.state.characters[0];
 e.setDifficulty(c.id,'hardcore');
 assert.throws(()=>e.assignPotionBelt(c.id,0,live.bag[0].id),/Хардкор/);
 assert.throws(()=>e.autoBattle(c.id),/Хардкор/);
 assert.throws(()=>e.checkpointHeal(c.id),/Хардкор/);
 e.setDifficulty(c.id,'easy');assert.equal(live.run.lives,3);
 e.setDifficulty(c.id,'normal');assert.equal(live.run.lives,1);
 e.beginStage(c.id,1);
 assert.throws(()=>e.setDifficulty(c.id,'easy'),/между забегами/);
 assert.equal(balance.difficulty.modes.easy.xp_loss_fraction,0.1);
 assert.equal(balance.difficulty.modes.normal.xp_loss_fraction,0.2);
 assert.equal(balance.difficulty.modes.hardcore.xp_loss_fraction,0.5);
 assert.equal(balance.difficulty.modes.hardcore.auto_battle,false);
 assert.equal(balance.difficulty.modes.hardcore.potion_belt,false);
 assert.equal(balance.difficulty.modes.hardcore.checkpoints,false);
}
{
 const e=makeEngine(()=>0),c=makeCharacter(e),live=e.state.characters[0];
 live.run.active=true;live.run.id='death-test';live.run.experience=1000;
 live.bag.push(
  {id:'common',name:'Обычный трофей',rarity:'Обычная'},
  {id:'rare',name:'Редкий трофей',rarity:'Редкая'},
  {id:'epic',name:'Эпический трофей',rarity:'Эпическая'},
  {id:'boss',name:'Боссовый трофей',rarity:'Легендарная',bossLoot:true}
 );
 live.gear[0]={id:'equipped',rarity:'Легендарная'};
 const preview=e.deathPreview(c.id);assert.equal(preview.experienceLoss,200);
 assert.equal(preview.eligibleItems,3);
 const result=e.confirmDeath(c.id);
 assert.equal(result.experienceLoss,200);
 assert.equal(result.lostItem,'Обычный трофей');
 assert.ok(live.bag.some(item=>item.id==='boss'));
 assert.ok(live.gear.some(item=>item.id==='equipped'));
 assert.equal(result.runEnded,true);
 assert.equal(live.progress.currentStage,1);
 assert.deepEqual(balance.difficulty.item_loss_by_rarity.map(x=>x.weight),[50,25,15,8,2]);
}
// Healing performed at a boss checkpoint must be present in the checkpoint
// snapshot, otherwise a later death silently discards the camp's healing.
{
 const e=makeEngine(()=>0.2),c=makeCharacter(e),live=e.state.characters[0];
 live.progress.highestEver=9;live.progress.currentStage=10;
 e.beginStage(c.id,10);
 const maximum=e.maxHp(live);
 live.run.playerHp=Math.round(maximum*.2);
 const boss=e.finishEnemy(c.id,{targetIndex:0});
 assert.equal(boss.stageComplete,true,'stage 10 boss creates the camp checkpoint');
 assert.equal(live.run.snapshot.stage,11,'checkpoint resumes at the next floor');
 const rest=e.useCampRest(c.id,10);
 assert.ok(rest.restored>0,'camp rest restores health');
 assert.equal(live.run.snapshot.hp,live.run.playerHp,'camp rest updates the checkpoint HP snapshot');
 const restoredHp=live.run.playerHp;
 e.beginStage(c.id,11);
 live.run.playerHp=0;
 const death=e.confirmDeath(c.id);
 assert.equal(death.checkpointRestored,true,'death returns to the boss checkpoint');
 const restoredMaximum=e.maxHp(live);
 assert.ok(restoredHp>restoredMaximum,'fixture covers post-death level-loss HP cap');
 assert.equal(live.run.playerHp,Math.min(restoredHp,restoredMaximum),'checkpoint respawn retains camp healing up to the current maximum');
 assert.equal(live.run.snapshot.hp,restoredHp,'camp healing remains recorded in the checkpoint');
 assert.ok(live.run.playerHp>=1&&live.run.playerHp<=restoredMaximum);
}
{
 const e=makeEngine(()=>0.2),c=makeCharacter(e),live=e.state.characters[0];
 live.progress.highestEver=49;live.progress.currentStage=50;
 e.beginStage(c.id,50);
 const maximum=e.maxHp(live);
 live.run.playerHp=Math.round(maximum*.2);
 const boss=e.finishEnemy(c.id,{targetIndex:0});
 assert.equal(boss.stageComplete,true,'stage 50 boss creates the major checkpoint');
 const hpBeforeCheckpointHeal=live.run.playerHp;
 const healed=e.checkpointHeal(c.id);
 assert.ok(healed.hp>hpBeforeCheckpointHeal,'checkpoint heal increases current HP');
 assert.equal(live.run.snapshot.hp,healed.hp,'checkpoint heal updates the checkpoint HP snapshot');
 e.beginStage(c.id,51);
 live.run.playerHp=0;
 const death=e.confirmDeath(c.id);
 assert.equal(death.checkpointRestored,true,'death returns to the stage 50 checkpoint');
 const restoredMaximum=e.maxHp(live);
 assert.ok(healed.hp>restoredMaximum,'fixture covers post-death level-loss HP cap');
 assert.equal(live.run.playerHp,Math.min(healed.hp,restoredMaximum),'checkpoint respawn retains checkpoint healing up to the current maximum');
 assert.equal(live.run.snapshot.hp,healed.hp,'major checkpoint healing remains recorded');
 assert.ok(live.run.playerHp>=1&&live.run.playerHp<=restoredMaximum);
}
// Claimed route rewards after a boss checkpoint must survive a later death.
// The map node stays completed, so the checkpoint snapshot must advance with it.
{
 const e=makeEngine(()=>0.2),c=makeCharacter(e),live=e.state.characters[0];
 live.progress.highestEver=9;live.progress.currentStage=10;
 e.beginStage(c.id,10);
 const boss=e.finishEnemy(c.id,{targetIndex:0});
 assert.equal(boss.stageComplete,true,'stage 10 boss creates the reward checkpoint');
 const rewardCard={id:'checkpoint-reward',instanceId:'checkpoint-reward-1',name:'Checkpoint Reward',type:'attack',cost:1,effects:{damage:7}};
 live.deck.push(rewardCard);
 const expectedSilver=(Number(live.silver)||0)+123;
 live.silver=expectedSilver;
 const relicId=Object.keys(e.RELICS_DATABASE)[0];
 assert.ok(relicId,'the relic database contains a test relic');
 live.relics.push(relicId);
 const rewardGear={id:'checkpoint-reward-gear',name:'Checkpoint Reward Gear',slot:'weapon',rarity:'Редкая',stats:{attack:17}};
 live.gear[0]=rewardGear;
 live.run.playerHp=Math.round(e.maxHp(live)*.65);
 assert.equal(e.syncCheckpointSnapshot(c.id,{includeHealth:true}),true,'active checkpoint accepts the claimed reward state');
 assert.equal(live.run.snapshot.hp,live.run.playerHp,'checkpoint captures reward-state health');
 assert.equal(live.run.snapshot.silver,expectedSilver,'checkpoint captures earned silver');
 assert.ok(live.run.snapshot.deck.some(card=>card.instanceId===rewardCard.instanceId),'checkpoint captures a newly claimed card');
 assert.ok(live.run.snapshot.relics.includes(relicId),'checkpoint captures the new relic');
 assert.equal(live.run.snapshot.gear[0].id,rewardGear.id,'checkpoint captures upgraded or newly equipped gear');
 e.beginStage(c.id,11);
 live.run.playerHp=0;
 const death=e.confirmDeath(c.id);
 assert.equal(death.checkpointRestored,true,'death returns to the reward checkpoint');
 assert.equal(live.silver,expectedSilver,'claimed silver survives checkpoint recovery');
 assert.ok(live.deck.some(card=>card.instanceId===rewardCard.instanceId),'claimed card survives checkpoint recovery');
 assert.ok(live.relics.includes(relicId),'claimed relic survives checkpoint recovery');
 assert.equal(live.gear[0].id,rewardGear.id,'claimed gear survives checkpoint recovery');
}
{
 const e=makeEngine(()=>0),c=makeCharacter(e),live=e.state.characters[0];
 live.progress.currentStage=11;
 live.run.snapshot={stage:10,hp:10,silver:25,deck:[],relics:[],gear:[]};
 live.run.playerHp=777;
 live.silver=99;
 const rewardCard={id:'post-checkpoint-card',instanceId:'post-checkpoint-card-1',name:'Persisted Card',type:'skill',cost:1,effects:{}};
 live.deck.push(rewardCard);
 assert.equal(e.syncCheckpointSnapshot(c.id),true,'a previous checkpoint still accepts persistent rewards');
 assert.equal(live.run.snapshot.hp,10,'post-checkpoint synchronization does not overwrite checkpoint HP');
 assert.equal(live.run.snapshot.silver,99,'post-checkpoint silver is preserved');
 assert.ok(live.run.snapshot.deck.some(card=>card.instanceId===rewardCard.instanceId),'post-checkpoint card is preserved');
 assert.equal(live.run.snapshot.stage,10,'reward sync never moves the checkpoint floor forward');
 live.run.snapshot={stage:12,hp:20,silver:25,deck:[],relics:[],gear:[]};
 assert.equal(e.syncCheckpointSnapshot(c.id),false,'a checkpoint ahead of progression is rejected');
 assert.equal(live.run.snapshot.hp,20,'future checkpoint HP remains unchanged');
}
{
 const e=makeEngine(()=>0),c=makeCharacter(e),live=e.state.characters[0];
 live.branch='bleed';
 live.bag.push({id:'materials-a',type:'craft_material',quantity:12},{id:'materials-b',type:'craft_material',quantity:8});
 const type={id:'assassin.bleed.weapon',class_id:'assassin',branch_id:'bleed',slot:'weapon',attack_per_level:1.5};
 const stone=e.craftStone(c.id,type);
 assert.equal(stone.level,1);assert.equal(stone.type,'enhancement_stone');
 assert.equal(live.bag.filter(item=>item.type==='craft_material').length,0);
 live.bag.push(...Array.from({length:5},(_,i)=>({id:'merge-'+i,type:'enhancement_stone',stoneType:type,level:1})));
 assert.equal(e.mergeStones(c.id,type,1).level,2);
 assert.equal(balance.materials.stone_crafting.materials_per_level_1,20);
 assert.equal(balance.materials.stone_crafting.merge_count,5);
 assert.equal(balance.materials.drops.elite_materials,10);
 assert.equal(balance.materials.drops.boss_materials,50);
}
{
 const testBalance=JSON.parse(JSON.stringify(balance));
 testBalance.equipment.chisel_drop_chance=1;testBalance.equipment.stone_drop_chance=1;
 testBalance.equipment.enchantment.armor_scroll_chance=1;testBalance.equipment.enchantment.weapon_scroll_chance=1;
 const e=createEngine(testBalance,{now,random:()=>0}),c=makeCharacter(e),live=e.state.characters[0];
 live.branch=testBalance.equipment.stone_types.find(type=>type.class_id==='assassin').branch_id;live.heroic=true;live.progress.highestEver=100;live.progress.currentStage=101;
 const seasonId=Math.floor(baseTime/(30*86400000));e.state.season={id:seasonId,modifier:null,firstClearRewardClaimed:false};
 const plan=e.beginStage(c.id,101);
 assert.equal(plan.stage,101);
 live.run.stage.mobs[0]={type:'elite',statMultiplier:1,damageType:'physical'};
 assert.equal(e.currentEnemy(live).type,'elite');
 assert.equal(live.branch,testBalance.equipment.stone_types.find(type=>type.class_id==='assassin').branch_id);
 const drop=e.finishEnemy(c.id);
 assert.ok(drop.loot.some(item=>item.type==='chisel'));
 assert.ok(drop.loot.some(item=>item.type==='craft_material'&&item.quantity===10));
 const ordinary=e.dropEligibility({type:'normal'},101,false),ordinaryHero=e.dropEligibility({type:'normal'},101,true);
 const elite=e.dropEligibility({type:'elite'},101,true),boss=e.dropEligibility({type:'boss'},99,true);
 assert.equal(ordinary.enhancementStone,false,'regular enemies never drop enhancement stones');
 assert.equal(ordinaryHero.armorScroll,true,'any heroic enemy can drop armor enchantment');
 assert.equal(ordinaryHero.weaponScroll,false,'regular heroic enemy cannot drop weapon enchantment');
 assert.equal(elite.enhancementStone,true,'elite unlocks enhancement stone at stage100');
 assert.equal(elite.weaponScroll,true,'heroic elite can drop weapon enchantment');
 assert.equal(boss.enhancementStone,false,'elite/boss enhancement stones are locked before stage100');
 assert.equal(boss.craftMaterials,50,'boss adds 50 crafting materials');
 assert.equal(balance.equipment.chisel_drop_chance,0.02);
 assert.equal(balance.equipment.stone_drop_chance,0.05);
 assert.equal(balance.equipment.stone_unlock_stage,100);
 assert.equal(balance.equipment.enchantment.armor_scroll_chance,0.02);
 assert.equal(balance.equipment.enchantment.weapon_scroll_chance,0.01);
}
{
 const e=makeEngine(),assassin=makeCharacter(e),bishop=makeCharacter(e,'Healer','bishop'),dragon=makeCharacter(e,'Frost','dragonkin');
 assert.equal(e.applyVampirism(assassin.id,10000).fraction,0.0175);
 assert.equal(e.applyVampirism(bishop.id,10000).fraction,0);
 e.state.characters.find(item=>item.id===dragon.id).level=10;
 e.chooseBranch(dragon.id,'ice_dragon');
 assert.equal(e.applyVampirism(dragon.id,10000).fraction,0.01);
 assert.equal(balance.combat.vampirism.damage_dealer_fraction,0.0175);
}
{
 const e=makeEngine(),c=makeCharacter(e),live=e.state.characters[0];
 live.level=75;equipNine(live,'Эпическая');
 const epicLevel75Power=e.combatPower(live);
 assert.ok(epicLevel75Power>0,'epic nine-piece gear contributes combat power at level 75');
 live.level=100;equipNine(live,'Легендарная');
 assert.ok(e.combatPower(live)>epicLevel75Power,'legendary nine-piece gear at level 100 raises combat power over epic gear at level 75');
 assert.deepEqual(balance.bp.tiers.map(t=>[t.min,t.max]),[[0,1999],[2000,7999],[8000,19999],[20000,44999],[45000,null]]);
 assert.equal(balance.bp.heroic_min_bp,15000);
}
{
 const e=makeEngine(),c=makeCharacter(e);
 const opponent=e.matchmakePvp(c.id);
 assert.equal(opponent.bot,true);
 const reward=e.resolvePvpDuel(c.id,true);
 assert.equal(reward.pointsAwarded,20);
 assert.equal(e.state.account.pvpPoints,20);
 assert.equal(balance.pvp.daily_duels.free,5);
 assert.equal(balance.pvp.daily_duels.premium,10);
 assert.equal(balance.pvp.ghost_ttl_days,7);
 e.state.account.pvpPoints=1000;
 assert.equal(e.purchasePvpItem(c.id,'pvp_talent_reset').item.id,'pvp_talent_reset');
 assert.equal(e.purchasePvpItem(c.id,'pvp_xp_potion').item.id,'pvp_xp_potion');
 e.state.account.pvpPoints=6000;
 assert.equal(e.purchasePvpItem(c.id,'class_epic_assassin').item.itemLevel,120);
 assert.deepEqual(e.state.account.classEpics,['assassin']);
 assert.throws(()=>e.purchasePvpItem(c.id,'class_epic_assassin'),/уже получена/);
 assert.equal(balance.pvp_store.consumables.talent_reset,300);
 assert.equal(balance.pvp_store.consumables.xp_potion,100);
}
{
 const e=makeEngine(),c=makeCharacter(e);
 const snapshot=e.publishGhostSnapshot(c.id,'exit');
 assert.equal(snapshot.reason,'exit');
 assert.ok(snapshot.expiresAt>now());
 assert.equal(e.submitWeeklyRating(c.id).length,1);
 assert.equal(e.weeklyLeaderboard().length,1);
 assert.equal(balance.seasons.modifiers.length,4);
 assert.equal(balance.seasons.season_length_days,30);
}
{
 const e=makeEngine(),c=makeCharacter(e),live=e.state.characters[0];
 assert.equal(balance.achievements.achievements.length,33);assert.deepEqual(balance.achievements.achievements.slice(-3).map(x=>[x.metric,x.target,x.reward.medal,x.reward.silver]),[["blockade_survival_once",1,true,0],["relic_echo_recycled",1,true,0],["dust_distinct_exchanges",2,true,0]]);
 assert.equal(balance.lore.entries.length,25);
 assert.equal(balance.tutorial.steps,6);
 assert.equal(balance.tutorial.reward.silver,100);
 assert.equal(balance.settings.combat_log_max_events,20);
 assert.deepEqual(balance.settings.languages,['ru','en']);
 assert.equal(balance.stash.slots,20);
 assert.equal(balance.stash.transfer_limit_per_item_per_day,1);
 assert.equal(balance.paragon.xp_per_point,50000);
 assert.equal(balance.paragon.max_level,100);
 live.level=100;live.paragon={level:1,xp:50000,stats:{attack:1}};live.silver=5000;
 e.resetParagon(c.id);assert.deepEqual(live.paragon.stats,{});
 e.logCombatEvent(c.id,'test event');assert.equal(live.combatLog.length,1);
 e.tutorialStep(c.id,'skip');e.claimTutorialReward(c.id);
 assert.ok(live.silver>=100);
 live.progress.highestEver=250;
 const lore=balance.lore.entries[0];
 const reward=e.readLore(c.id,lore.id);
 assert.equal(reward.xp,100);
}
{
 const e=makeEngine(),c=makeCharacter(e),live=e.state.characters[0];
 live.bag.push({id:'epic-stash',name:'Stash epic',rarity:'Эпическая',stats:{attack:1},itemLevel:120});
 e.stashDeposit(c.id,'epic-stash');
 assert.equal(e.state.stash.length,1);
 e.stashWithdraw(c.id,'epic-stash');
 assert.equal(e.bindItemOnUse(c.id,'epic-stash').bound,true);
 assert.throws(()=>e.stashWithdraw(c.id,'epic-stash'),/в тайнике не найден/);
}
{
 const e=makeEngine(),c=makeCharacter(e),live=e.state.characters[0];
 live.run.active=true;assert.throws(()=>e.setDifficulty(c.id,'easy'),/между забегами/);
 live.run.active=false;e.deleteCharacter(c.id,live.name,true);
 assert.equal(e.state.characters.length,0);
}
{
 const e=makeEngine(),c=makeCharacter(e);
 assert.equal(balance.economy.silver_store.heal_10,20);
 assert.equal(balance.economy.silver_store.heal_25,60);
 assert.equal(balance.economy.silver_store.premium_7d,undefined,'legacy timed premium purchases are not in the current silver shop');
 assert.equal(balance.economy.silver_store.premium_14d,undefined,'legacy timed premium purchases are not in the current silver shop');
 assert.equal(balance.economy.silver_store.premium_30d,undefined,'legacy timed premium purchases are not in the current silver shop');
 assert.deepEqual(balance.mobs.silver_brackets.map(x=>x.amount),[4,6,9,12,16]);
 assert.equal(balance.xp_curve.post_75_xp_per_level,75000);
 assert.equal(balance.xp_curve.post_75_levels,25);
 assert.equal(balance.xp_curve.post_75_total_xp,1875000);
}
{
 const e=makeEngine(()=>0.2),c=makeCharacter(e),live=e.state.characters[0];
 const daily=e.dailySnapshot(c.id).modifier;
 e.beginStage(c.id,1);
 assert.deepEqual(live.run.dailyModifier,daily,'daily map modifier is frozen when a run begins');
 const enemy=e.getEnemyStats(c.id,1,{type:'normal'});
 const seasonal=live.run.season?.modifier;
 const speedFactors=[seasonal,daily].filter(Boolean).filter((m,i,all)=>all.findIndex(x=>x.id===m.id)===i).map(m=>m.enemy_attack_speed_multiplier||1);
 const factor=speedFactors.reduce((a,b)=>a*b,1);
 const baseInterval=balance.combat.turn_based?.enabled?1000:2500;
 assert.equal(enemy.attackIntervalMs,Math.round(baseInterval/factor),'daily and seasonal attack-speed modifiers reach live combat');
 live.run.dailyModifier={id:'boss_no_heal',boss_no_potion:true};
 live.run.stage.mobs[live.run.stage.enemyIndex]={type:'boss'};
 assert.throws(()=>e.useHealingPotion(c.id),/запрещает зелья/,'daily boss-no-potion rule is enforced');
}
{
 const e=makeEngine(()=>0.9),c=makeCharacter(e),live=e.state.characters[0];
 live.progress.highestEver=1;live.progress.currentStage=2;
 e.beginStage(c.id,1);
 live.run.stage.mobs=[{type:'normal',statMultiplier:1}];live.run.stage.enemyIndex=0;
 const result=e.finishEnemy(c.id,{speed2:true});
 assert.equal(result.stageComplete,true);
 assert.equal(live.stats.speed_runs,1,'speed-run achievement counts repeat-stage clear once, never first-clear');
}
{
 const skills=JSON.parse(fs.readFileSync(path.join(__dirname,'../configs/skills/catalog.json'),'utf8'));
 assert.equal(skills.length,420);
 const branches={};for(const skill of skills){const key=skill.class_id+'/'+skill.branch_id;branches[key]=(branches[key]||0)+1;}
 assert.equal(Object.keys(branches).length,21);
 assert.ok(Object.values(branches).every(count=>count===20));
}
{
 const e=makeEngine(()=>0.2),c=makeCharacter(e),live=e.state.characters[0];
 live.xp=Array.from({length:9},(_,index)=>e.requiredXp(index+1)).reduce((sum,xp)=>sum+xp,0);
 live.level=e.levelForXp(live.xp);
 const firstBranch=balance.classes.classes.assassin.branches[0];
 e.chooseBranch(c.id,typeof firstBranch==="string"?firstBranch:firstBranch.id);
 assert.equal(live.level,10,'boss loot test character has enough XP for level ten');
 assert.ok(live.branch,'boss loot test character has a selected specialization');
 live.progress.highestEver=2;live.progress.currentStage=3;
 e.beginStage(c.id,3);
 live.run.stage.stage=3;
 live.run.stage.mobs[0]={...live.run.stage.mobs[0],type:'boss'};
 assert.equal(live.run.stage.mobs[0].type,'boss','boss loot test fixture targets a boss');
 const result=e.finishEnemy(c.id,{targetIndex:0});
 assert.ok(result.loot.some(item=>item.rarity==='Обычная'),'a stage-three first-clear boss can drop common gear before rare and epic floor gates');
}
console.log('RPG balance/content checks passed: 30 configs, combat cadence, curves, bosses, gauntlets, item level/BP, belt, difficulty, death rarity, crafting, drop sources, vampirism, PvP, seasons, account progression and support systems.');


// Persisted combat recovery: a dead selected target is finalized exactly once,
// the next living mob becomes active, and an all-dead snapshot completes the stage.
{
 const e=makeEngine(),c=makeCharacter(e),live=e.state.characters[0];
 const plan=e.beginStage(c.id,1),snapshotEnemies=plan.mobs.map((mob,index)=>{
  const stats=e.getEnemyStats(c.id,plan.stage,mob);
  return{...mob,index,id:'enemy-'+index,hp:stats.hp,maxHp:stats.hp,alive:true};
 });
 snapshotEnemies[0].hp=0;snapshotEnemies[0].alive=false;snapshotEnemies[0].dead=true;
 live.run.stage.uiBattleSnapshot={enemies:snapshotEnemies,targetIndex:0};
 const beforeKills=live.stats.kills;
 const repaired=e.sanitizeActiveStage(c.id);
 assert.equal(repaired.active,true,'a stage with remaining mobs stays active after sanitization');
 assert.equal(repaired.targetIndex,1,'the next living mob is selected after reload');
 assert.ok(live.run.stage.killedIndices.includes(0),'the defeated mob is recorded in stage progress');
 assert.equal(live.stats.kills,beforeKills+1,'the defeated mob reward is applied once');
 const selected=e.selectTarget(c.id,0);
 assert.ok(selected,'selecting a stale dead target safely redirects to a living mob');
 assert.equal(live.run.stage.targetIndex,1,'stale target selection cannot move the target back to a dead mob');
 assert.equal(e.currentEnemy(live).id,live.run.stage.mobs[1].id,'currentEnemy resolves to the living target');
}
{
 const e=makeEngine(),c=makeCharacter(e),live=e.state.characters[0];
 const plan=e.beginStage(c.id,1),snapshotEnemies=plan.mobs.map((mob,index)=>{
  const stats=e.getEnemyStats(c.id,plan.stage,mob);
  return{...mob,index,id:'enemy-'+index,hp:0,maxHp:stats.hp,alive:false,dead:true};
 });
 live.run.stage.uiBattleSnapshot={enemies:snapshotEnemies,targetIndex:0};
 const beforeKills=live.stats.kills,beforeSilver=live.silver;
 const repaired=e.sanitizeActiveStage(c.id);
 assert.equal(repaired.active,false,'an all-dead persisted gauntlet is no longer treated as an active battle');
 assert.equal(repaired.completed,true,'all defeated mobs force stage completion');
 assert.equal(live.run.stage,null,'completed stage is cleared from the run');
 assert.equal(live.progress.currentStage,2,'stage progression advances after recovery victory');
 assert.equal(live.stats.kills,beforeKills+plan.mobs.length,'all unrecorded kills and rewards are processed');
 assert.ok(live.silver>beforeSilver,'recovery victory grants silver rewards');
}

// Normal UI saves persist rewards but do not reset checkpoint health to current combat HP.
{
 const ui=fs.readFileSync(path.join(__dirname,'../rpg-rework-ui.js'),'utf8');
 const saveStart=ui.indexOf('function save(){try{'),saveEnd=ui.indexOf('function notify(',saveStart);
 assert.ok(saveStart>=0&&saveEnd>saveStart,'save function can be inspected');
 const saveSource=ui.slice(saveStart,saveEnd);
 assert.ok(saveSource.includes('engine.syncCheckpointSnapshot?.(character.id)'),'normal saves persist checkpoint silver, deck, relics and gear');
 assert.ok(!saveSource.includes('engine.syncCheckpointSnapshot?.(character.id,{includeHealth:true})'),'normal saves cannot turn current combat HP into a free checkpoint heal');
}

// Regression guards for card-combat HP carry-over and auto-battle transparency.
{
 const source=fs.readFileSync(path.join(__dirname,'../rpg-rework-v2.js'),'utf8');
 const ui=fs.readFileSync(path.join(__dirname,'../rpg-rework-ui.js'),'utf8');
 assert.ok(source.includes('function finishEnemy(characterId,flags)'),'finishEnemy implementation remains present');
 assert.ok(!source.includes('character.run.stage=null;\n    character.run.playerHp=maxHp(character);'),'manual stage clear must preserve the remaining player HP');
 assert.ok(source.includes('function simulateAutoCardStage(character,stage,plan,stats)'),'auto battle resolves a real card-driven stage simulation');

 const autoStart=source.indexOf('function autoBattle(characterId,options){');
 const autoEnd=source.indexOf('function mergeStones',autoStart);
 assert.ok(autoStart>=0&&autoEnd>autoStart,'autoBattle implementation remains isolated for HP carry-over checks');
 const autoSource=source.slice(autoStart,autoEnd);
 assert.ok(autoSource.includes('simulateAutoCardStage(character,stage,plan,stats)'),'auto battle delegates each stage to the card simulator');
 assert.ok(autoSource.includes('result.cardsPlayed'),'auto battle reports cards actually played');
 assert.ok(autoSource.includes('result.statusDamage'),'auto battle includes status-effect damage');
 const finishStart=source.indexOf('function finishEnemy(characterId,flags){');
 const finishEnd=source.indexOf('\n  function ',finishStart+20);
 assert.ok(finishStart>=0&&finishEnd>finishStart,'finishEnemy implementation is isolated');
 assert.doesNotMatch(source.slice(finishStart,finishEnd),/playerHp\s*=\s*maxHp\(character\)/,'manual stage clear must not restore full HP');

 assert.ok(ui.includes('ensureCardDeck(c);syncEquipmentCards(c);')&&autoSource.includes('function autoBattle('),'new characters initialize card/equipment cards and the engine retains auto-battle support');
}
