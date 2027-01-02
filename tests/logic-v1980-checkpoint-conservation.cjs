'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createEngine}=require('../rpg-rework-v2.js');
const root=path.resolve(__dirname,'..'),balance=Object.fromEntries(fs.readdirSync(path.join(root,'configs/balance')).filter(x=>x.endsWith('.json')).map(x=>[x.slice(0,-5),JSON.parse(fs.readFileSync(path.join(root,'configs/balance',x),'utf8'))]));
let now=Date.UTC(2027,0,2,12),seed=0,forced=null;
const opts=()=>({now:()=>++now,random:()=>forced===null?((seed++*.61803398875)%1):forced});
let engine=createEngine(balance,opts());
const a=engine.createCharacter('Checkpoint owner A','assassin').id,b=engine.createCharacter('Checkpoint owner B','bishop').id;
let h=id=>engine.state.characters.find(c=>c.id===id);
function checkpoint(id){
 engine.setDifficulty(id,'easy');
 const c=h(id);c.level=25;c.progress.highestEver=9;c.progress.currentStage=10;c.silver=1000;
 engine.beginStage(id,10);
 let count=0;while(h(id).run.stage&&count<16){
  const stage=h(id).run.stage,idx=stage.mobs.findIndex((_,i)=>!stage.killedIndices.includes(i));
  assert(idx>=0);engine.finishEnemy(id,{targetIndex:idx});count++;
 }
 assert(count>0&&count<16);assert.equal(h(id).progress.currentStage,11);assert.equal(h(id).run.snapshot.stage,11);
 const offer=engine.getBossRelicOffer(id);if(offer?.available?.length)engine.claimRelic(id,offer.available[0],offer.id);else if(offer)engine.dismissUnavailableBossRelicOffer(id,offer.id);
 assert.equal(h(id).run.snapshot.silver,h(id).silver);console.log('CHECKPOINT',JSON.stringify({id,count,silver:h(id).silver,stage:h(id).run.snapshot.stage}));
}
function roundtrip(){const source=engine.saveSnapshot();engine=createEngine(balance,{...opts(),state:JSON.parse(JSON.stringify(source))});const normalized=engine.saveSnapshot();for(const snap of [source,normalized])for(const hero of snap.characters)delete hero.run.foundItemIds;assert.deepEqual(normalized,source,'canonical durable values exact; found item index is derived during hydration');}
function death(id){const c=h(id);assert.equal(c.progress.currentStage,11);engine.beginStage(id,11);h(id).run.playerHp=0;h(id).run.rebirthOffer=true;engine.confirmDeath(id,1);assert.equal(h(id).progress.currentStage,11);assert.equal(h(id).lastDeath.checkpointRestored,true);}
function count(id,type){return h(id).bag.filter(x=>x.type===type).reduce((a,x)=>a+Number(x.quantity||1),0)}
function total(){return h(a).silver+h(b).silver+engine.state.bank.silver}
checkpoint(a);checkpoint(b);
// Canonical constructor fills default unlockedCards arrays omitted by newly created heroes.
engine=createEngine(balance,{...opts(),state:engine.saveSnapshot()});
const purchaseBefore=h(a).silver,antidotes=count(a,'antidote'),price=balance.economy.silver_store.antidote;
engine.purchase(a,'silver','antidote');const purchased={silver:h(a).silver,checkpoint:h(a).run.snapshot.silver,count:count(a,'antidote')};assert.equal(purchased.silver,purchaseBefore-price);assert.equal(purchased.count,antidotes+1);
roundtrip();death(a);
const purchaseAfter={silver:h(a).silver,checkpoint:h(a).run.snapshot.silver,count:count(a,'antidote')};
console.log('CHECKPOINT_PURCHASE',JSON.stringify({purchaseBefore,price,purchased,purchaseAfter}));
const totalBefore=total(),donor=h(a).silver,receiver=h(b).silver,bank=engine.state.bank.silver,amount=10;
const transfer=engine.transferSilver(a,b,amount),afterTransfer={a:h(a).silver,b:h(b).silver,bank:engine.state.bank.silver,checkpointA:h(a).run.snapshot.silver,checkpointB:h(b).run.snapshot.silver,total:total()};
assert.equal(afterTransfer.a,donor-amount);assert.equal(afterTransfer.b,receiver+transfer.received);assert.equal(afterTransfer.bank,bank+transfer.fee);assert.equal(afterTransfer.total,totalBefore);
roundtrip();death(a);const afterDonorDeath={a:h(a).silver,b:h(b).silver,bank:engine.state.bank.silver,total:total()};death(b);
const afterDeaths={a:h(a).silver,b:h(b).silver,bank:engine.state.bank.silver,total:total()};
console.log('CHECKPOINT_TRANSFER',JSON.stringify({totalBefore,transfer,afterTransfer,afterDonorDeath,afterDeaths}));
const chestBefore={silver:h(a).silver,wallet:300};engine.state.account.diamonds=300;forced=.8;
const chest=engine.openFamiliarChest(a);forced=null;
assert.equal(chest.reward.kind,'silver');assert.equal(h(a).silver,chestBefore.silver+chest.reward.amount);assert.equal(engine.state.account.diamonds,200);
const chestPaid={silver:h(a).silver,checkpoint:h(a).run.snapshot.silver,wallet:200,receipt:chest.id};
roundtrip();death(a);
const chestAfter={silver:h(a).silver,checkpoint:h(a).run.snapshot.silver,wallet:engine.state.account.diamonds,receipt:engine.state.account.familiarChest.last.id};
console.log('CHECKPOINT_PAID_CHEST',JSON.stringify({chestBefore,prize:chest.reward.amount,chestPaid,chestAfter}));
const dailyBefore=h(b).silver;forced=.1;const daily=engine.claimDailyChest(b);forced=null;
assert.equal(daily.type,'silver');assert.equal(h(b).silver,dailyBefore+daily.amount);
const dailyPaid={silver:h(b).silver,checkpoint:h(b).run.snapshot.silver};roundtrip();death(b);
const dailyAfter={silver:h(b).silver,checkpoint:h(b).run.snapshot.silver,claim:engine.dailyChestSnapshot(b).available};
console.log('CHECKPOINT_DAILY',JSON.stringify({dailyBefore,prize:daily.amount,dailyPaid,dailyAfter}));
assert.equal(purchaseAfter.silver,purchased.silver,'durable shop debit must not be refunded by a death while purchased item persists');
assert.equal(purchaseAfter.count,purchased.count,'purchased item survives ordinary checkpoint');
assert.equal(afterDonorDeath.total,totalBefore,'donor checkpoint death must not duplicate transfer silver');assert.equal(afterDeaths.total,totalBefore,'donor/receiver death must not mint or destroy shared transfer silver');
assert.equal(afterDeaths.a,afterTransfer.a);assert.equal(afterDeaths.b,afterTransfer.b);
assert.deepEqual(chestAfter,{silver:chestPaid.silver,checkpoint:chestPaid.silver,wallet:200,receipt:chestPaid.receipt},'paid chest reward cannot vanish while debit/receipt persist');assert.equal(dailyAfter.silver,dailyPaid.silver,'daily reward cannot vanish while claim cooldown persists');assert.equal(dailyAfter.claim,false);console.log('CHECKPOINT_PERSISTENCE_PASS');
