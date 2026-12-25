'use strict';
const assert=require('node:assert/strict'),A=require('../enemy-cards.js');
const {createEngine}=require('../rpg-rework-v2.js'),E=createEngine(require('../configs/balance/bundle.json').configs,{random:()=>.25});
const ids=[...E.balance?.bosses?.archetypes||require('../configs/balance/bosses.json').archetypes].map(x=>x.id).concat(Array.from({length:250},(_,i)=>E.gateAt(i+1)).filter(Boolean).map(x=>x.id));
assert.ok(A.BOSS_DECKS);
assert.deepEqual(Object.keys(A.BOSS_DECKS).sort(),ids.sort());
assert.equal(new Set(Object.values(A.BOSS_DECKS).map(JSON.stringify)).size,30);
for(const id of ids){
 const e={id,type:'boss',bossArchetype:id,turnsTaken:0,index:0};
 let turn=1;
 for(let phase=1;phase<=4;phase++){
  const profile=A.BOSS_DECKS[id][phase-1];assert.ok(profile.length>=4&&profile.length<=6);
  assert.ok(new Set(profile).size>=2);
  for(let n=0;n<7;n++,turn++){
   const intent=A.plan(e,100,{type:'boss_heavy',turn},null,{phase});
   assert.ok(profile.includes(intent.type.slice(5)),id+' draw is in phase pool');
   assert.ok(e.enemyCardDeck.bossMini.hand.includes(intent.type));assert.ok(intent.bossMiniPhase===phase);
   const reload=JSON.parse(JSON.stringify(e));
   const changed=A.plan(reload,100,{type:'boss_guard',turn},null,{phase:Math.min(4,phase+1)});
   assert.equal(changed.type,intent.type,'announced mini-card stable despite phase change');
   assert.equal(changed.enemyCardId,intent.enemyCardId);
   e.turnsTaken=turn;assert.ok(A.accept(e,intent));assert.equal(A.accept(e,intent),null);
   assert.ok(e.enemyCardDeck.bossMini.discard.includes(intent.type));
  }
 }
}
const boss={id:'boss',type:'boss',bossArchetype:'abyss-queen',index:0,turnsTaken:0};
const p=A.plan(boss,10,{type:'boss_poison',turn:1},null,{phase:1});
assert.equal(p.type,'boss_poison');
const surge=A.plan(boss,10,{type:'boss_heavy',phaseSurge:true,turn:1},null,{phase:3});
assert.equal(surge.type,'boss_heavy');assert.ok(!surge.bossMiniPhase);
boss.turnsTaken=1;assert.ok(A.accept(boss,surge));assert.equal(boss.enemyCardDeck.bossMini.discard.length,0);
const reaction=A.plan(boss,10,{type:'boss_adaptive_purge',bossReactionId:'abyss-queen',turn:2},null,{phase:3});
assert.equal(reaction.type,'boss_adaptive_purge');
const legacy={id:"old",type:"boss",bossArchetype:"mirror-executioner",index:0,turnsTaken:0};
const old=A.plan(legacy,50,{type:"boss_guard",turn:1});
assert.ok(!legacy.enemyCardDeck.bossMini);
assert.equal(A.plan(legacy,50,{type:"boss_guard",turn:1},null,{phase:1}).type,old.type);
legacy.turnsTaken=1;assert.ok(A.accept(legacy,old));assert.ok(A.plan(legacy,50,{type:"boss_heavy",turn:2},null,{phase:1}).bossMiniPhase);
console.log('PASS 30 boss profiles × 4 phase decks × 7 draws, stable receipt, phase/reaction priority');
