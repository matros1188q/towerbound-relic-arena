'use strict';
// Local engine only: no user/account access or persistence.
const assert=require('node:assert/strict'),path=require('node:path');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const clone=x=>JSON.parse(JSON.stringify(x));let tick=0;
const boot=(state,random=()=>.999999)=>createEngine(clone(config),{state,now:()=>1730000000000+tick++,random});
function hero(e,branch='poison',name='Артур'){const made=e.createCharacter(name,'assassin'),c=e.state.characters.find(x=>x.id===made.id);c.xp=Array.from({length:9},(_,i)=>e.requiredXp(i+1)).reduce((a,b)=>a+b,0);e.recalcLevel(c);e.chooseBranch(c.id,branch,0);c.run.active=true;c.run.playerHp=e.maxHp(c);return c;}
function stage(e,c,floor=10,final=true){c.progress.highestEver=Math.max(c.progress.highestEver,floor-1);c.progress.currentStage=floor;c.run.stage=null;c.run.active=true;c.run.playerHp=e.maxHp(c);e.beginStage(c.id,floor);if(final)e.setExpeditionEncounter(c.id,'boss',true,true);return c.run.stage;}
const offer=(e,c)=>e.getBossRelicOffer(c.id),claim=(e,c,o,id=o.available[0])=>e.claimRelic(c.id,id,o.id);
const tests=[];function check(name,fn){tests.push([name,fn]);}
check('actual completed boss, up to three eligible unique real options; no extra immediate reward',()=>{
 const e=boot(),c=hero(e);stage(e,c);const before=c.relics.slice(),r=e.finishEnemy(c.id,{targetIndex:0}),o=offer(e,c);assert(r.stageComplete);assert(o);assert.equal(o.stage,10);assert.equal(o.available.length,3);assert.equal(new Set(o.available).size,3);
 assert.deepEqual(o.available,r.relicChoices.map(x=>x.id));assert.deepEqual(c.relics,before);for(const id of o.available)assert(e.relicEligible(e.RELICS_DATABASE[id],c));
 const state=JSON.stringify(e.state);for(let n=0;n<10;n++)assert.deepEqual(offer(e,c),o);assert.equal(JSON.stringify(e.state),state);
});
check('boss first, surviving summoned add last: no premature offer; one guaranteed original choice after final kill',()=>{
 const e=boot(),c=hero(e),s=stage(e,c);s.mobs.push({...s.mobs[0],index:1,type:'normal',role:'normal'});s.count=2;
 assert.equal(e.finishEnemy(c.id,{targetIndex:0}).stageComplete,false);assert.equal(offer(e,c),null);
 const r=e.finishEnemy(c.id,{targetIndex:1});assert(r.stageComplete);const o=offer(e,c);assert.equal(o.available.length,3);assert.equal(r.relicChoices.length,3);
 assert.throws(()=>e.finishEnemy(c.id,{targetIndex:1}),/активного/);assert.deepEqual(offer(e,c),o);
});
check('persisted exact offer survives reload; wrong token or option has no effect; claim once',()=>{
 let e=boot(),c=hero(e);stage(e,c);e.finishEnemy(c.id,{targetIndex:0});let o=offer(e,c),id=c.id;
 e=boot(clone(e.state));c=e.state.characters.find(x=>x.id===id);assert.deepEqual(offer(e,c),o);
 const before=JSON.stringify(e.state);assert.throws(()=>e.claimRelic(id,o.available[0],'wrong'),/устарело/);assert.throws(()=>claim(e,c,o,'another'),/не входит/);assert.equal(JSON.stringify(e.state),before);
 const relic=claim(e,c,o);assert.equal(relic.id,o.available[0]);assert.equal(c.relics.filter(x=>x===relic.id).length,1);assert.equal(offer(e,c),null);
 assert.throws(()=>claim(e,c,o));assert.equal(c.relics.filter(x=>x===relic.id).length,1);
});
check('old pending choices migrate once with stable token, no new reward or retroactive offer',()=>{
 const e=boot(),c=hero(e);assert.equal(offer(e,c),null);c.progress.highestEver=250;assert.equal(offer(e,c),null);
 c.run.pendingRelicChoices=['steel_heart','assassin_poison_relic'];const before=c.relics.slice(),o=offer(e,c);assert.equal(o.stage,null);assert.deepEqual(o.available,c.run.pendingRelicChoices);assert.deepEqual(c.relics,before);assert.equal(offer(e,c).id,o.id);
 claim(e,c,o);assert.equal(offer(e,c),null);
});
check('new boss cannot overwrite unresolved prior offer; one later fresh receipt invalidates old token',()=>{
 const e=boot(),c=hero(e);stage(e,c);e.finishEnemy(c.id,{targetIndex:0});const old=offer(e,c);
 stage(e,c,20);const r=e.finishEnemy(c.id,{targetIndex:0});assert.equal(r.relicChoices.length,0);assert.deepEqual(offer(e,c),old);
 claim(e,c,old);stage(e,c,30);e.finishEnemy(c.id,{targetIndex:0});const latest=offer(e,c);assert.notEqual(latest.id,old.id);assert.throws(()=>e.claimRelic(c.id,latest.available[0],old.id),/устарело/);assert.deepEqual(offer(e,c),latest);
});
check('non-final/ordinary/quick/temporary/auto encounters never produce new boss offers',()=>{
 for(const change of [s=>{s.expeditionFinal=false;},s=>{s.expeditionRoute='swift';},s=>{s.temporaryEncounterType='training';},s=>{s.temporaryEncounterType='dailyBoss';},s=>{s.temporaryEncounterType='guildRaid';},s=>{s.mobs[0].type='normal';}]){
  const e=boot(),c=hero(e),s=stage(e,c);change(s);e.finishEnemy(c.id,{targetIndex:0});assert.equal(offer(e,c),null);
 }
 const e=boot(),c=hero(e);c.progress.highestEver=40;c.progress.currentStage=1;c.run.mapEvents={1:null};e.beginAutoReplayStage(c.id);const s=c.run.stage;for(let i=0;i<s.mobs.length;i++)e.finishEnemy(c.id,{targetIndex:i});assert.equal(offer(e,c),null);
});
check('only current compatible unowned relics offered; exhausted pool does not invent a bonus item',()=>{
 const e=boot(),c=hero(e);c.relics=Object.values(e.RELICS_DATABASE).filter(r=>e.relicEligible(r,c)).map(r=>r.id);
 stage(e,c);const reward=e.finishEnemy(c.id,{targetIndex:0});assert.equal(reward.relicChoices.length,0);assert.equal(offer(e,c),null);
 c.run.pendingRelicChoices=['steel_heart','assassin_bleed_relic'];const o=offer(e,c);assert.deepEqual(o.available,[]);assert.throws(()=>claim(e,c,o,'steel_heart'));assert.throws(()=>e.dismissUnavailableBossRelicOffer(c.id,'wrong'));assert(e.dismissUnavailableBossRelicOffer(c.id,o.id));assert.equal(offer(e,c),null);
});
check('legacy/respec invalid choice can be filtered, not re-rolled, never dismiss valid item',()=>{
 const e=boot(),c=hero(e);c.run.pendingRelicChoices=['assassin_poison_relic','steel_heart'];const o=offer(e,c);assert.equal(o.available.length,2);
 e.chooseBranch(c.id,'bleed',0);const now=offer(e,c);assert.equal(now.id,o.id);assert.deepEqual(now.available,['steel_heart']);assert.throws(()=>claim(e,c,now,'assassin_poison_relic'),/специализац/);assert.throws(()=>e.dismissUnavailableBossRelicOffer(c.id,now.id));claim(e,c,now);
});
check('character isolation, exact offer ID differs even for same class and floor',()=>{
 const e=boot(),a=hero(e);stage(e,a);e.finishEnemy(a.id,{targetIndex:0});const oa=offer(e,a),b=hero(e,'poison','Друг');stage(e,b);e.finishEnemy(b.id,{targetIndex:0});const ob=offer(e,b);
 assert.notEqual(oa.id,ob.id);assert.throws(()=>e.claimRelic(b.id,ob.available[0],oa.id),/устарело/);claim(e,b,ob);assert.deepEqual(offer(e,a),oa);
});
check('ordinary boss gold, XP, equipment odds and drops identical against unmodified core',()=>{
 const oldRoot=process.env.TB_OLD_ROOT;if(!oldRoot)return;
 const old=require(path.join(oldRoot,'rpg-rework-v2.js')).createEngine;
 let rand=0;const sequence=()=>((rand++*31)%997)/997;
 const source=boot();const c=hero(source);stage(source,c,150);const data=clone(source.state);
 let time=0;const opt=()=>({state:clone(data),now:()=>1730000200000+time++,random:sequence});
 const a=old(clone(config),opt());rand=0;time=0;const b=createEngine(clone(config),opt());
 rand=0;time=0;const ra=a.finishEnemy(c.id,{targetIndex:0});const oldCalls=rand;rand=0;time=0;const rb=b.finishEnemy(c.id,{targetIndex:0});assert.equal(rand,oldCalls);
 assert.deepEqual(rb,ra);const snap=engine=>{const state=clone(engine.state),h=state.characters.find(x=>x.id===c.id);delete h.relicRewardOfferSerial;delete h.run.pendingRelicOffer;return state;};assert.deepEqual(snap(b),snap(a));
});
let errors=0;for(const [name,fn] of tests){try{fn();console.log('PASS',name)}catch(e){errors++;console.error('FAIL',name,e.stack)}}if(errors)process.exitCode=1;
