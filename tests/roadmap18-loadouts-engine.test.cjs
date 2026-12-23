'use strict';
// Isolated RED fixtures. No actual player saves, network access or production edits.
const assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path');
const root=process.env.TOWERBOUND_REPO||process.cwd(),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const copy=x=>JSON.parse(JSON.stringify(x));
function fixture({constant=false}={}){let t=1700000000000;const E=createEngine(copy(config),{random:()=>.5,now:()=>constant?t:t++});E.createCharacter('Loadout QA','assassin');const c=E.state.characters[0];c.level=10;c.branch='poison';return{E,c}}
const item=(id,slot,fields={})=>({id,type:'equipment',slot,rarity:'Эпическая',classId:'assassin',branchId:'poison',name:id,stats:{attack:5},refine:3,installedGems:[{level:2,stoneType:{id:'qa-stone'}}],...fields});
const inventory=c=>copy([...c.gear.filter(Boolean),...c.bag].sort((a,b)=>String(a.id).localeCompare(String(b.id))));
const ready=(E,c,p)=>E.getEquipmentPresets(c.id).find(x=>x.id===p.id).ready;
function snapshot(c){return copy({bag:c.bag,gear:c.gear,hp:c.run.playerHp,deck:c.deck,hand:c.hand,discard:c.discard,exhaust:c.exhaustPile??[],run:c.run});}
function oneSlot(f,slot=0,gear=item('qa-item','weapon')){f.c.gear[slot]=gear;const p=f.E.saveEquipmentPreset(f.c.id,'Фарм');f.E.unequipItem(f.c.id,slot);return{p,gear:f.c.bag.find(x=>x.id===gear.id)}}
test('baseline two nine-slot sets use original item IDs, preserve locks/refine/gems, and return displaced gear once',()=>{
 const {E,c}=fixture(),slots=['weapon','chest','head','boots','hands','amulet','offhand','ring','belt'];
 const a=slots.map((s,i)=>item('a'+i,s,{locked:i===2})),b=slots.map((s,i)=>item('b'+i,s,{locked:i===3}));
 c.gear=a.slice();c.bag.push(...b);const before=inventory(c),p=E.saveEquipmentPreset(c.id,'Фарм');
 c.gear=b.slice();c.bag=c.bag.filter(x=>!b.includes(x));c.bag.push(...a);const q=E.saveEquipmentPreset(c.id,'Босс');
 assert.notEqual(p.id,q.id);assert.equal(p.slots.length,9);assert.equal(q.slots.length,9);
 for(let n=0;n<6;n++){const selected=n%2?p:q;E.applyEquipmentPreset(c.id,selected.id);assert.deepEqual(c.gear.map(x=>x.id),selected.slots);assert.deepEqual(inventory(c),before);assert.equal(new Set(inventory(c).map(x=>x.id)).size,before.length)}
 const oldDeck=copy(c.deck);E.deleteEquipmentPreset(c.id,p.id);assert.deepEqual(inventory(c),before);assert.deepEqual(c.deck,oldDeck);assert.ok(E.getEquipmentPresets(c.id).some(x=>x.id===q.id));
});
test('same name and branch normalizes spacing/case, keeps id and updates only preset references',()=>{
 const f=fixture(),{E,c}=f,{p}=oneSlot(f);c.gear[0]=item('replacement','weapon');const next=E.saveEquipmentPreset(c.id,'  фАРМ  ');assert.equal(next.id,p.id);assert.equal(next.slots[0],'replacement');assert.equal(E.getEquipmentPresets(c.id).length,1);assert.ok(c.bag.find(x=>x.id==='qa-item'));
});
test('RED stable unique IDs even when two saves occur at same timestamp/RNG',()=>{
 const {E,c}=fixture({constant:true});const a=E.saveEquipmentPreset(c.id,'Первый'),b=E.saveEquipmentPreset(c.id,'Второй');assert.notEqual(a.id,b.id);E.deleteEquipmentPreset(c.id,b.id);assert.deepEqual(E.getEquipmentPresets(c.id).map(x=>x.id),[a.id]);
});
test('RED preset equip binds actually transferred item exactly as ordinary equip',()=>{
 const f=fixture(),{E,c}=f,{p}=oneSlot(f,0,item('transferred','weapon',{stashOwner:'other-hero',transfers:1,bound:false,locked:true}));
 E.applyEquipmentPreset(c.id,p.id);assert.equal(c.gear[0].bound,true);assert.equal(c.gear[0].locked,true);assert.equal(c.gear[0].refine,3);
});
test('RED readiness agrees with apply for wrong/missing item, numeric slot and legacy wrong class alias; no changes if invalid',()=>{
 for(const field of [{slot:'head'},{slot:-5},{classId:undefined,class_id:'bishop'},{type:'healing_potion'},{legacyEquipment:true}]){
  const f=fixture(),{E,c}=f,{p,gear}=oneSlot(f);Object.assign(gear,field);const before=snapshot(c);
  assert.equal(ready(E,c,p)[0],false,JSON.stringify(field)+' readiness');assert.throws(()=>E.applyEquipmentPreset(c.id,p.id));assert.deepEqual(snapshot(c),before);
 }
 const f=fixture(),{E,c}=f,{p,gear}=oneSlot(f);c.bag=c.bag.filter(x=>x!==gear);assert.equal(ready(E,c,p)[0],false);const before=snapshot(c);assert.throws(()=>E.applyEquipmentPreset(c.id,p.id));assert.deepEqual(snapshot(c),before);
});
test('RED independent apply validation rejects wrong legacy class alias and out-of-range numeric slot',()=>{
 for(const field of [{classId:undefined,class_id:'bishop'},{slot:-5}]){const f=fixture(),{E,c}=f,{p,gear}=oneSlot(f);Object.assign(gear,field);const before=snapshot(c);assert.throws(()=>E.applyEquipmentPreset(c.id,p.id));assert.deepEqual(snapshot(c),before)}
});
test('RED applying existing preset requires level 10 and cannot mutate an active stage; inspect/saving still non-destructive',()=>{
 for(const condition of ['level','active']){const f=fixture(),{E,c}=f,{p}=oneSlot(f);if(condition==='level')c.level=9;else E.beginStage(c.id,1);const before=snapshot(c);assert.throws(()=>E.applyEquipmentPreset(c.id,p.id),condition==='level'?/10/:/бой|этап/i);assert.deepEqual(snapshot(c),before)}
});
test('blocked two-handed conflict is rejected atomically; duplicate target ID is never equipped twice',()=>{
 const {E,c}=fixture();const w=item('twohand','weapon',{twoHanded:true}),o=item('offhand','offhand');c.gear[0]=w;c.gear[6]=o;const p=E.saveEquipmentPreset(c.id,'Конфликт');c.gear[0]=null;c.gear[6]=null;c.bag.push(w,o);const before=snapshot(c);assert.throws(()=>E.applyEquipmentPreset(c.id,p.id),/Двуручное/);assert.deepEqual(snapshot(c),before);
 c.equipmentPresets[0].slots[6]=w.id;assert.throws(()=>E.applyEquipmentPreset(c.id,p.id));assert.deepEqual(snapshot(c),before);
});
test('RED corrupted duplicate inventory ID is rejected without discarding either record',()=>{
 const f=fixture(),{E,c}=f,{p,gear}=oneSlot(f);c.bag.push({...copy(gear),name:'conflicting duplicate',refine:9});const before=snapshot(c);assert.throws(()=>E.applyEquipmentPreset(c.id,p.id));assert.deepEqual(snapshot(c),before);
});

test('linked deck is validated by engine itself; foreign, curse, excessive copies and missing catalog fail atomically',()=>{
 const {E,c}=fixture();const defs={strike:{id:'strike',classId:'common',type:'attack'},defend:{id:'defend',classId:'common',type:'defense'},dash:{id:'dash',classId:'common',type:'skill'},bishop:{id:'bishop',classId:'bishop',type:'attack'},legacyBishop:{id:'legacyBishop',class_id:'bishop',type:'attack'},legacyOwn:{id:'legacyOwn',class_id:'assassin',type:'attack'},legacyCommon:{id:'legacyCommon',class_id:'common',type:'skill'},curse:{id:'curse',classId:'common',type:'curse'},rare:{id:'rare',classId:'assassin',type:'attack',rarity:'legendary'}};
 const base=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')];c.cardDecks={active:'a',equipped:'a',list:[{id:'a',cards:base.slice()},{id:'b',cards:base.slice()}]};
 c.gear[0]=item('qa-linked','weapon',{locked:true});assert.throws(()=>E.saveEquipmentPreset(c.id,'Без каталога',{deckId:'b'}),/Каталог/);E.configureLoadoutCardRules(defs,{assassin:base});E.state.account.unlockedCards.push('bishop','legacyBishop','legacyOwn','legacyCommon','curse','rare');assert.equal(E.validateSavedDeck(c.id,{cards:[...base.slice(0,-2),'legacyOwn','legacyCommon']}).valid,true);
 const preset=E.saveEquipmentPreset(c.id,'С колодой',{deckId:'b'});E.unequipItem(c.id,0);c.gear[0]=item('old','weapon');const deck=c.cardDecks.list[1];
 for(const ids of [[...base.slice(0,-1),'bishop'],[...base.slice(0,-1),'legacyBishop'],[...base.slice(0,-1),'curse'],[...base.slice(0,-2),'rare','rare'],[...base.slice(0,-1),'unknown']]){deck.cards=ids;const before=snapshot(c),selected=c.cardDecks.equipped;assert.equal(E.getEquipmentPresets(c.id)[0].canApply,false);assert.throws(()=>E.applyEquipmentPreset(c.id,preset.id));assert.deepEqual(snapshot(c),before);assert.equal(c.cardDecks.equipped,selected)}
 deck.cards=base.slice();const before=snapshot(c),next=c.cardDecks.equipped,preview=E.previewEquipmentOperation(c.id,{kind:'preset',presetId:preset.id});assert.ok(preview.ok,preview.error);assert.deepEqual(snapshot(c),before);assert.equal(c.cardDecks.equipped,next);assert.deepEqual(preview.costs,[]);E.applyEquipmentPreset(c.id,preset.id);assert.equal(c.gear[0].id,'qa-linked');assert.equal(c.cardDecks.equipped,'b');assert.equal(c.run.playerHp,preview.after.currentHp);assert.equal(E.maxHp(c),preview.after.maxHp);assert.equal(E.combatPower(c),preview.after.combatPower);assert.equal(c.gear[0].locked,true);assert.ok(c.bag.some(x=>x.id==='old'));
});
