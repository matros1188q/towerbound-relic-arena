'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=name=>JSON.parse(fs.readFileSync(path.join(root,'configs/balance',name+'.json'),'utf8'));
const xp=read('xp_curve'),auto=read('auto_battle'),difficulty=read('difficulty'),map=read('map'),account=read('account'),paragon=read('paragon');
const source=fs.readFileSync(path.join(root,'rpg-rework-v2.js'),'utf8');
const {createEngine}=require('../rpg-rework-v2.js');
const names=['combat','xp_curve','map','elite_mechanics','death','healing','auto_battle','drop_tables','equipment','economy','heroic','pvp','classes','skill_effects','mobs','bosses','character_curves','item_level','bp','difficulty','materials','account','stash','tutorial','achievements','lore','settings','seasons','paragon','pvp_store'];
const balance=Object.fromEntries(names.map(name=>[name,read(name)]));
const engine=createEngine(balance,{random:()=>0.25,now:(()=>{let clock=0;return()=>Date.UTC(2026,11,2,9)+clock++;})()});

const xpTo75=Array.from({length:74},(_,i)=>engine.requiredXp(i+1)).reduce((sum,value)=>sum+value,0);
const xpTo100=Array.from({length:99},(_,i)=>engine.requiredXp(i+1)).reduce((sum,value)=>sum+value,0);
assert.equal(engine.requiredXp(75),75000,'levels 75–99 use the tuned late-game XP requirement');
assert.equal(xpTo75,778919,'the pre-75 curve remains unchanged');
assert.equal(xp.post_75_total_xp,1875000,'the 75–100 block costs 1.875 million XP, not 62.5 million');
assert.equal(xpTo100,2653919,'the full level 1–100 XP target matches the revised curve');
assert.equal(xp.replay_multiplier,0.5,'manual replays award half XP');
assert.equal(auto.experience_multiplier,0.5,'autobattle awards half XP as a direct alternative to the replay multiplier');
assert.match(source,/let multiplier=flags\.auto\?balance\.auto_battle\.experience_multiplier:\(firstClear\?balance\.xp_curve\.first_clear_multiplier:balance\.xp_curve\.replay_multiplier\)/,'autobattle selects its multiplier instead of stacking another 0.5 penalty');

assert.equal(paragon.points_on_unlock,1,'one Paragon point is granted when level 100 unlocks the system');
assert.equal(paragon.xp_per_point,50000,'one further Paragon point requires 50,000 XP');
const normal=difficulty.modes.normal;
assert.equal(normal.lives,1,'normal mode retains one life');
assert.equal(normal.xp_loss_fraction,0.2,'normal death loses 20% of current-run XP');
assert.equal(normal.item_loss_chance,0.1,'normal death has a 10% chance to lose one eligible backpack item');
assert.equal(difficulty.modes.easy.item_loss_chance,0,'easy mode never loses an item');
assert.equal(difficulty.modes.hardcore.xp_loss_fraction,0.5,'hardcore keeps its 50% XP penalty');

const hero=engine.createCharacter('Death preview QA','assassin');
const live=engine.state.characters.find(character=>character.id===hero.id);
live.xp=100000;
live.run.experience=10000;
live.bag.push({id:'death-preview-item',name:'Тестовый предмет',rarity:'Обычная'});
engine.setDifficulty(hero.id,'normal');
const preview=engine.deathPreview(hero.id);
assert.equal(preview.experienceLoss,2000,'death preview subtracts the configured share of current-run XP only');
assert.equal(preview.itemLossChance,0.1,'death preview discloses the configured item-loss probability');
assert.equal(preview.eligibleItems,1,'only eligible backpack items are exposed to the loss roll');
assert.equal(preview.lives,1,'death preview exposes the one-life normal rule');
live.run.active=true;
assert.throws(()=>engine.setDifficulty(hero.id,'easy'),/только между забегами/,'difficulty cannot be changed after a run begins');
live.run.active=false;
engine.setDifficulty(hero.id,'easy');
assert.equal(engine.deathPreview(hero.id).experienceLoss,1000,'easy mode uses its 10% XP penalty');
assert.equal(engine.deathPreview(hero.id).itemLossChance,0,'easy mode protects backpack items');
engine.setDifficulty(hero.id,'hardcore');
assert.equal(engine.deathPreview(hero.id).experienceLoss,5000,'hardcore retains its 50% XP penalty');
assert.equal(engine.deathPreview(hero.id).itemLossChance,0.5,'hardcore retains its 50% item-loss risk');

function expectedFloorBase(stage){
 const boss=stage%map.boss_every===0;
 let mobXp;
 if(boss){
  mobXp=map.boss_mob_count*(xp.mob_xp.boss_base+stage*xp.mob_xp.boss_per_stage);
 }else{
  const range=map.gauntlet_ranges.find(row=>stage>=row.min&&stage<=row.max);
  const count=range.allowed.reduce((sum,mobCount,index)=>sum+mobCount*range.weights[index],0);
  const normalXp=xp.mob_xp.normal_base+stage*xp.mob_xp.normal_per_stage;
  const eliteXp=xp.mob_xp.elite_base+stage*xp.mob_xp.elite_per_stage;
  mobXp=count*(normalXp*(1-map.elite_chance)+eliteXp*map.elite_chance);
 }
 if(stage<=15)mobXp*=xp.early_mob_xp_multiplier||1;
 const stageBonus=xp.stage_clear_xp.base+stage*xp.stage_clear_xp.per_stage+(boss?xp.stage_clear_xp.boss_bonus:0);
 return mobXp+stageBonus;
}
function accountMultiplier(accountXp){
 const level=Math.min(account.level_cap,1+Math.floor(accountXp/account.xp_per_level));
 return 1+Math.max(0,level-1)*account.xp_silver_bonus_per_level;
}
function clearTower(accountXp,firstClear){
 let earned=0;
 for(let stage=1;stage<=map.total_stages;stage++){
  const factor=firstClear?xp.first_clear_multiplier:xp.replay_multiplier;
  const gained=Math.round(expectedFloorBase(stage)*factor*accountMultiplier(accountXp));
  earned+=gained;
  accountXp+=gained;
 }
 return{earned,accountXp};
}
let characterXp=0,accountXp=0,levelSweeps=0;
while(characterXp<xpTo100&&levelSweeps<100){
 const result=clearTower(accountXp,levelSweeps===0);
 characterXp+=result.earned;
 accountXp=result.accountXp;
 levelSweeps++;
}
assert.ok(characterXp>=xpTo100&&levelSweeps<=20,'expected reward model reaches level 100 in at most twenty complete 250-floor clears');
assert.ok(levelSweeps>=15,'level 100 retains a meaningful multi-run progression curve');

let paragonPoints=paragon.points_on_unlock,paragonXp=0,paragonSweeps=0;
while(paragonPoints<paragon.max_level&&paragonSweeps<100){
 const result=clearTower(accountXp,false);
 paragonXp+=result.earned;
 accountXp=result.accountXp;
 const gained=Math.floor(paragonXp/paragon.xp_per_point);
 paragonXp-=gained*paragon.xp_per_point;
 paragonPoints=Math.min(paragon.max_level,paragonPoints+gained);
 paragonSweeps++;
}
assert.equal(paragonPoints,100,'Paragon can reach its configured maximum');
assert.ok(paragonSweeps<=40,'100 Paragon points require at most forty full-tower-equivalent replays');
assert.ok(paragonSweeps>=30,'Paragon still provides a substantial endgame progression arc');

console.log('Progression balance checks passed: level 1–100 XP, 250-floor reward model, 0.5 replay/autobattle multiplier, Paragon pace and death preview.');
