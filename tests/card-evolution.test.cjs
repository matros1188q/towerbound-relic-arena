const assert=require("node:assert/strict");
const {cardEvolution,evolvedEffects,countCardFind}=require("../rpg-rework-v2.js");
const card={id:"blade",type:"attack"},base=Object.freeze({damage:20,draw:1,hits:2});
for(const [n,stars,bonus] of [[0,0,0],[1,1,0],[2,1,0],[3,2,5],[6,2,5],[7,3,10],[14,3,10],[15,4,15],[29,4,15],[30,5,15],[100,5,15]]){
 const a={tomeCopies:{blade:n},cardEvolutionPaths:{blade:"blood"}};
 assert.equal(cardEvolution(a,"blade").stars,stars);
 const fx=evolvedEffects(a,card,base);
 assert.equal(fx.damage,20+bonus/5);
 assert.equal(fx.draw,1);assert.equal(fx.hits,2);
 assert.equal(fx.bleed,n>=30?2:undefined);
}
const a={discoveryBook:{cards:{blade:{obtained:{source:"reward"}}}},tomeCopies:{blade:27}};
for(const source of ["starter_deck","merchant_access","restored_owned","specialization_starter"])countCardFind(a,"blade",source,"skip");
assert.equal(cardEvolution(a,"blade").copies,28);
for(const id of ["1","2","1"])countCardFind(a,"blade","reward",id);
assert.equal(cardEvolution(a,"blade").copies,30);
a.cardEvolutionPaths={blade:"guard"};
assert.deepEqual(evolvedEffects(JSON.parse(JSON.stringify(a)),card,base),{damage:23,block:4,draw:1,hits:2});
assert.deepEqual(evolvedEffects(a,card,{draw:1}),{draw:1,block:7});
assert.equal(evolvedEffects(a,{id:"other"},base),base);
console.log("PASS account card evolution");
