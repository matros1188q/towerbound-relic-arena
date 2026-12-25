'use strict';
const assert=require('node:assert/strict');const {createEngine}=require('../rpg-rework-v2.js');const balance=require('../configs/balance/bundle.json').configs;
function make(random=()=>.4,state){const e=createEngine(structuredClone(balance),{state,random,now:()=>1700000000000});if(!state)e.createCharacter('Arena QA','assassin');return{e,c:e.state.characters[0]};}
for(const r of [.00001,.25,.5,.75,.99999]){const {e,c}=make(()=>r);const own=e.createPvpGhostBuild(c.id),res=e.matchmakePvpBot(c.id,'test-actor'),p=e.getPvpPending();assert(p.opponent.bot);assert(p.opponent.bp>=Math.ceil(own.bp*.85)&&p.opponent.bp<=Math.floor(own.bp*1.15));assert(p.opponent.name.length>1);assert(e.balance.classes.classes[p.opponent.classId]);assert.equal(p.ownSnapshot.bp,own.bp);assert.equal(e.state.account.pvpDaily.duels,1);assert.throws(()=>e.matchmakePvpBot(c.id,'test-actor'));assert.equal(e.state.account.pvpDaily.duels,1);}
{
 const {e,c}=make();const p=e.matchmakePvpBot(c.id,'actor');let receipt=e.getPvpPending();const before=JSON.stringify(c.run),silver=c.silver,bag=JSON.stringify(c.bag),points=e.state.account.pvpPoints;
 assert.throws(()=>e.startArenaDuel(c.id,receipt.id,'intruder'));let duel=e.startArenaDuel(c.id,receipt.id,'actor');assert.equal(duel.round,1);assert.equal(duel.actions.length,3);assert.equal(duel.energy,2);assert.equal(duel.costs.technique,2);assert(duel.intent);
 let result,rounds=0;
 while(!result?.finished){const choices={attack:'guard',guard:'technique',technique:'attack'},choice=duel.costs[choices[duel.intent]]<=duel.energy?choices[duel.intent]:"guard";result=e.playArenaRound(c.id,receipt.id,'actor',duel.round,choice);rounds++;if(!result.finished){assert.throws(()=>e.playArenaRound(c.id,receipt.id,'actor',duel.round,choice));duel=result.duel;const restored=make(()=>.99,e.saveSnapshot()).e;assert.deepEqual(restored.getPvpPending().arena, e.getPvpPending().arena);}}
 assert(rounds>=3&&rounds<=18);assert.equal(result.pointsAwarded,result.won?balance.pvp.win_points:balance.pvp.loss_points);assert.equal(e.state.account.pvpPoints,points+result.pointsAwarded);assert.equal(e.getPvpPending(),null);assert.throws(()=>e.playArenaRound(c.id,receipt.id,'actor',rounds,'attack'));assert.equal(JSON.stringify(c.run),before);assert.equal(c.silver,silver);assert.equal(JSON.stringify(c.bag),bag);
}
{
 const {e,c}=make();const enemy={...e.createPvpGhostBuild(c.id),id:'remote-actor',name:'Real',online:true,bot:false,expiresAt:1700000001000};e.matchmakePvp(c.id,enemy,'actor');const p=e.getPvpPending();const a=e.startArenaDuel(c.id,p.id,'actor');assert.equal(a.round,1);assert.throws(()=>e.simulatePvpDuel(c.id,p.id,'actor'));
}
console.log('Arena bot range, authentic match, deterministic intent, turn receipt, reload, no tower change PASS');
