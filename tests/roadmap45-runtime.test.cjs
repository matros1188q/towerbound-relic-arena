'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),test=require('node:test');
const root=process.env.TB_ROOT||process.cwd(),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const clone=x=>JSON.parse(JSON.stringify(x));
function make({complete=true,legacyDuplicate=false}={}){let t=1700000000000;const e=createEngine(clone(config),{random:()=>.9,now:()=>++t});e.createCharacter('Relic QA','assassin');const c=e.state.characters[0];c.progress.highestEver=9;c.progress.currentStage=10;c.run.active=true;
 if(complete)c.relics=Object.values(e.RELICS_DATABASE).filter(r=>e.relicEligible(r,c)).map(r=>r.id);
 if(legacyDuplicate)c.relics.push('steel_heart');return{e,c}}
function finish({e,c},floor=10,opts={}){c.progress.currentStage=floor;let plan=e.beginStage(c.id,floor);if(opts.temp)c.run.stage.temporaryEncounterType=opts.temp;if(opts.swift){c.run.stage.expedition=true;c.run.stage.expeditionFinal=true;c.run.stage.expeditionRoute='swift'}let res;for(let i=0;i<plan.mobs.length;i++)res=e.finishEnemy(c.id,{targetIndex:i});return res}
function snapshot({e,c}){assert.equal(typeof e.getRelicRecyclingSnapshot,'function');return e.getRelicRecyclingSnapshot(c.id)}
function economy(c){return clone({xp:c.xp,silver:c.silver,gear:c.gear,bag:c.bag,relics:c.relics,checkpointRelics:c.run.snapshot?.relics,stats:c.stats,progress:c.progress})}
test('original normal boss still offers distinct unowned permanent relics, no echo',()=>{const f=make({complete:false});let res=finish(f);assert.equal(res.relicChoices.length,3);assert.equal(new Set(res.relicChoices.map(x=>x.id)).size,3);assert.ok(!res.relicEcho);const r=f.e.claimRelic(f.c.id,res.relicChoices[0].id);assert.ok(f.c.relics.includes(r.id));});
test('legacy getter is pure and no collection entry or old duplicate is salvageable',()=>{const f=make({legacyDuplicate:true}),before=JSON.stringify(f.e.state),r=snapshot(f);assert.equal(r.dust,0);assert.deepEqual(r.echoes,[]);assert.equal(JSON.stringify(f.e.state),before);assert.equal(typeof f.e.recycleRelicEcho,'function');assert.throws(()=>f.e.recycleRelicEcho(f.c.id,'steel_heart',{confirmed:true}));assert.equal(JSON.stringify(f.e.state),before);});
test('exhausted eligible pool on actual first boss win yields one inactive echo without duplicate ownership',()=>{const f=make({legacyDuplicate:true}),relics=clone(f.c.relics),res=finish(f);assert.equal(res.stageComplete,true);assert.equal(res.firstClear,true);assert.equal(res.relicChoices.length,0);assert.ok(res.relicEcho);const a=snapshot(f);assert.equal(a.echoes.length,1);assert.equal(a.dust,0);assert.equal(a.echoes[0].stage,10);assert.ok(relics.includes(a.echoes[0].relicId));assert.equal(a.echoes[0].id,res.relicEcho.id);assert.equal(a.echoes[0].recycled,false);assert.deepEqual(f.c.relics,relics);assert.deepEqual(f.c.run.snapshot.relics,relics);
 assert.throws(()=>f.e.finishEnemy(f.c.id,{targetIndex:0}));assert.equal(snapshot(f).echoes.length,1);});
test('echo explicit confirmation, lock and exact one-to-one recycle survive reload, economy and passives unchanged',()=>{const f=make({legacyDuplicate:true});finish(f);let echo=snapshot(f).echoes[0],before=economy(f.c),whole=JSON.stringify(f.e.state);assert.throws(()=>f.e.recycleRelicEcho(f.c.id,echo.id));assert.equal(JSON.stringify(f.e.state),whole);
 f.e.setRelicEchoLock(f.c.id,echo.id,true);whole=JSON.stringify(f.e.state);assert.throws(()=>f.e.recycleRelicEcho(f.c.id,echo.id,{confirmed:true}));assert.equal(JSON.stringify(f.e.state),whole);f.e.setRelicEchoLock(f.c.id,echo.id,false);
 const res=f.e.recycleRelicEcho(f.c.id,echo.id,{confirmed:true});assert.equal(res.quantity,1);assert.equal(snapshot(f).dust,1);assert.equal(snapshot(f).echoes[0].recycled,true);assert.deepEqual(economy(f.c),before);whole=JSON.stringify(f.e.state);assert.throws(()=>f.e.recycleRelicEcho(f.c.id,echo.id,{confirmed:true}));assert.equal(JSON.stringify(f.e.state),whole);
 const reloaded=createEngine(clone(config),{state:clone(f.e.state),random:()=>.9}),hero=reloaded.state.characters[0],q={e:reloaded,c:hero};assert.equal(snapshot(q).dust,1);assert.equal(snapshot(q).echoes[0].recycled,true);assert.throws(()=>reloaded.recycleRelicEcho(hero.id,echo.id,{confirmed:true}));assert.deepEqual(hero.relics,before.relics);
});
test('replay, swift route, temporary or normal enemy cannot mint echoes; character-local receipt cannot be claimed by another hero',()=>{for(const opts of [{replay:true},{swift:true},{temp:'training'},{temp:'dailyBoss'},{temp:'guildRaid'},{normal:true}]){const f=make();if(opts.replay)f.c.progress.highestEver=10;if(opts.normal)f.c.progress.highestEver=8;const result=finish(f,opts.normal?9:10,opts);assert.ok(!result.relicEcho,JSON.stringify(opts));assert.equal(snapshot(f).echoes.length,0);}
 const f=make();finish(f);const echo=snapshot(f).echoes[0];const other=f.e.createCharacter('Other','bishop'),otherHero=f.e.state.characters.find(x=>x.id===other.id);assert.throws(()=>f.e.recycleRelicEcho(otherHero.id,echo.id,{confirmed:true}));assert.equal(snapshot(f).dust,0);
});
test('all 25 genuine first boss floors bound lifetime receipt count/dust, no replay farming',()=>{
 const f=make();for(let stage=10;stage<=250;stage+=10){f.c.progress.highestEver=stage-1;const res=finish(f,stage);assert.ok(res.relicEcho,`missing echo at ${stage}`);f.e.recycleRelicEcho(f.c.id,res.relicEcho.id,{confirmed:true});}
 const r=snapshot(f);assert.equal(r.dust,25);assert.equal(r.echoes.length,25);assert.equal(new Set(r.echoes.map(x=>x.id)).size,25);assert.ok(r.echoes.every(x=>x.recycled));f.c.progress.highestEver=250;f.c.heroic=false;let second=finish(f,10);assert.ok(!second.relicEcho);assert.equal(snapshot(f).dust,25);assert.equal(snapshot(f).echoes.length,25);
});
test('active stage blocks recycle; malformed or duplicate echo identifiers fail closed',()=>{
 const f=make();finish(f);const echo=snapshot(f).echoes[0];f.e.beginStage(f.c.id,11);const before=JSON.stringify(f.e.state);assert.throws(()=>f.e.recycleRelicEcho(f.c.id,echo.id,{confirmed:true}));assert.equal(JSON.stringify(f.e.state),before);
 const other=make();finish(other);const real=snapshot(other).echoes[0];assert.throws(()=>other.e.recycleRelicEcho(other.c.id,'forged',{confirmed:true}));assert.equal(snapshot(other).dust,0);assert.equal(snapshot(other).echoes[0].id,real.id);
 other.c.relicRecycling.echoes.push({...other.c.relicRecycling.echoes[0]});const corrupted=JSON.stringify(other.e.state);assert.throws(()=>other.e.recycleRelicEcho(other.c.id,real.id,{confirmed:true}));assert.equal(JSON.stringify(other.e.state),corrupted);
});
test('malformed dust ledger/null is read-only fail closed and cannot salvage a real relic',()=>{
 for(const bad of [null,{version:1,dust:NaN,echoes:[]},{version:1,dust:1,echoes:[]},{version:1,dust:0,echoes:[{id:'forged',stage:10,relicId:'steel_heart',locked:false,recycled:false,createdAt:1}]}]){
  const f=make();f.c.relicRecycling=bad;const before=JSON.stringify(f.e.state);assert.equal(snapshot(f).valid,false);assert.throws(()=>f.e.recycleRelicEcho(f.c.id,'steel_heart',{confirmed:true}));assert.equal(JSON.stringify(f.e.state),before);
 }
});
test('checkpoint death and voluntary restart preserve earned/recycled receipts',()=>{
 const f=make({legacyDuplicate:true});const res=finish(f);f.e.recycleRelicEcho(f.c.id,res.relicEcho.id,{confirmed:true});const earned=snapshot(f);
 f.e.beginStage(f.c.id,11);f.c.run.playerHp=0;f.e.confirmDeath(f.c.id);assert.deepEqual(snapshot(f),earned);
 f.e.voluntaryRestart(f.c.id);assert.deepEqual(snapshot(f),earned);
});
test('same genuine reward RNG whether first clear mints an echo or a valid existing receipt prevents another',()=>{
 // Compare identical canonical encounters, not a temporary training scene:
 // the latter legitimately suppresses other first-clear reward draws.
 function rngFixture(earned){let calls=0,t=1700000000000;const e=createEngine(clone(config),{random:()=>{calls++;return .9},now:()=>++t});e.createCharacter('Relic QA','assassin');const c=e.state.characters[0];c.progress.highestEver=9;c.progress.currentStage=10;c.run.active=true;c.relics=Object.values(e.RELICS_DATABASE).filter(r=>e.relicEligible(r,c)).map(r=>r.id);
  if(earned){c.relicRecycling=clone(earned);assert.equal(snapshot({e,c}).valid,true,'existing receipt must be a genuine record for the same hero');}
  const start=calls,result=finish({e,c},10);return{draws:calls-start,result,economy:economy(c),ledger:clone(c.relicRecycling)};
 }
 const a=rngFixture(null),b=rngFixture(a.ledger);assert.ok(a.result.relicEcho);assert.ok(!b.result.relicEcho);assert.equal(a.draws,b.draws);assert.deepEqual(a.economy,b.economy);
});
