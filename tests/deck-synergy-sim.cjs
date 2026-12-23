'use strict';
// Rough turn-length model for the new deck/synergy and turn_length tuning.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createEngine}=require('../rpg-rework-v2.js');
const synergy=require('../deck-synergy.js');
const dir=path.join(__dirname,'../configs/balance');
const balance=Object.fromEntries(fs.readdirSync(dir).filter(x=>x.endsWith('.json')).map(x=>[x.slice(0,-5),JSON.parse(fs.readFileSync(path.join(dir,x),'utf8'))]));
const engine=createEngine(balance,{now:()=>Date.UTC(2026,11,16),random:()=>0.5});
const hero=engine.createCharacter('Sim Hero','assassin');
// Starter deck damage per turn grows with gear/talents; this is an explicit model, not a browser run.
const playerDpt=stage=>Math.round(30*(1+0.14*Math.max(0,stage-1)));
function turnsFor(stage,type){
 const plan=engine.stagePlan(hero.id,stage);
 const enemies=plan.mobs.map(mob=>mob.type==='boss'?{type:'boss'}:mob.type==='elite'?{type:'elite'}:{type:'normal'});
 const total=enemies.reduce((sum,mob)=>sum+Math.round(engine.getEnemyStats(hero.id,stage,mob).hp*synergy.enemyHpMultiplier(balance,mob)),0);
 return Math.max(1,Math.ceil(total/playerDpt(stage)));
}
const report=[];
for(const stage of [1,10,25,50]){
 const normal=turnsFor(stage,stage%10===0?'boss':'normal');
 report.push({stage,normal,target:normal<=8?'ok':'long'});
}
for(const stage of [10,20,30,50]){
 const boss=turnsFor(stage,'boss');
 report.push({stage,boss,target:boss>=9&&boss<=16?'ok':'check'});
}
const normalTurns=[1,11,25,41].map(stage=>turnsFor(stage,'normal'));
const bossTurns=[10,20,30,50].map(stage=>turnsFor(stage,'boss'));
assert.ok(normalTurns.every(t=>t>=4&&t<=8),'normal stages model 4–8 player turns: '+normalTurns.join(','));
assert.ok(bossTurns.every(t=>t>=9&&t<=16),'boss stages model 9–16 player turns: '+bossTurns.join(','));
const signatures=Object.keys(synergy.SIGNATURE_CARDS);
assert.equal(signatures.length,21,'every specialization has one signature card');
assert.ok(synergy.cardRole({type:'attack',effects:{bleed:2}}).id==='enabler');
assert.ok(synergy.cardRole({type:'attack',effects:{damagePerPoison:2}}).id==='payoff');
console.log('Deck synergy sim OK · normal turns '+normalTurns.join('/')+' · boss turns '+bossTurns.join('/')+' · signatures '+signatures.length);
