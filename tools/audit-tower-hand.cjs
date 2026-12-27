const assert = require('node:assert/strict');
const {cards} = require('../cards-expansion.js');
const combos = require('../combat-combos.js');
const sets = new Map();
for (const [id,card] of Object.entries(cards)) {
 assert.equal(id,card.id);
 assert.ok(card.name && card.effects && card.upgradedEffects,id);
 assert.ok(Number.isInteger(card.cost) && card.cost>=0,id);
 assert.ok(combos.SIGNATURES[card.branchId] && combos.MASTERIES[card.branchId],id);
 const key=card.classId+'/'+card.branchId;
 const list=sets.get(key)||[];
 list.push(card);sets.set(key,list);
}
assert.equal(sets.size,21);
for(const [key,list] of sets){
 assert.equal(list.length,22,key);
 console.log(key,list.length,'cards, cost distribution 0/1/2/3/X:',[0,1,2,3,'X'].map(cost=>list.filter(c=>(c.costX||c.isXCost?'X':c.cost)===cost).length).join('/'));
}
