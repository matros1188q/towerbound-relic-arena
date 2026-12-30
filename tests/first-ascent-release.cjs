const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {firstAscentCue}=require('../aaa-onboarding.js');
const hero=(highestEver,currentStage)=>({progress:{highestEver,currentStage}});
assert.deepEqual(firstAscentCue(hero(0,1)),{target:5,label:'ХРАНИТЕЛЬ · ЭТАЖ 5',title:'Победи первого хранителя на 5-м этаже. Пройдено этажей: 0 из 5.'});
for(const [highest,floor,target] of [[4,5,5],[2,1,5],[5,6,10],[9,10,10],[10,11,null],[250,1,null],[0,10,null],[-1,1,null],[NaN,1,null],[null,1,null],['0',1,null],[false,1,null]]){
 assert.equal(firstAscentCue(hero(highest,floor))?.target??null,target);
}
assert.equal(firstAscentCue({}),null);
assert.equal(firstAscentCue(hero(0,1),true).label,'GUARDIAN · FLOOR 5');
assert.equal(firstAscentCue(hero(5,4),true).label,'CHECKPOINT · FLOOR 10');
const source=fs.readFileSync(path.resolve(__dirname,'../rpg-rework-ui.js'),'utf8');
const fn=source.slice(source.indexOf(' function itemDisplayName(item){'),source.indexOf(' function itemBagTitle(item){'));
assert.ok(fn.startsWith(' function itemDisplayName'));
const impl=Function('SHOP_ITEM_DETAILS','healingPotionName','itemTypeName',fn+'\nreturn itemDisplayName;')({},()=> 'Зелье лечения',type=>type==='equipment'?'Экипировка':'Предмет');
assert.equal(impl({name:'Обычный · Убийца · Оружие',rarity:'Обычная',type:'equipment'}),'Убийца · Оружие');
assert.equal(impl({name:'Редкая • Епископ · Шлем',rarity:'Редкая',type:'equipment'}),'Епископ · Шлем');
assert.equal(impl({name:'Легендарный Меч · weapon',rarity:'Легендарная',type:'equipment'}),'Меч');
assert.equal(impl({name:'Древний клинок',type:'equipment'}),'Древний клинок');
assert.equal(impl({type:'healing_potion'}),'Зелье лечения');
console.log('PASS first ascent cue and item display name (21 assertions)');
