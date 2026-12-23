'use strict';
// Synthetic fixture only; exercises actual engine reward methods, no user saves.
const assert=require('node:assert/strict'),path=require('node:path');
const root=process.env.TB_TEST_ROOT||process.cwd();
const {createEngine}=require(process.env.TB_TEST_ENGINE||path.join(root,'rpg-rework-v2.js'));
const config=require(path.join(root,'configs/balance/bundle.json')).configs;
function fixture(roll=0){
 let random=.4,seq=0;
 const E=createEngine(structuredClone(config),{random:()=>random,now:()=>1700000000000+seq++});
 E.createCharacter('Expedition fixture','assassin');const c=E.state.characters[0];
 c.progress.currentStage=20;c.progress.highestEver=19;c.run.active=true;random=roll;
 return {E,c};
}
const snapshot=c=>({bag:structuredClone(c.bag),gear:structuredClone(c.gear),found:[...c.run.foundItemIds],count:Number(c.stats.items_found)||0,xp:c.xp,silver:c.silver});
const quantity=x=>Number(x.quantity)||1;
function verify(kind,roll,expectedXp,expectedSilver,expectedLoot){
 const {E,c}=fixture(roll),before=snapshot(c),receipt=E.grantExpeditionReward(c.id,kind);
 assert.equal(receipt.xp,expectedXp,kind+' original XP');
 assert.equal(receipt.silver,expectedSilver,kind+' original silver');
 assert.equal(c.xp-before.xp,receipt.xp);assert.equal(c.silver-before.silver,receipt.silver);
 assert.equal(receipt.loot.length,expectedLoot,kind+' actual drop chance/receipt retained');
 assert.deepEqual(c.bag.slice(0,before.bag.length),before.bag,'old items and quantities untouched');
 assert.deepEqual(c.gear,before.gear,'existing gear untouched');
 assert.equal(c.bag.length,before.bag.length+expectedLoot,kind+' one durable bag item per receipt');
 assert.equal((Number(c.stats.items_found)||0)-before.count,expectedLoot,kind+' one stat increment per obtained item');
 assert.deepEqual(c.run.foundItemIds,[...before.found,...receipt.loot.map(x=>x.id)],kind+' one found ID per actual receipt');
 for(const item of receipt.loot){
  assert.equal(item.type,'equipment');assert.equal(item.rarity,'Редкая');assert.equal(item.itemLevel,20);
  assert.equal(c.bag.filter(x=>x.id===item.id).length,1,kind+' unique exact item ID');
  const owned=c.bag.find(x=>x.id===item.id);assert.deepEqual(JSON.parse(JSON.stringify(owned)),item,'receipt matches exact owned item');
  assert.equal(quantity(owned),1);
  assert.equal(c.run.foundItemIds.filter(id=>id===item.id).length,1);
 }
 assert.equal(E.getEquipmentCollection(c.id).collected,expectedLoot,'existing collection still registers real loot');
}
verify('treasure',0,32,6,1);
verify('cache',0,48,12,1);
verify('treasure',.999,32,6,0);
verify('cache',.999,48,12,0);
// Regular battle receipt still owns each equipment/material quantity once.
{
 const {E,c}=fixture(0);const before=snapshot(c);
 E.beginStage(c.id,20);c.run.stage.mobs[0].type='normal';
 const receipt=E.finishEnemy(c.id,{targetIndex:0});
 assert.equal(receipt.xp,331);assert.equal(receipt.silver,16);
 assert.equal(c.xp-before.xp,331);assert.equal(c.silver-before.silver,16);
 assert.equal(receipt.loot.filter(x=>x.type==='equipment').length,1);
 assert.deepEqual(c.bag.slice(0,before.bag.length),before.bag);
 for(const item of receipt.loot){
  const owned=[...c.bag,...c.gear.filter(Boolean)].filter(x=>x.id===item.id);
  assert.equal(owned.length,1,'normal combat unique item ID');
  assert.equal(quantity(owned[0]),quantity(item),'normal receipt quantities retained');
  assert.equal(c.run.foundItemIds.filter(x=>x===item.id).length,1,'normal receipt found ID');
 }
 assert.equal((Number(c.stats.items_found)||0)-before.count,receipt.loot.length);
}
// Do not silently delete, combine, or repair pre-existing ambiguous saved items.
// This patch prevents new duplicates, not retrospective inventory destruction.
{
 const {E,c}=fixture(.999);
 const legacy={id:'legacy-duplicate-fixture',type:'equipment',slot:'weapon',classId:'assassin',rarity:'Редкая',stats:{attack:3},quantity:1};
 c.bag.push(structuredClone(legacy),structuredClone(legacy));
 const before=snapshot(c),r=E.grantExpeditionReward(c.id,'cache');
 assert.equal(r.loot.length,0);assert.deepEqual(c.bag,before.bag);
 assert.deepEqual(c.run.foundItemIds,before.found);
}
console.log('Expedition reward conservation: treasure/cache exact one receipt/ID/quantity/stat, no-drop, normal combat and old inventory safety passed');
