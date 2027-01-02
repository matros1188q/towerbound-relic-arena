'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createEngine}=require('../rpg-rework-v2.js');const root=path.resolve(__dirname,'..'),balance=Object.fromEntries(fs.readdirSync(path.join(root,'configs/balance')).filter(x=>x.endsWith('.json')).map(x=>[x.slice(0,-5),JSON.parse(fs.readFileSync(path.join(root,'configs/balance',x),'utf8'))]));
let now=Date.UTC(2027,0,2,12),seed=0,forced=null;const opts=()=>({now:()=>++now,random:()=>forced===null?((seed++*.61803398875)%1):forced});
let e=createEngine(balance,opts());const ids=['Alpha','Beta','Gamma','Delta','Epsilon','Zeta'].map(n=>e.createCharacter(n,'assassin').id),h=id=>e.state.characters.find(c=>c.id===id);
for(const id of ids){h(id).silver=10000;h(id).level=30}
e.state.account.diamonds=300;e.state.account.pvpPoints=100000;
e=createEngine(balance,{...opts(),state:e.saveSnapshot()});
const coreCount=id=>h(id).bag.filter(x=>x.type==='craft_material').reduce((n,x)=>n+Number(x.quantity||1),0);
const globalLayout=()=>[...e.state.stash,...e.state.characters.flatMap(c=>[...c.bag,...c.gear.filter(Boolean)])].filter(Boolean).map(x=>x.id);
function unique(){const list=globalLayout();assert.equal(new Set(list).size,list.length,'every live inventory item ID is unique account-wide')}
function roundtrip(){const state=e.saveSnapshot();e=createEngine(balance,{...opts(),state:JSON.parse(JSON.stringify(state))});assert.deepEqual(e.saveSnapshot(),state,'canonical durable operation roundtrip exact');unique()}
function noWrite(fn,re){const state=e.saveSnapshot();assert.throws(fn,re);assert.deepEqual(e.saveSnapshot(),state,'rejected operation is atomic and cost-free')}
const [a,b,c]=ids;
const price=balance.economy.silver_store.heal_25,limit=balance.healing.potion_stack_limit+(h(a).potionCapacityBonus||0);
let count=()=>h(a).bag.find(x=>x.type==='healing_potion'&&x.healFraction===.25)?.quantity||0;
const start=h(a).silver,initial=count();while(count()<limit)e.purchase(a,'silver','heal_25');
assert.equal(h(a).silver,start-price*(limit-initial));assert.equal(count(),limit);noWrite(()=>e.purchase(a,'silver','heal_25'),/заполнена/i);noWrite(()=>e.purchase(a,'silver','unknown'),/неизвестный/i);roundtrip();
const originalTotal=()=>e.state.characters.reduce((n,h)=>n+h.silver,0)+e.state.bank.silver;
const total=originalTotal();let receipts=0;for(let day=0;day<5;day++){
 for(let i=0;i<ids.length;i++){const source=ids[i],target=ids[(i+day+1)%ids.length];if(source===target)continue;const donor=h(source).silver,receiver=h(target).silver,bank=e.state.bank.silver,amount=11+i+day;
 const receipt=e.transferSilver(source,target,amount);assert.equal(receipt.fee,Math.ceil(amount*balance.economy.bank_fee));assert.equal(h(source).silver,donor-amount);assert.equal(h(target).silver,receiver+receipt.received);assert.equal(e.state.bank.silver,bank+receipt.fee);assert.equal(originalTotal(),total);receipts++;}
 roundtrip();now+=86400000;
}
noWrite(()=>e.transferSilver(a,a,1),/тому же/i);noWrite(()=>e.transferSilver(a,b,0),/сумма/i);
forced=0;const transferred=e.rollLoot(h(a),{type:'normal'},80,true,false)[0];forced=null;assert(transferred&&['Эпическая','Легендарная','Богоподобная'].includes(transferred.rarity),'real generated transferable rarity');assert.equal(transferred.bossLoot,false);
const itemId=transferred.id;unique();e.stashDeposit(a,itemId);assert.equal(h(a).bag.some(x=>x.id===itemId),false);assert.equal(e.state.stash.filter(x=>x.id===itemId).length,1);roundtrip();
e.stashWithdraw(b,itemId);assert.equal(h(b).bag.filter(x=>x.id===itemId).length,1);noWrite(()=>e.stashWithdraw(c,itemId),/не найден/i);roundtrip();
e.stashDeposit(b,itemId);noWrite(()=>e.stashWithdraw(c,itemId),/сегодня/i);roundtrip();now+=86400000;
e.stashWithdraw(a,itemId);assert.equal(h(a).bag.filter(x=>x.id===itemId).length,1);e.equipItem(a,itemId);assert.equal(h(a).gear.find(x=>x?.id===itemId).bound,true);let equipped=h(a).gear.findIndex(x=>x?.id===itemId);e.unequipItem(a,equipped);noWrite(()=>e.stashDeposit(a,itemId),/Привязанные/i);roundtrip();
forced=0;const gray=e.rollLoot(h(c),{type:'normal'},1,true,false)[0];forced=null;assert.equal(gray.rarity,'Обычная');const grayId=gray.id,cores=coreCount(c),salvaged=h(c).stats.items_salvaged||0;e.setItemLock(c,grayId,true);noWrite(()=>e.salvageItem(c,grayId),/защищён/i);e.setItemLock(c,grayId,false);const receipt=e.salvageItem(c,grayId);assert.equal(receipt.quantity,balance.materials.salvage[gray.rarity]);assert.equal(coreCount(c),cores+receipt.quantity);assert.equal(h(c).stats.items_salvaged,salvaged+1);assert(!globalLayout().includes(grayId));noWrite(()=>e.salvageItem(c,grayId),/только экипировку/i);roundtrip();
const otherClass=balance.pvp_store.items.find(x=>x.kind==='character_item'&&x.classId!=='assassin');if(otherClass)noWrite(()=>e.purchasePvpItem(a,otherClass.id),/другого класса/i);
const cosmetic=balance.pvp_store.items.find(x=>x.kind==='cosmetic');if(cosmetic){const before=e.state.account.pvpPoints;e.purchasePvpItem(a,cosmetic.id);assert.equal(e.state.account.pvpPoints,before-cosmetic.price);noWrite(()=>e.purchasePvpItem(b,cosmetic.id),/уже открыт/i);}
roundtrip();
console.log('INVENTORY_CONSERVATION_PASS',JSON.stringify({heroes:ids.length,transfers:receipts,potion:{initial,limit,price},stash:{itemId,rarity:transferred.rarity,transferAfterDay:true,bound:true},salvage:{id:grayId,quantity:receipt.quantity},total,liveIds:globalLayout().length}));
