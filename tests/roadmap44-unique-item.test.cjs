'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js'));
const dir=path.join(root,'configs/balance');
const balance=Object.fromEntries(fs.readdirSync(dir).filter(n=>n.endsWith('.json')).map(n=>[n.slice(0,-5),JSON.parse(fs.readFileSync(path.join(dir,n),'utf8'))]));
const slots=['weapon','chest','head','boots','hands','amulet','offhand','ring','belt'];
const effects={weapon:['specializationDamage',.06,'weapon'],chest:['damageReduction',.04,'armor'],amulet:['specializationPower',.08,'charm']};
let tick=Date.UTC(2026,11,23);
function make(classId='assassin',slot='weapon'){
 let rng=0.99999,rolls=0;
 const e=createEngine(balance,{now:()=>++tick,random:()=>{rolls++;return rng;}});
 const created=e.createCharacter('Unique QA',classId),c=e.state.characters.find(v=>v.id===created.id);
 c.level=10;c.branch=balance.classes.classes[classId].branches[0].id;
 c.bag=slots.filter(v=>v!==slot).map(v=>({id:'bag-'+v,type:'equipment',rarity:'Легендарная',classId,slot:v,stats:{attack:1},refine:0,sockets:[]}));
 c.gear=Array(9).fill(null);rng=.00001;rolls=0;
 return {e,c,rolls:()=>rolls};
}
function drop(classId,slot,type='boss'){
 const f=make(classId,slot),items=f.e.rollLoot(f.c,{type},150,false,false);
 assert.equal(items.length,1);assert.equal(items[0].rarity,'Легендарная');assert.equal(items[0].slot,slot);
 return {...f,item:items[0]};
}
test('all 21 real catalog properties can be reached from existing eligible boss drop slots',()=>{
 for(const classId of Object.keys(balance.classes.classes))for(const [slot,[key,value,suffix]] of Object.entries(effects)){
  const {item}=drop(classId,slot),spec=balance.classes.classes[classId].unique_items.find(entry=>entry.id===classId+'.unique.'+suffix);
  assert.equal(item.uniqueId,spec.id,classId+' '+slot);
  assert.equal(item.name,spec.name);
  assert.deepEqual(item.uniqueEffects,{[key]:value});
  assert.equal(item.bossLoot,true);assert.equal(item.equipmentVersion,3);
  assert.ok(item.itemLevel>0&&item.cardId&&item.setId);
 }
});
test('existing nonboss and noncatalog slots remain ordinary, same roll count and scaled stats',()=>{
 for(const classId of Object.keys(balance.classes.classes)){
  const boss=drop(classId,'weapon'),elite=drop(classId,'weapon','elite'),other=drop(classId,'head');
  assert.equal(elite.item.uniqueId??null,null);assert.equal(other.item.uniqueId??null,null);
  assert.equal(elite.item.uniqueEffects??null,null);assert.equal(other.item.uniqueEffects??null,null);
  assert.deepEqual(boss.item.stats,elite.item.stats,'property must not override level-scaled stats');
  assert.equal(boss.rolls(),elite.rolls(),'no extra RNG consumption');
 }
});
test('real property applies only while equipped, exact preview and reload preserve identity',()=>{
 for(const [slot,[key,value]] of Object.entries(effects)){
  const {e,c,item}=drop('assassin',slot);const before=e.getCombatStats(c);
  assert.equal(before.uniqueItemEffects[key],0,'bag not effective');
  const preview=e.previewEquipmentOperation(c.id,{kind:'equip',itemId:item.id});
  assert.equal(preview.ok,true,'actual comparison available');
  assert.equal(preview.before.combatStats.uniqueItemEffects[key],0);
  assert.equal(preview.after.combatStats.uniqueItemEffects[key],value);
  e.equipItem(c.id,item.id);const after=e.getCombatStats(c);
  assert.equal(after.uniqueItemEffects[key],value);
  assert.equal(after[key]-before[key]>0,true);
  assert.equal(preview.after.combatStats[key],after[key],'real result equals equip preview');
  const loaded=createEngine(balance,{now:()=>++tick,random:()=>.99999,state:JSON.parse(JSON.stringify(e.state))}),restored=loaded.state.characters[0];
  assert.equal(restored.gear[slots.indexOf(slot)].uniqueId,item.uniqueId);
  assert.equal(loaded.getCombatStats(restored).uniqueItemEffects[key],value);
  e.unequipItem(c.id,slot);assert.equal(e.getCombatStats(c).uniqueItemEffects[key],0);
 }
});
test('canonical catalog descriptor is explicit, read-only and refuses counterfeit IDs/mismatched slots',()=>{
 const {e,c,item}=drop('assassin','weapon'),before=JSON.stringify(e.state);
 assert.equal(typeof e.getUniqueEquipmentProperty,'function');
 const property=e.getUniqueEquipmentProperty(item);
 assert.equal(property.effect,'specializationDamage');assert.equal(property.amount,.06);
 assert.ok(property.label&&property.description);assert.equal(JSON.stringify(e.state),before);
 assert.equal(e.getUniqueEquipmentProperty({...item,uniqueId:'not-real',uniqueEffects:{specializationDamage:999}}),null);
 assert.equal(e.getUniqueEquipmentProperty({...item,slot:'head'}),null);
 assert.equal(e.getUniqueEquipmentProperty({...item,classId:'bishop'}),null);
});
test('existing #17 boss protection, slots and ownership unaffected',()=>{
 const {e,c,item}=drop('assassin','weapon');
 const before=JSON.stringify(e.state);assert.equal(e.canSalvageItem(c.id,item.id).allowed,false);
 assert.deepEqual(e.salvageGrayItems(c.id,{automatic:true,maxItemLevel:250}),{count:0,materials:0});
 assert.equal(JSON.stringify(e.state),before);
 e.equipItem(c.id,item.id);assert.equal(e.protectionForItem(c.id,item.id).boss,true);
 assert.equal(e.protectionForItem(c.id,item.id).autoProtected,true);
 assert.equal(e.protectionForItem(c.id,item.id).autoPinned,true,'unique property should not be accidentally displaced');
});
test('canonical values cannot be amplified by arbitrary serialized effects; foreign or wrong-slot gear is ineffective',()=>{
 const {e,c,item}=drop('assassin','weapon');
 const altered={...item,uniqueEffects:{specializationDamage:999,damageReduction:1}};
 c.gear[0]=altered;
 assert.equal(e.getCombatStats(c).uniqueItemEffects.specializationDamage,.06);
 assert.equal(e.getCombatStats(c).uniqueItemEffects.damageReduction,0);
 c.gear[0]={...altered,classId:'bishop'};
 assert.equal(e.getCombatStats(c).uniqueItemEffects.specializationDamage,0);
 c.gear[0]={...altered,slot:'head'};
 assert.equal(e.getCombatStats(c).uniqueItemEffects.specializationDamage,0);
 c.gear[0]=null;
});
test('auto-equip preserves worn relic ID and metadata; explicit swaps remain possible',()=>{
 const {e,c,item}=drop('assassin','weapon');
 e.equipItem(c.id,item.id);const stronger={id:'stronger',type:'equipment',rarity:'Богоподобная',slot:'weapon',classId:'assassin',stats:{attack:99999},refine:0,sockets:[]};
 c.bag.push(stronger);
 e.equipBest(c.id);assert.equal(c.gear[0].id,item.id);
 e.equipItem(c.id,stronger.id);assert.equal(c.gear[0].id,stronger.id);
 const stored=c.bag.find(i=>i.id===item.id);assert.equal(stored.uniqueId,item.uniqueId);
 assert.equal(e.canSalvageItem(c.id,item.id).allowed,false);
});
