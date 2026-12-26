'use strict';
const assert=require('node:assert/strict');
const {createEngine}=require('../rpg-rework-v2.js');
const balance=require('../configs/balance/bundle.json').configs;
const make=(roll)=>{let draw=.3;const e=createEngine(structuredClone(balance),{random:()=>draw});e.createCharacter('Chest QA','assassin');const c=e.state.characters[0];e.state.account.diamonds=100;draw=roll;return{e,c}};
{
 const {e,c}=make(.01);c.progress.highestEver=250;
 assert.equal(e.familiarOffer(c.id).options.filter(f=>f.unlocked).length,0,'floor progress must no longer grant familiars');
 assert.throws(()=>e.chooseFamiliar(c.id,'wolf'));
 assert.equal(e.familiarChestOffer(c.id).rewards.length,14);
 const pool=e.familiarChestOffer(c.id).rewards;assert.equal(pool.filter(x=>x.chance===.01).length,1);assert(pool.filter(x=>x.chance!==.01).every(x=>Math.abs(x.chance-.99/13)<1e-10));
 e.state.account.diamonds=99;const before=e.saveSnapshot();assert.throws(()=>e.openFamiliarChest(c.id));assert.deepEqual(e.saveSnapshot(),before);
}
for(let i=0;i<14;i++){
 const {e,c}=make(i===13?.995:(i+.5)*.99/13);const silver=c.silver,receipt=e.openFamiliarChest(c.id),prize=receipt.reward;
 assert.equal(prize.id,e.familiarChestOffer(c.id).rewards[i].id);assert.equal(e.state.account.diamonds,prize.kind==='diamonds'?prize.amount:0);
 if(prize.kind==='familiar'){assert(e.familiarOffer(c.id).options.find(f=>f.id===prize.id).unlocked);e.chooseFamiliar(c.id,prize.id);const c2=e.createCharacter('Other hero','bishop');assert(e.familiarOffer(c2.id).options.find(f=>f.id===prize.id).unlocked);}
 if(prize.kind==='silver')assert.equal(c.silver,silver+prize.amount);
 if(prize.kind==='refine_stone')assert.equal(c.bag.filter(x=>x.type==='refine_stone').reduce((n,x)=>n+(x.quantity||1),0),10);
 if(prize.kind==='enhancement_stone'){const s=c.bag.find(x=>x.type==='enhancement_stone');assert.equal(s.level,5);assert.equal(s.stoneType.class_id,c.classId);}
 const fresh=createEngine(structuredClone(balance),{state:e.saveSnapshot()});assert.equal(fresh.familiarChestOffer(c.id).last.id,receipt.id);assert.equal(fresh.state.account.diamonds,e.state.account.diamonds);
}
{
 const {e,c}=make(.01);e.openFamiliarChest(c.id);e.state.account.diamonds=100;const old=c.silver,r=e.openFamiliarChest(c.id);assert(r.duplicate);assert.equal(c.silver,old+10000);assert.equal(e.state.account.diamonds,0);
}
{
 const {e,c}=make(.01);const old=e.saveSnapshot();delete old.account.familiarChest;old.characters[0].towerTrail={familiar:'raven'};old.characters[0].progress.highestEver=10;const migrated=createEngine(structuredClone(balance),{state:old});assert(migrated.familiarOffer(c.id).options.find(f=>f.id==='raven').unlocked);assert.equal(migrated.familiarOffer(c.id).options.filter(f=>f.unlocked).length,1);
}
// The UI cloud restore replaces engine.state in-place after construction.
{
 const {e,c}=make(.01),saved=e.saveSnapshot();delete saved.account.familiarChest;saved.characters[0].towerTrail={familiar:'raven'};saved.characters[0].progress.highestEver=10;
 for(const key of Object.keys(e.state))delete e.state[key];Object.assign(e.state,saved);
 const before=e.saveSnapshot(),view=e.familiarChestOffer(c.id);
 assert.deepEqual(view.owned,['raven']);assert.equal(view.last,null);assert.equal(view.rewards.length,14);
 const after=e.saveSnapshot();delete after.account.familiarChest;assert.deepEqual(after,before,'legacy view migration only adds collection; wallet, hero and inventory are unchanged');
 assert(e.familiarOffer(c.id).options.find(f=>f.id==='raven').unlocked);
 const same=e.state.account.familiarChest; e.familiarChestOffer(c.id);assert.equal(e.state.account.familiarChest,same,'valid collection is not replaced on later reads');
}
{
 const {e,c}=make(.01),receipt=e.openFamiliarChest(c.id),saved=e.saveSnapshot();
 for(const key of Object.keys(e.state))delete e.state[key];Object.assign(e.state,saved);
 assert.deepEqual(e.familiarChestOffer(c.id).last,receipt);
 assert.deepEqual(e.familiarChestOffer(c.id).owned,['wolf']);
 assert.deepEqual(e.saveSnapshot(),saved,'paid collection and receipt preserved verbatim on restore');
}
console.log('PASS in-place legacy account restoration, selected companion and existing receipt retention; no wallet/inventory changes on view');
console.log('14 chest outcomes, equal odds, duplicate compensation, paid ownership and reload PASS');
