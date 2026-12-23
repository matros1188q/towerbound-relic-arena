const assert=require('assert');const fs=require('fs');const path=require('path');
const U=require('../card-unlocks.js');
const base=fs.readFileSync(path.join(__dirname,'..','rpg-rework-ui.js'),'utf8');
const expansion=Object.values(require('../cards-expansion.js').cards);
const mods=Object.values(require('../cards-battle-mods.js').cards);
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const sw=fs.readFileSync(path.join(__dirname,'..','service-worker.js'),'utf8');
assert.equal(U.unlockFloor({id:'x',rarity:'common'}),1);
assert.equal(U.unlockFloor({id:'x',rarity:'legendary',starter:true}),1,'starter cards are always open');
assert.equal(U.unlockFloor({id:'x',type:'curse',rarity:'epic'}),1);
assert.ok(U.isUnlocked({id:'a',rarity:'common'},1));
for(const card of [...expansion,...mods]){
 const floor=U.unlockFloor(card);
 assert.ok(U.STEPS[card.rarity].includes(floor),card.id+' unlocks at a step of its rarity');
 assert.equal(U.unlockFloor(card),floor,'unlock floor is stable');
}
// every branch always has cards to offer on floor 1 and the pool grows with the floor
const branches=[...new Set(expansion.map(card=>card.branchId))];
assert.equal(branches.length,21);
for(const branch of branches){
 const cards=expansion.filter(card=>card.branchId===branch);
 const open=floor=>cards.filter(card=>U.isUnlocked(card,floor)).length;
 assert.ok(open(1)>=9,branch+' has at least nine cards at floor 1');
 assert.ok(open(5)>open(1)||open(8)>open(1),branch+' gains cards early');
 assert.ok(open(12)>open(1)&&open(30)>open(12)&&open(30)===cards.length-cards.filter(card=>U.unlockFloor(card)>30).length);
 assert.ok(open(30)<=cards.length&&open(60)===cards.length,branch+' fully open by floor 60');
 for(const rarity of ['rare','epic'])assert.ok(new Set(cards.filter(card=>card.rarity===rarity).map(card=>U.unlockFloor(card))).size>=2,branch+' spreads '+rarity+' unlocks over several floors');
}
// newlyUnlocked reports only the crossed range
const sample=expansion.filter(card=>card.branchId==='poison');
const crossed=U.newlyUnlocked(sample,3,8);assert.ok(crossed.length>0&&crossed.every(card=>U.unlockFloor(card)>3&&U.unlockFloor(card)<=8));
assert.deepEqual(U.newlyUnlocked(sample,60,60),[]);
// UI wiring
for(const needle of ['cardIsOpen(card,character)','cardIsOpen(card,c)','announceCardUnlocks(c)','"cardFloorBefore"'])assert.ok(base.includes(needle),'UI wiring: '+needle);
assert.ok(html.includes('card-unlocks.js')&&sw.includes('card-unlocks.js'));
assert.ok(html.indexOf('card-unlocks.js')<html.indexOf('<script src="./rpg-rework-ui.js'));
console.log('Card unlocking test passed.');
