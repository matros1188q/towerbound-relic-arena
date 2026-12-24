'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {createEngine}=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
test('preview retains existing real legendary level-171 boots when the live cloud character has no equipment migration marker',()=>{
 const e=createEngine(balance,{random:()=>0,now:()=>1700000000000});e.createCharacter('QA','assassin');
 const c=e.state.characters[0];c.level=171;c.branch='poison';
 const boots={id:'qa-boots',name:'Ботинки',type:'equipment',slot:'boots',classId:'assassin',rarity:'Легендарная',itemLevel:171,stats:{health:383,defense:59},refine:0,socketsAvailable:1,installedGems:[]};
 c.gear[3]=boots;c.bag.push({id:'qa-refine',type:'refine_stone',quantity:2},{id:'qa-chisel',type:'chisel',quantity:1});
 // Simulates the already-loaded live state (not a migration replay). Earlier
 // preview rebuilding silently removed these visible boots during the clone.
 delete c.equipmentSystemVersion;
 const before=JSON.stringify(e.state),p=e.previewEquipmentOperation(c.id,{kind:'refine',itemId:boots.id});
 assert.equal(p.ok,true,p.error);assert.equal(p.chance,1);assert.equal(p.success.result.refine,1);
 assert.deepEqual(p.success.costs,[{id:'qa-refine',type:'refine_stone',quantity:1}]);
 const unslot=e.previewEquipmentOperation(c.id,{kind:'unequip',slot:3});assert.equal(unslot.ok,true,unslot.error);assert.ok(unslot.after.maxHp<unslot.before.maxHp);
 const socket=e.previewEquipmentOperation(c.id,{kind:'socket',itemId:boots.id});assert.equal(socket.ok,true,socket.error);
 assert.equal(JSON.stringify(e.state),before,'all predictions are read-only even with missing metadata');
 const actual=e.refine(c.id,boots.id);assert.deepEqual(actual,p.success.result);
 assert.equal(c.gear[3].id,boots.id);assert.equal(c.bag.find(x=>x.id==='qa-refine').quantity,1);
 assert.equal(c.equipmentSystemVersion,undefined,'never silently changes the live migration marker');
});
