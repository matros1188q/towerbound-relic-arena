const assert=require('node:assert/strict'),fs=require('node:fs');
const A=require('../living-tower-adventures.js'),core=require('../rpg-rework-v2.js'),balance=require('../configs/balance/bundle.json').configs;
const copy=x=>JSON.parse(JSON.stringify(x));
let e=core.createEngine(balance);
e.createCharacter('Мастер','assassin');
let c=e.state.characters[0];
for(let i=0;i<5;i++)c.bag.push({type:'equipment',slot:0,id:'epic'+i,name:'Нож',rarity:'Эпическая',classId:c.classId,stats:{attack:20},locked:i===4});
const items=e.legendaryWorkshopInputs(c.id);
assert.equal(items.length,4);
const forge=plan=>e.forgeLegendaryWorkshop(c.id,plan);
assert.throws(()=>forge(items.map(()=>items[0])));
c.bag.find(x=>x.id==='epic1').locked=true;
assert.throws(()=>forge(items));assert.equal(e.legendaryWorkshopInputs(c.id).length,3);
c.bag.find(x=>x.id==='epic1').locked=false;
assert.equal(forge(items).stats.attack,25);assert.throws(()=>forge(items));
assert(c.bag.find(x=>x.id==='epic4').locked);
function room(seed,type){
 const m={seed,stage:21,currentNodeId:'r',living:{world:'real',path:['start','r']},nodes:[{id:'r',type,status:'current',next:[]}]};A.ensure(m);return m;
}
for(const cls of ['assassin','bishop','duelist','elemental','destroyer','shaman','dragonkin']){
 let hero={classId:cls};
 for(const path of ['challenge','mercy']){
  const ctx={classId:cls,features:['memory'],memory:hero.progression?.lyraMemories[cls]};
  const m=Array.from({length:60},(_,i)=>room(i,'rest')).find(m=>A.offer(m,'r',ctx)?.kind==='memory');
  assert(m);const take=()=>A.resolve(m,'r','adv:memory-'+path,ctx,x=>A.acceptMemory(hero,m,x.memory));
  assert(take().ok);assert(!take().ok);assert(!A.memoryTrial(hero,m));
  hero=copy(hero);m.stage++;
  const trial=A.memoryTrial(hero,m);
  assert.equal(trial.block,path==='challenge'?0:6);
  m.completed=true;assert(!A.finishMemory(hero,m));
  m.living.memoryDuel=cls+'-'+path;
  assert(A.finishMemory(hero,m).includes('Достижение'));assert(!A.finishMemory(hero,m));
 }
 assert.equal(A.memoryView(hero).scenes.length,2);
}
assert(A.acceptMemory(c,room(7,'rest'),'challenge'));
e=core.createEngine(balance,{state:copy(e.state)});
assert.equal(A.memoryView(e.state.characters[0]).pending.floor,22);
assert(e.state.characters[0].bag.some(x=>x.id==='epic0'&&x.rarity==='Легендарная'));
const vendors=new Set(),ctx={features:['caravan'],hp:50,maxHp:100,silver:100};
for(let i=0;i<120;i++){
 const m=room(i,'merchant'),o=A.offer(m,'r',ctx);if(o?.kind!=='caravan')continue;
 vendors.add(o.title);
 for(const a of o.choices){
  if(a.cost)assert(!A.resolve(copy(m),'r',a.id,{...ctx,silver:0},()=>true).ok);
  assert(A.resolve(copy(m),'r',a.id,ctx,()=>true).ok);
 }
}
assert.equal(vendors.size,2);
console.log('OK · forge safety, reload, 14 scenes, merchant choices');
