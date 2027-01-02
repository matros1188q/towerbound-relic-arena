'use strict';
const assert=require('node:assert/strict');
const {createEngine}=require('../rpg-rework-v2.js');
const config=require('../configs/balance/bundle.json').configs;
function setup(stage,target,final,mode='boss'){
 let seq=0;const E=createEngine(structuredClone(config),{now:()=>1700000000000+seq++,random:()=>.31});
 E.createCharacter('QA exact XP receipt','duelist');const c=E.state.characters[0];
 // Identical authoritative state before each receipt (isolated synthetic fixture).
 c.progress.highestEver=stage-1;c.progress.currentStage=stage;c.run.active=true;
 E.beginStage(c.id,stage);E.setExpeditionEncounter(c.id,mode,true,mode==='boss');
 const b=c.run.stage;
 for(const role of ['poison','normal'])b.mobs.push({index:b.mobs.length,type:'normal',role,weakness:null,resistance:null,statMultiplier:1,poison:0,bleed:0,weak:0,vulnerable:0});b.count=b.mobs.length;
 if(final)b.killedIndices=b.mobs.map((_m,i)=>i).filter(i=>i!==target);
 const before={level:c.level,xp:c.xp,accountXp:E.state.account.xp,multiplier:E.xpMultiplier(c,stage,{}),silver:c.silver};
 const receipt=E.finishEnemy(c.id,{targetIndex:target});assert.equal(receipt.stageComplete,final);assert.equal(c.xp-before.xp,receipt.xp);
 return {before,xp:receipt.xp,ghost:E.friendRunGhostSummary(c.id),highest:c.progress.highestEver,receipt};
}
function pair(stage,target,mode){
 const partial=setup(stage,target,false,mode),final=setup(stage,target,true,mode);
 assert.deepEqual(final.before,partial.before,'same level, xp, account, multiplier and currency before receipt');
 assert.equal(partial.highest,stage-1);assert.equal(final.highest,stage);
 const x={target,stage,mode,partialXp:partial.xp,finalXp:final.xp,clearBonus:final.xp-partial.xp,multiplier:final.before.multiplier,partialGhost:partial.ghost,finalGhost:final.ghost};
 console.log('CLEAR_AWARD '+JSON.stringify(x));
 return x;
}
const a=pair(10,0,'boss'),b=pair(10,2,'boss'),ordinary=pair(9,2,'normal');
const clear=config.xp_curve.stage_clear_xp;
const expected=x=>Math.round((clear.base+x.stage*clear.per_stage+(x.mode==='boss'?clear.boss_bonus:0))*x.multiplier);
assert.equal(a.clearBonus,expected(a),'boss last clear bonus');
assert.equal(ordinary.clearBonus,expected(ordinary),'ordinary floor clear bonus');
const endBoss=pair(250,0,'boss'),endAdd=pair(250,2,'boss');
assert.equal(endBoss.partialGhost,null,'no premature ghost on boss alone');
assert.equal(endAdd.partialGhost,null,'no premature ghost on ordinary add');
assert.equal(endBoss.finalGhost?.outcome,'victory','boss last summit victory');
assert.equal(endBoss.finalGhost?.event_floor,250);
assert.equal(b.clearBonus,expected(b),'boss encounter bonus must not depend on final add');
assert.equal(endAdd.clearBonus,expected(endAdd),'summit clear bonus independent of last enemy');
assert.equal(endAdd.finalGhost?.outcome,'victory','summit final add must register victory');
assert.equal(endAdd.finalGhost?.event_floor,250);
console.log('PASS exact per-enemy isolated receipts and canonical boss clear award; no premature summit ghost, both kill orders');
