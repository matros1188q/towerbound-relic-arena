'use strict';
const assert=require('node:assert/strict');
const D=require('../combat-depth.js');
const {createEngine}=require('../rpg-rework-v2.js');
const balance=require('../configs/balance/bundle.json').configs;
const E=createEngine(structuredClone(balance),{random:()=>.25});
const ids=[...balance.bosses.archetypes.map(x=>x.id),...Array.from({length:250},(_,i)=>E.gateAt(i+1)).filter(Boolean).map(x=>x.id)];
assert.equal(ids.length,30);
assert.ok(D.BOSS_REACTIONS,'30 adaptive boss profiles exist');
assert.deepEqual(Object.keys(D.BOSS_REACTIONS).sort(),ids.sort());
const names=new Set(),rules=new Set(),types=new Set();
function fixture(){const enemy={index:0,type:'boss',alive:true,maxHp:100,hp:80,poison:5,bleed:5,weak:4,vulnerable:4,shield:0,turnsTaken:1};const ally={index:2,type:'normal',alive:true,maxHp:100,hp:40,shield:0};return{enemy,enemies:[enemy,ally],phase:2,turn:2,enabled:true,history:{attacks:3,defenses:1,skills:2,block:15,played:6}};}
function histories(){let result=[];for(let a=0;a<6;a++)for(let d=0;d<4;d++)for(let s=0;s<4;s++)for(const block of [0,8,16])result.push({attacks:a,defenses:d,skills:s,block,played:a+d+s});return result;}
const samples=histories();
for(const id of ids){
 const profile=D.BOSS_REACTIONS[id];
 assert.ok(profile.name&&profile.condition&&profile.hint, id+' understandable move and condition');names.add(profile.name);rules.add([profile.type,profile.condition,profile.variant||''].join('|'));types.add(profile.type);
 const ctx=fixture(),history=samples.find(h=>D.planBossReaction(id,{...ctx,history:h})?.type);
 assert.ok(history,id+' its unique response is reachable by a real prior card sequence');
 const base={...ctx,history},before=JSON.stringify(base);
 const plan=D.planBossReaction(id,base);assert.equal(JSON.stringify(base),before,id+' planning pure');
 assert.equal(plan.profileId,id);assert.equal(plan.type,profile.type);assert.equal(plan.turn,2);
 // A newly changed current board, prior history or phase must not change the already-announced choice.
 const reloaded={...base,enemy:{...base.enemy,bossReactionPlan:JSON.parse(JSON.stringify(plan))},history:{attacks:0,defenses:0,skills:0,block:0,played:0},phase:4,phaseSurge:true,enemies:[]};
 assert.deepEqual(D.planBossReaction(id,reloaded),plan,id+' stable through phase/current action/save');
 assert.equal(D.planBossReaction(id,{...base,enabled:false}),null,id+' excluded modes must not react');
 assert.equal(D.planBossReaction(id,{...base,turn:1}),null);
 assert.equal(D.planBossReaction(id,{...base,history:null}),null);
 assert.equal(D.planBossReaction(id,{...base,phaseSurge:true})?.type,null,id+' phase surge has priority initially');
 assert.equal(D.planBossReaction(id,{...base,phase:4})?.type,null,id+' preserve lethal final pattern');
 assert.equal(D.planBossReaction(id,{...base,enemy:{...base.enemy,bossReactionLastTurn:1,bossReactionUsed:1}})?.type,null,'cooldown');
 assert.equal(D.planBossReaction(id,{...base,turn:8,enemy:{...base.enemy,bossReactionUsed:2,bossReactionLastTurn:2}})?.type,null,'max two');
 const noAction=D.planBossReaction(id,{...base,phaseSurge:true});
 assert.deepEqual(D.planBossReaction(id,{...base,enemy:{...base.enemy,bossReactionPlan:noAction}}),noAction,'a declined reaction cannot pop up after cards');
 const meta=D.bossReactionOutcome(plan,base.enemy,base.enemies);
 assert.equal(meta.type,profile.type);assert.ok(meta.detail,'actual effect described');
 if(D.NON_ATTACK.has(profile.type))assert.deepEqual(D.strikeSequence({type:'boss',phase:3},profile.type,100),[],'support never deals hidden damage');
 const consumed=D.recordBossReaction({...base.enemy,bossReactionPlan:plan,turnsTaken:2},{type:plan.type,bossReactionId:id,turn:2});
 assert.deepEqual(consumed,{bossReactionUsed:1,bossReactionLastTurn:2});
 assert.equal(D.recordBossReaction({...base.enemy,...consumed,bossReactionPlan:plan,turnsTaken:2},{type:plan.type,bossReactionId:id,turn:2}),null,'no repeated receipt');
}
assert.equal(names.size,30);assert.equal(rules.size,30,'30 distinct trigger/effect pairs');assert.ok(types.size>=10,'not just renamed damage buffs');
const ctx=fixture();
const plan=D.planBossReaction('root-titan',{...ctx,history:samples.find(h=>D.planBossReaction('root-titan',{...ctx,history:h})?.type)});
assert.equal(plan.targetIndex,2);const dead={...ctx.enemies[1],alive:false,hp:0};
const another={...ctx.enemies[1],index:3};
assert.equal(D.bossReactionOutcome(plan,ctx.enemy,[ctx.enemy,dead,another]).amount,0,'no stealth retarget or resurrection');
const shell=D.BOSS_REACTIONS['bone-colossus'];
const shieldPlan=D.planBossReaction('bone-colossus',{...ctx,history:samples.find(h=>D.planBossReaction('bone-colossus',{...ctx,history:h})?.type)});
assert.ok(D.bossReactionOutcome(shieldPlan,ctx.enemy,ctx.enemies).amount>0);
assert.equal(D.bossReactionOutcome(shieldPlan,{...ctx.enemy,shield:100},ctx.enemies).amount,0,'shield bounded, no stacking');
console.log('PASS 30 distinct boss response rules, reachability, stable cue, reload, cooldown, neutral history, phase/death boundaries, support targets and capped armor');
