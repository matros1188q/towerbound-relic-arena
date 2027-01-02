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
function checkpointExceptSilver(id){const cp=JSON.parse(JSON.stringify(h(id).run.snapshot));delete cp.silver;return cp;}
function count(id,type){return h(id).bag.filter(x=>x.type===type).reduce((a,x)=>a+Number(x.quantity||1),0)}
function total(){return h(a).silver+h(b).silver+engine.state.bank.silver}
checkpoint(a);checkpoint(b);
// Canonical constructor fills default unlockedCards arrays omitted by newly created heroes.
engine=createEngine(balance,{...opts(),state:engine.saveSnapshot()});
const purchaseBefore=h(a).silver,antidotes=count(a,'antidote'),price=balance.economy.silver_store.antidote;
const nonSilverBefore=checkpointExceptSilver(a);engine.purchase(a,'silver','antidote');assert.deepEqual(checkpointExceptSilver(a),nonSilverBefore,'shop never copies gear, relics, deck, health or stage');const purchased={silver:h(a).silver,checkpoint:h(a).run.snapshot.silver,count:count(a,'antidote')};assert.equal(purchased.silver,purchaseBefore-price);assert.equal(purchased.count,antidotes+1);
roundtrip();death(a);
const purchaseAfter={silver:h(a).silver,checkpoint:h(a).run.snapshot.silver,count:count(a,'antidote')};
console.log('CHECKPOINT_PURCHASE',JSON.stringify({purchaseBefore,price,purchased,purchaseAfter}));
const totalBefore=total(),donor=h(a).silver,receiver=h(b).silver,bank=engine.state.bank.silver,amount=10;
const nonSilverA=checkpointExceptSilver(a),nonSilverB=checkpointExceptSilver(b);const transfer=engine.transferSilver(a,b,amount);assert.deepEqual(checkpointExceptSilver(a),nonSilverA);assert.deepEqual(checkpointExceptSilver(b),nonSilverB);const afterTransfer={a:h(a).silver,b:h(b).silver,bank:engine.state.bank.silver,checkpointA:h(a).run.snapshot.silver,checkpointB:h(b).run.snapshot.silver,total:total()};
assert.equal(afterTransfer.a,donor-amount);assert.equal(afterTransfer.b,receiver+transfer.received);assert.equal(afterTransfer.bank,bank+transfer.fee);assert.equal(afterTransfer.total,totalBefore);
roundtrip();death(a);const afterDonorDeath={a:h(a).silver,b:h(b).silver,bank:engine.state.bank.silver,total:total()};death(b);
const afterDeaths={a:h(a).silver,b:h(b).silver,bank:engine.state.bank.silver,total:total()};
console.log('CHECKPOINT_TRANSFER',JSON.stringify({totalBefore,transfer,afterTransfer,afterDonorDeath,afterDeaths}));
const chestBefore={silver:h(a).silver,wallet:300};engine.state.account.diamonds=300;forced=.8;
const chestCheckpoint=checkpointExceptSilver(a);const chest=engine.openFamiliarChest(a);forced=null;assert.deepEqual(checkpointExceptSilver(a),chestCheckpoint);
assert.equal(chest.reward.kind,'silver');assert.equal(h(a).silver,chestBefore.silver+chest.reward.amount);assert.equal(engine.state.account.diamonds,200);
const chestPaid={silver:h(a).silver,checkpoint:h(a).run.snapshot.silver,wallet:200,receipt:chest.id};
roundtrip();death(a);
const chestAfter={silver:h(a).silver,checkpoint:h(a).run.snapshot.silver,wallet:engine.state.account.diamonds,receipt:engine.state.account.familiarChest.last.id};
console.log('CHECKPOINT_PAID_CHEST',JSON.stringify({chestBefore,prize:chest.reward.amount,chestPaid,chestAfter}));
const dailyBefore=h(b).silver;forced=.1;const dailyCheckpoint=checkpointExceptSilver(b);const daily=engine.claimDailyChest(b);forced=null;assert.deepEqual(checkpointExceptSilver(b),dailyCheckpoint);
assert.equal(daily.type,'silver');assert.equal(h(b).silver,dailyBefore+daily.amount);
const dailyPaid={silver:h(b).silver,checkpoint:h(b).run.snapshot.silver};roundtrip();death(b);
const dailyAfter={silver:h(b).silver,checkpoint:h(b).run.snapshot.silver,claim:engine.dailyChestSnapshot(b).available};
console.log('CHECKPOINT_DAILY',JSON.stringify({dailyBefore,prize:daily.amount,dailyPaid,dailyAfter}));

function durableCase(label,op,assertAfter){
 let pre=h(a).silver,nonSilver=checkpointExceptSilver(a),receipt=op();assert.deepEqual(checkpointExceptSilver(a),nonSilver,label+' only checkpoint silver changes');let paid=h(a).silver,before=h(a).run.snapshot.silver;
 assert.notEqual(paid,pre,label+' must actually change silver');
 roundtrip();death(a);let after=h(a).silver;
 console.log('CHECKPOINT_DURABLE_CASE',JSON.stringify({label,pre,paid,checkpoint:before,after,receipt}));
 assertAfter?.(receipt);
 return {label,expected:paid,actual:after};
}
const durable=[];
durable.push(durableCase('activity-chain',()=>{const v=engine.activityView(a);assert(v.rows[0].ready);return engine.claimActivity(a,'1',v.date)},()=>assert(engine.activityView(a).rows[0].claimed)));
durable.push(durableCase('daily-quest',()=>{const q=balance.heroic.daily_quests[0];engine.recordDailyProgress(a,q.metric,q.target);return engine.claimDailyQuest(a,q.id)},()=>assert(engine.dailySnapshot(a).quests[0].claimed)));
durable.push(durableCase('weekly-quest',()=>{const q=engine.weeklySnapshot(a).find(x=>x.reward.silver>0&&!x.claimed);assert(q);engine.recordWeeklyProgress(a,q.metric,q.target);return engine.claimWeeklyQuest(a,q.id)},()=>assert(engine.weeklySnapshot(a).some(x=>x.claimed))));
durable.push(durableCase('boss-entry-and-victory',()=>{const entry=engine.startDailyBoss(a,'silver'),result=engine.completeDailyBoss(a,true);return{entry,result}},()=>assert(engine.dailySnapshot(a).boss.completed)));
durable.push(durableCase('achievement-first-boss',()=>{assert(engine.achievementState(a,'achievement_07').ready);return engine.claimAchievement(a,'achievement_07')},()=>assert(engine.achievementState(a,'achievement_07').claimed)));
assert.equal(purchaseAfter.silver,purchased.silver,'durable shop debit must not be refunded by a death while purchased item persists');
assert.equal(purchaseAfter.count,purchased.count,'purchased item survives ordinary checkpoint');
assert.equal(afterDonorDeath.total,totalBefore,'donor checkpoint death must not duplicate transfer silver');assert.equal(afterDeaths.total,totalBefore,'donor/receiver death must not mint or destroy shared transfer silver');
assert.equal(afterDeaths.a,afterTransfer.a);assert.equal(afterDeaths.b,afterTransfer.b);
assert.deepEqual(chestAfter,{silver:chestPaid.silver,checkpoint:chestPaid.silver,wallet:200,receipt:chestPaid.receipt},'paid chest reward cannot vanish while debit/receipt persist');assert.equal(dailyAfter.silver,dailyPaid.silver,'daily reward cannot vanish while claim cooldown persists');assert.equal(dailyAfter.claim,false);for(const x of durable)assert.equal(x.actual,x.expected,x.label+' durable silver/claim must survive death');
const beforeLoss=h(b).silver,entryLost=engine.startDailyBoss(b,'silver');engine.completeDailyBoss(b,false);
const lossPaid=h(b).silver;assert.equal(lossPaid,beforeLoss-entryLost.cost);roundtrip();death(b);assert.equal(h(b).silver,lossPaid);assert(engine.dailySnapshot(b).boss.completed);
const duplicateBefore=h(a).silver;forced=.01;
const known=engine.openFamiliarChest(a);assert.equal(known.reward.kind,'familiar');assert.equal(known.duplicate,false);
const duplicate=engine.openFamiliarChest(a);forced=null;assert.equal(duplicate.duplicate,true);assert.equal(duplicate.compensation,10000);
const duplicatePaid=h(a).silver;assert.equal(duplicatePaid,duplicateBefore+10000);const walletAfterDuplicate=engine.state.account.diamonds;roundtrip();death(a);assert.equal(h(a).silver,duplicatePaid);assert.equal(engine.state.account.diamonds,walletAfterDuplicate);assert.equal(engine.state.account.familiarChest.last.id,duplicate.id);
console.log('CHECKPOINT_DUPLICATE_AND_DAILY_LOSS',JSON.stringify({duplicatePaid,walletAfterDuplicate,duplicateReceipt:duplicate.id,lossPaid,entryLost:entryLost.cost}));
// No valid checkpoint: the operation still works without manufacturing one.
const c=engine.createCharacter('No checkpoint QA','bishop').id;h(c).silver=1000;
const noSnapshotBefore=h(c).run.snapshot;engine.purchase(c,'silver','antidote');assert.equal(h(c).silver,985);assert.equal(h(c).run.snapshot,noSnapshotBefore);
const validCp=JSON.parse(JSON.stringify(h(a).run.snapshot));h(a).run.snapshot.stage=h(a).progress.currentStage+1;
const invalidCp=JSON.parse(JSON.stringify(h(a).run.snapshot));engine.purchase(a,'silver','antidote');assert.deepEqual(h(a).run.snapshot,invalidCp,'future checkpoint is not overwritten');
h(a).run.snapshot=validCp;engine.syncCheckpointSnapshot(a);
const liveBefore=h(a).silver,potionFraction=.25,cap=balance.healing.potion_stack_limit+(h(a).potionCapacityBonus||0);
let stack=h(a).bag.find(x=>x.type==='healing_potion'&&x.healFraction===potionFraction);
while((stack?.quantity||0)<cap){engine.purchase(a,'silver','heal_25');stack=h(a).bag.find(x=>x.type==='healing_potion'&&x.healFraction===potionFraction)}
const failedBefore=engine.saveSnapshot();assert.throws(()=>engine.purchase(a,'silver','heal_25'),/заполнена/i);assert.deepEqual(engine.saveSnapshot(),failedBefore,'full stack rejection changes neither wallet nor checkpoint');
const beforeSkip=h(a).silver,skipCount=count(a,'antidote');engine.purchase(a,'silver','antidote');engine.beginStage(a,11);h(a).run.playerHp=0;h(a).run.rebirthOffer=false;engine.confirmDeath(a);
assert.equal(h(a).progress.currentStage,1);assert.equal(h(a).silver,beforeSkip-price);assert.equal(count(a,'antidote'),skipCount+1);assert.equal(h(a).run.snapshot,null);
console.log('CHECKPOINT_SCOPE_CONTROLS',JSON.stringify({newHero:h(c).silver,noCheckpoint:noSnapshotBefore===null,invalidFutureUnchanged:true,rejectedNoMutation:true,skipDeathSilver:h(a).silver,skipDeathStage:h(a).progress.currentStage}));
console.log('CHECKPOINT_PERSISTENCE_PASS');
