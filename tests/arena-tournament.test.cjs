'use strict';const assert=require('node:assert/strict');const A=require('../arena-tournament.js');
const C={strike:{id:'strike',classId:'common',cost:1,effects:{damage:6}},defend:{id:'defend',classId:'common',cost:1,effects:{block:5}},dash:{id:'dash',classId:'common',cost:0,effects:{block:3,draw:1}},native:{id:'native',classId:'assassin',branchId:'bleed',cost:1,effects:{damage:10}},foreign:{id:'foreign',classId:'bishop',cost:1,effects:{damage:10}},restore:{id:'restore',classId:'bishop',cost:1,effects:{heal:7}},x:{id:'x',classId:'assassin',cost:0,costX:true,effects:{damagePerEnergy:5}}};
const profile={id:'a',name:'A',classId:'assassin',branch:'bleed',level:10,bp:100,maxHp:100,attack:100,defense:0,nativeBonuses:{native:{damage:5}},familiar:null,owned:Object.keys(C)};
const deck=[...Array(7).fill('strike'),...Array(7).fill('defend'),...Array(6).fill('dash')];const b={...profile,id:'b',name:'B'};
assert.equal(A.validateDeck(deck,profile.owned,C).length,20);assert.throws(()=>A.validateDeck([...deck.slice(1),'closed'],profile.owned,C));assert.throws(()=>A.validateDeck(deck.slice(1),profile.owned,C));
assert.equal(A.cardEffects(C.native,profile).damage,15);assert.equal(A.cardEffects(C.foreign,profile).damage,10);assert.equal(A.damageScale(C.foreign,profile),1);assert(A.damageScale(C.native,profile)>1);
let battle=A.begin(profile,b,deck,deck,C,123,1000);assert.equal(battle.deadline,31000);assert.equal(battle.sides[0].hand.length,5);const originalHands=battle.sides.map(s=>s.hand.map(x=>x.uid));const p=battle.sides[0].hand.find(x=>C[x.id].cost===1);const q=battle.sides[1].hand.find(x=>C[x.id].cost===1);assert.throws(()=>A.lock(battle,0,[p.uid,p.uid],C,1200));A.lock(battle,0,[p.uid],C,1200);assert.equal(battle.round,1);assert.equal(A.view(battle,1).opponentPlan,undefined);assert.equal(A.view(battle,1).opponent.hand,undefined);A.lock(battle,1,[q.uid],C,1300);assert.equal(A.advance(battle,C,1300).round,2);assert.equal(battle.history[0].cards[0][0],p.id);assert.equal(battle.history[0].cards[1][0],q.id);assert.equal(battle.deadline,31300);
for(const [i,spent] of [[0,p],[1,q]]){const hand=battle.sides[i].hand.map(x=>x.uid);assert(!hand.includes(spent.uid));assert(originalHands[i].filter(uid=>uid!==spent.uid).every(uid=>hand.includes(uid)));assert.equal(battle.sides[i].discarded,1);assert.equal(hand.length,5);assert.equal(battle.sides[i].draw.length,14);}
const beforeTimeout=battle.sides.map(s=>s.hand.map(x=>x.uid));A.advance(battle,C,battle.deadline-1);assert.equal(battle.round,2);A.advance(battle,C,battle.deadline);assert.equal(battle.round,3);for(let i=0;i<2;i++)assert(beforeTimeout[i].every(uid=>battle.sides[i].hand.some(c=>c.uid===uid)));assert(battle.sides.every(s=>s.hand.length===5&&s.draw.length===14));

let n=0;while(!battle.finished&&n++<100){A.lock(battle,0,A.botPlan(battle,0,C),C,battle.deadline-1);A.lock(battle,1,A.botPlan(battle,1,C),C,battle.deadline-1);A.advance(battle,C,battle.deadline);}assert(battle.finished);assert(n<100);assert(battle.sides.every(s=>s.draw.length===0||s.hp===0||battle.sides.some(x=>x.hp===0)));assert.equal(A.botDeck(profile.owned,C,profile,55).length,20);assert(A.botDeck(profile.owned,C,profile,55).every(id=>profile.owned.includes(id)));
// Both attacks can kill; neither side's queued cards disappear before resolution.
let seed=0;do{battle=A.begin({...profile,maxHp:5},{...b,maxHp:5},deck,deck,C,++seed,0);}while(!battle.sides.every(s=>s.hand.some(c=>c.id==='strike')));A.lock(battle,0,[battle.sides[0].hand.find(x=>x.id==='strike').uid],C,1);A.lock(battle,1,[battle.sides[1].hand.find(x=>x.id==='strike').uid],C,1);A.advance(battle,C,1);assert.equal(battle.sides[0].hp,0);assert.equal(battle.sides[1].hp,0);assert.equal(battle.winner,null);
// Explicitly check arena retention overrides the normal ethereal expiration.
const ethereal={...C,defend:{...C.defend,ethereal:true}};
battle=A.begin(profile,b,deck,deck,ethereal,123,0);
const all=battle.sides.map(s=>s.hand.map(c=>c.uid));A.advance(battle,ethereal,29999);assert.equal(battle.round,1);
A.advance(battle,ethereal,30000);assert.equal(battle.round,2);assert.equal(battle.deadline,60000);assert(battle.sides.every(s=>s.hand.length===5&&s.draw.length===15));
for(let i=0;i<2;i++)assert(all[i].every(uid=>battle.sides[i].hand.some(c=>c.uid===uid)));
// Playing two ordinary cards keeps three and draws exactly two; bonus draw is additional.
battle=A.begin(profile,b,deck,deck,C,123,0);
const ordinary=battle.sides[0].hand.filter(c=>C[c.id].cost===1).slice(0,2).map(c=>c.uid);assert.equal(ordinary.length,2);
A.lock(battle,0,ordinary,C,1);A.lock(battle,1,[],C,1);A.advance(battle,C,1);
assert.equal(battle.sides[0].hand.length,5);assert.equal(battle.sides[0].draw.length,13);assert.equal(battle.sides[1].draw.length,15);
const beforeDash=battle.sides[0].hand.find(c=>c.id==='dash');
if(beforeDash){A.lock(battle,0,[beforeDash.uid],C,2);A.lock(battle,1,[],C,2);A.advance(battle,C,2);assert.equal(battle.sides[0].hand.length,6);}
battle=A.begin({...profile,maxHp:100000},{...b,maxHp:100000},deck,deck,C,321,0);
while(!battle.finished){for(let i=0;i<2;i++)A.lock(battle,i,A.botPlan(battle,i,C),C,battle.deadline-1);A.advance(battle,C,battle.deadline);}
assert.equal(battle.reason,'exhaustion');assert(battle.sides.every(s=>s.hand.length===0&&s.draw.length===0));
console.log('Arena mixed deck, native-only boosts, private simultaneous plans, finite deck, bot and double KO PASS');
