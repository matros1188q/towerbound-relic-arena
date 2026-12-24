'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const root=process.env.TB_TEST_ROOT||process.cwd();
const {createEngine}=require(path.join(root,'rpg-rework-v2.js'));
const config=require(path.join(root,'configs/balance/bundle.json')).configs;
function fixture(){const E=createEngine(structuredClone(config),{random:()=>.3,now:()=>1700000000000});E.createCharacter('Chest fixture','assassin');return {E,c:E.state.characters[0]};}
const count=(bag,t)=>bag.filter(x=>x.type===t).reduce((sum,x)=>sum+(x.quantity??1),0);
const preserve=(E,fn)=>{const before=E.saveSnapshot();assert.throws(fn);assert.deepEqual(E.saveSnapshot(),before);};
const secret={id:'secret1',type:'treasure_cache',name:'Сундук тайной комнаты',rarity:'Эпическая',quantity:2};
{
 const {E,c}=fixture();c.bag.push({...secret},{id:'cores',type:'craft_material',quantity:998},{id:'other',type:'treasure_chest',quantity:1});
 const silver=c.silver,diamonds=E.state.account.diamonds,gear=structuredClone(c.gear);
 const receipt=E.openInventoryChest(c.id,secret.id);
 assert.equal(receipt.kind,'secret');assert.equal(receipt.silver,0);assert.equal(receipt.remaining,1);assert.deepEqual(receipt.rewards,[{type:'craft_material',quantity:12},{type:'refine_stone',quantity:2},{type:'chisel',quantity:1}]);
 assert.equal(c.bag.find(x=>x.id===secret.id).quantity,1);assert.deepEqual(c.bag.filter(x=>x.type==='craft_material').map(x=>x.quantity),[1000,10]);
 assert.equal(c.silver,silver);assert.equal(E.state.account.diamonds,diamonds);assert.deepEqual(c.gear,gear);
 assert.equal(c.bag.find(x=>x.id==='other').quantity,1);
 E.openInventoryChest(c.id,secret.id);assert(!c.bag.some(x=>x.id===secret.id));assert.equal(count(c.bag,'refine_stone'),4);assert.equal(count(c.bag,'chisel'),2);
 preserve(E,()=>E.openInventoryChest(c.id,secret.id));
 E.openInventoryChest(c.id,'other');assert.equal(c.silver,silver+100);assert.equal(count(c.bag,'craft_material'),998+24+6);
}
for(const type of ['secret_chest','secret_room_chest','secret_cache','treasure_cache','treasure_chest']){
 const {E,c}=fixture();c.bag.push({id:'test',type});assert.equal(E.openInventoryChest(c.id,'test').kind,type.startsWith('secret')?'secret':'treasure');assert(!c.bag.some(x=>x.id==='test'));
}
{
 const {E,c}=fixture();
 c.bag.push({id:'locked',type:'secret_chest',locked:true},{id:'zero',type:'secret_chest',quantity:0},{id:'bad',type:'secret_chest',quantity:1.5},{id:'other',type:'stone_cache'},{id:'max',type:'craft_material',quantity:1000},{id:'lockcore',type:'craft_material',quantity:1,locked:true},{id:'good',type:'secret_chest'});
 for(const key of ['', 'locked','zero','bad','other','missing'])preserve(E,()=>E.openInventoryChest(c.id,key));
 for(let i=0;i<300;i++)c.bag.push({id:'full-'+i,type:'unknown'});
 E.openInventoryChest(c.id,'good');assert.equal(c.bag.find(x=>x.id==='lockcore').quantity,1);assert.equal(c.bag.find(x=>x.id==='max').quantity,1000);assert.equal(count(c.bag,'craft_material'),1013);
 assert.equal(c.bag.filter(x=>x.type==='unknown').length,300);
}
{
 const {E,c}=fixture();c.bag.push({id:'dup',type:'secret_chest'},{id:'dup',type:'secret_chest'});preserve(E,()=>E.openInventoryChest(c.id,'dup'));
}
{
 const {E,c}=fixture();c.level=30;c.bag.push({id:'old',type:'epic_chest'},{id:'selected',type:'epic_chest',quantity:2});
 const receipt=E.openInventoryChest(c.id,'selected');assert.equal(receipt.kind,'epic');assert.equal(receipt.remaining,1);assert.equal(receipt.rewards[0].name,'Реликвия Бездонной короны');assert.equal(receipt.rewards[0].rarity,'Эпическая');assert.equal(receipt.rewards[0].itemLevel,30);assert.equal(receipt.rewards[0].stats.attack,72);assert.equal(c.bag.find(x=>x.id==='old').type,'epic_chest');assert.equal(c.bag.find(x=>x.id==='selected').quantity,1);assert(c.bag.some(x=>x.id===receipt.rewards[0].id));assert.equal(E.state.account.discoveryBook.items['epic_chest:'+receipt.rewards[0].slot].source,'epic_chest');
}
console.log('Inventory chest opening and reward conservation PASS');
