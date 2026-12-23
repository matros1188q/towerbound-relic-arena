'use strict';
// Future discovery-book contract. Real engine calls, synthetic fixtures only.
const assert=require('node:assert/strict'),path=require('node:path');
const root=process.env.TB_TEST_ROOT||process.cwd();
const {createEngine}=require(process.env.TB_TEST_ENGINE||path.join(root,'rpg-rework-v2.js'));
const config=require(path.join(root,'configs/balance/bundle.json')).configs;
const cards=require(path.join(root,'cards-expansion.js')).cards;
let now=1700000000000;
const fixture=(state)=>createEngine(structuredClone(config),{state,now:()=>now++,random:()=>0});
function addHero(E,name){
 E.createCharacter(name,'assassin');const c=E.state.characters.find(x=>x.name===name);
 c.progress.currentStage=20;c.progress.highestEver=19;c.run.active=true;return c;
}
const E=fixture(),first=addHero(E,'First');
const actual=E.rollLoot(first,{type:'normal'},20,true,false);assert.equal(actual.length,1);
const item=actual[0],key=[item.classId,item.rarity,item.slot].join('|'),collection=E.state.account.equipmentCollection;
assert(collection[key],'existing equipment collection remains populated');
assert(collection[key].discovery&&collection[key].discovery.source==='loot','actual first loot should have a confirmed source record (RED on baseline)');
assert.equal(collection[key].discovery.floor,20);
assert(Number.isFinite(collection[key].discovery.firstAt),'actual acquisition timestamp');
const record=structuredClone(collection[key].discovery),bag=structuredClone(first.bag);
const second=addHero(E,'Second'),repeat=E.rollLoot(second,{type:'normal'},20,true,false);assert.equal(repeat.length,1);
assert.equal([repeat[0].classId,repeat[0].rarity,repeat[0].slot].join('|'),key);
assert.deepEqual(collection[key].discovery,record,'same archetype on different hero does not overwrite first discovery');
assert.deepEqual(first.bag,bag,'book has no impact on original items');
assert.equal(E.getEquipmentCollection(first.id).collected,1,'reuse existing 315 map');
// Pending artifact offer is not an acquisition. Actual claim is.
first.run.pendingRelicChoices=['steel_heart'];
assert(!E.state.account.discoveryBook.relics.steel_heart);
const relic=E.claimRelic(first.id,'steel_heart');
assert.equal(relic.id,'steel_heart');assert(first.relics.includes('steel_heart'));
assert.equal(E.state.account.discoveryBook.relics.steel_heart.source,'boss_reward');
const firstRelic=structuredClone(E.state.account.discoveryBook.relics.steel_heart);
second.run.pendingRelicChoices=['steel_heart'];E.claimRelic(second.id,'steel_heart');
assert.deepEqual(E.state.account.discoveryBook.relics.steel_heart,firstRelic);
assert.throws(()=>E.claimRelic(second.id,'steel_heart'));
second.silver=1000;E.purchaseRelic(second.id,'bloodstone');assert.equal(second.silver,700);
assert.equal(E.state.account.discoveryBook.relics.bloodstone.source,'merchant');
// Delete one hero; account history persists, actual relic ownership is not granted to another.
E.deleteCharacter(first.id,first.name,true);assert(!E.state.characters.some(c=>c.id===first.id));
assert.deepEqual(E.state.account.discoveryBook.relics.steel_heart,firstRelic);
// Legacy migration: old actual gear and relic evidence retained with unknown dates,
// no current time invented, and old saved inventory/wallet itself unchanged.
const legacy=structuredClone(E.state);delete legacy.account.discoveryBook;
for(const entry of Object.values(legacy.account.equipmentCollection))delete entry.discovery;
const oldAt=legacy.account.equipmentCollection[key].firstFoundAt;
const oldBag=structuredClone(legacy.characters[0].bag),oldSilver=legacy.characters[0].silver;
const L=fixture(legacy),lc=L.state.characters[0];
assert.deepEqual(lc.bag,oldBag);assert.equal(lc.silver,oldSilver);
assert.equal(L.state.account.equipmentCollection[key].firstFoundAt,oldAt);
assert.equal(L.state.account.equipmentCollection[key].discovery.source,'restored_owned');
assert.equal(L.state.account.equipmentCollection[key].discovery.firstAt,null);
assert.equal(L.state.account.discoveryBook.relics.steel_heart.firstAt,null);
const prior=JSON.stringify(L.state.account.discoveryBook);
const L2=fixture(structuredClone(L.state));assert.equal(JSON.stringify(L2.state.account.discoveryBook),prior,'idempotent reload no synthetic date/source');
// Account-wide specialization unlock arrays are not a physical acquisition.
const known=cards.bleed_x_armed,unheld=cards.bleed_x_heavy,generated=cards.bleed_x_vuln;
lc.unlockedCards=[known.id,unheld.id,generated.id];L.state.account.unlockedCards=[known.id,unheld.id,generated.id];
lc.deck=[{...structuredClone(known),instanceId:'legacy-actual'},{...structuredClone(generated),instanceId:'generated-only',battleGenerated:true}];
L.registerDiscoveryCatalog(cards);
assert(L.state.account.discoveryBook.cards[known.id]?.obtained,'legacy actual held canonical card is represented');
assert.equal(L.state.account.discoveryBook.cards[known.id].obtained.firstAt,null);
assert(!L.state.account.discoveryBook.cards[unheld.id]?.obtained,'automatically unlocked only is not obtained');
assert(!L.state.account.discoveryBook.cards[generated.id]?.obtained,'battle-generated temporary excluded');
assert(!L.recordCardDiscovery(lc.id,'unknown-id',{kind:'obtained',source:'reward',floor:20}),'unknown catalog rejected');
assert(!L.recordCardDiscovery(lc.id,unheld.id,{kind:'obtained',source:'reward',floor:20}),'unheld reward candidate rejected');
L.recordCardDiscovery(lc.id,unheld.id,{kind:'accessed',source:'merchant_access',floor:20});
assert(L.state.account.discoveryBook.cards[unheld.id]?.accessed);assert(!L.state.account.discoveryBook.cards[unheld.id]?.obtained);
lc.deck.push({...structuredClone(unheld),instanceId:'confirmed-reward'});
assert(L.recordCardDiscovery(lc.id,unheld.id,{kind:'obtained',source:'reward',floor:20}));
const actualRecord=structuredClone(L.state.account.discoveryBook.cards[unheld.id]);
assert.equal(actualRecord.obtained.source,'reward');assert.equal(actualRecord.accessed.source,'merchant_access');
L.recordCardDiscovery(lc.id,unheld.id,{kind:'obtained',source:'reward',floor:99});
assert.deepEqual(L.state.account.discoveryBook.cards[unheld.id],actualRecord,'repeat does not overwrite first proof');
const later=cards.bleed_x_scaler;lc.deck.push({...structuredClone(later),instanceId:'not-confirmed-later'});
const reopened=fixture(structuredClone(L.state));reopened.registerDiscoveryCatalog(cards);
assert(!reopened.state.account.discoveryBook.cards[later.id]?.obtained,'legacy pass cannot convert newly materialized previews into discoveries on subsequent reload');

// Corrupt/untrusted historical keys are never displayed or copied into new book metadata.
reopened.state.account.discoveryBook.cards['not-a-real-card']={obtained:{source:'reward',firstAt:1,floor:1,characterId:'private-id'}};
reopened.state.account.discoveryBook.relics['not-a-relic']={source:'boss_reward',firstAt:1,floor:1};
reopened.state.account.discoveryBook.cards[known.id].obtained.characterId='private-id';
const underlying=reopened.state.characters[0];underlying.unlockedCards.push('unknown-underlying-id');
const invBefore=JSON.stringify(underlying.bag);reopened.reconcileDiscoveryBook();
assert(!Object.hasOwn(reopened.state.account.discoveryBook.cards,'not-a-real-card'));
assert(!Object.hasOwn(reopened.state.account.discoveryBook.relics,'not-a-relic'));
assert(!JSON.stringify(reopened.state.account.discoveryBook).includes('private-id'));
assert(underlying.unlockedCards.includes('unknown-underlying-id'),'underlying old unlock data retained');
assert.equal(JSON.stringify(underlying.bag),invBefore);
const snap=JSON.stringify(reopened.state);reopened.getDiscoveryBook(underlying.id);reopened.getDiscoveryBook(underlying.id);assert.equal(JSON.stringify(reopened.state),snap,'book read and repeated render never modify save');
console.log('Roadmap #42 actual loot/relic, one-time legacy/date-free reload, unlock vs physical acquisition, malformed metadata/read-only and no duplication passed');
