'use strict';
// RED acceptance fixture: real engine stage lifecycle only; no real user, storage or account.
const assert=require('node:assert/strict'),path=require('node:path');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..');
const {createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const clone=x=>JSON.parse(JSON.stringify(x));let tick=0;
const boot=state=>createEngine(clone(config),{state,now:()=>1730000000000+tick++,random:()=>.999999});
const failures=[];
function check(name,fn){try{fn();console.log('PASS',name);}catch(e){failures.push(name);console.error('FAIL',name,e.message)}}
function hero(e,name='Мастер',cls='assassin',branch='poison'){
 const made=e.createCharacter(name,cls),c=e.state.characters.find(x=>x.id===made.id);c.xp=Array.from({length:9},(_,i)=>e.requiredXp(i+1)).reduce((a,b)=>a+b,0);e.recalcLevel(c);e.chooseBranch(c.id,branch,0);c.run.active=true;c.run.playerHp=e.maxHp(c);return c;
}
function stage(e,c,floor,change){
 c.progress.highestEver=Math.max(c.progress.highestEver,floor-1);c.progress.currentStage=floor;c.run.stage=null;c.run.active=true;c.run.playerHp=e.maxHp(c);
 const p=e.beginStage(c.id,floor);if(change)change(c.run.stage,c);
 return p;
}
function finish(e,c){
 let result,lastStage=c.run.stage;const count=lastStage.mobs.length;
 for(let i=0;i<count;i++)result=e.finishEnemy(c.id,{targetIndex:i});
 return result;
}
function mastery(e,c){
 assert.equal(typeof e.getClassMastery,'function','new public pure class mastery snapshot required');
 const before=JSON.stringify(e.state),p=e.getClassMastery(c.id);assert.equal(JSON.stringify(e.state),before,'view must not initialize or mutate live state');return p;
}
// Proposed API receipts [{id:'normal:10',stage:10,mode:'normal',branch:'poison'}], rank and thresholds all derived.
const ids=x=>x.receipts.map(r=>r.id).sort();
check('legacy save/forged counters and progress do not fabricate historical receipts',()=>{
 const e=boot(),c=hero(e);c.progress.highestEver=250;c.stats.boss_kills=500;c.stats.kills=5000;c.xp=1e6;
 assert.deepEqual(ids(mastery(e,c)),[]);
});
check('partial enemy kills and non-boss stage never award mastery; one actual boss floor creates one receipt',()=>{
 const e=boot(),c=hero(e);
 stage(e,c,1);finish(e,c);assert.deepEqual(ids(mastery(e,c)),[]);
 stage(e,c,10);const first=c.run.stage.mobs.length;assert.ok(first>0);
 const result=finish(e,c);assert.equal(result.stageComplete,true);
 const p=mastery(e,c);assert.deepEqual(ids(p),['normal:10']);assert.equal(p.receipts[0].branch,'poison');
 const before=JSON.stringify(e.state);assert.throws(()=>e.finishEnemy(c.id,{targetIndex:0}));assert.equal(JSON.stringify(e.state),before,'duplicate reward callback must not create another receipt');
});
check('real boss killed before final add does not grant early; final stage completion finds defeated boss',()=>{
 const e=boot(),c=hero(e);stage(e,c,10);
 const st=c.run.stage,bossIndex=st.mobs.findIndex(m=>m.type==='boss');assert.ok(bossIndex>=0);
 if(st.mobs.length===1){st.mobs.push({...st.mobs[0],index:1,type:'normal',role:'normal'});st.count=2;}
 const first=e.finishEnemy(c.id,{targetIndex:bossIndex});assert.equal(first.stageComplete,false);assert.deepEqual(ids(mastery(e,c)),[]);
 for(let i=0;i<st.mobs.length;i++)if(i!==bossIndex)e.finishEnemy(c.id,{targetIndex:i});
 assert.deepEqual(ids(mastery(e,c)),['normal:10']);
});
check('same boss floor and specialization respec cannot farm rank; another unique floor counts',()=>{
 const e=boot(),c=hero(e);stage(e,c,10);finish(e,c);
 e.chooseBranch(c.id,'bleed',0);stage(e,c,10);finish(e,c);assert.deepEqual(ids(mastery(e,c)),['normal:10']);assert.equal(mastery(e,c).receipts[0].branch,'poison');
 stage(e,c,20);finish(e,c);assert.deepEqual(ids(mastery(e,c)),['normal:10','normal:20']);
 assert.equal(mastery(e,c).receipts.find(x=>x.stage===20).branch,'bleed');
});
check('normal and heroic lanes distinct; preserve across save reload and restart; reset identity is new',()=>{
 let e=boot(),c=hero(e);stage(e,c,10);finish(e,c);c.heroic=true;stage(e,c,10);finish(e,c);
 const original=mastery(e,c);assert.deepEqual(ids(original),['heroic:10','normal:10']);
 const id=c.id;e=boot(clone(e.state));c=e.state.characters.find(x=>x.id===id);assert.deepEqual(mastery(e,c),original);
 c.run.pendingRelicChoices=null;e.voluntaryRestart(c.id);assert.deepEqual(mastery(e,c),original);
 const other=hero(e,'Друг');assert.deepEqual(ids(mastery(e,other)),[]);
 const created=e.resetCharacter(c.id,c.name,true),fresh=e.state.characters.find(x=>x.id===created.id);assert.notEqual(fresh.id,id);assert.deepEqual(ids(mastery(e,fresh)),[]);assert.deepEqual(ids(mastery(e,other)),[]);
});
check('temporary, swift, non-final, non-boss and no-branch fixtures cannot grant mastery',()=>{
 for(const change of [s=>{s.temporaryEncounterType='training';},s=>{s.temporaryEncounterType='guildRaid';},s=>{s.temporaryEncounterType='dailyBoss';},s=>{s.expedition=true;s.expeditionFinal=true;s.expeditionRoute='swift';},s=>{s.expedition=true;s.expeditionFinal=false;},s=>{for(const m of s.mobs)m.type='normal';},(s,c)=>{c.branch=null;}]){
   const e=boot(),c=hero(e);stage(e,c,10,change);finish(e,c);assert.deepEqual(ids(mastery(e,c)),[]);
 }
});
check('branch is frozen at stage start; mid-combat respec cannot misattribute mastery',()=>{
 const e=boot(),c=hero(e);stage(e,c,10);try{e.chooseBranch(c.id,'bleed',0);}catch(_){}const changed=c.branch!=='poison';finish(e,c);
 if(changed)assert.deepEqual(ids(mastery(e,c)),[],'changed loadout/branch cannot earn mislabeled historical receipt');
 else assert.equal(mastery(e,c).receipts[0].branch,'poison');
});
check('actual XP-only active auto replay does not grant mastery',()=>{
 const e=boot(),c=hero(e);c.progress.highestEver=40;c.progress.currentStage=1;c.run.mapEvents={1:null};
 e.beginAutoReplayStage(c.id);finish(e,c);assert.deepEqual(ids(mastery(e,c)),[]);
});
check('mastery view and rank threshold have no independent XP, silver, talent or account reward',()=>{
 const e=boot(),c=hero(e);stage(e,c,10);finish(e,c);
 const before=clone({xp:c.xp,silver:c.silver,talents:c.talents,talentPoints:c.talentPoints,account:e.state.account,gear:c.gear,bag:c.bag});
 const p=mastery(e,c);assert.ok(p.rank!==undefined,'rank presentation exists');
 for(let i=0;i<5;i++)assert.deepEqual(mastery(e,c),p);
 assert.deepEqual(clone({xp:c.xp,silver:c.silver,talents:c.talents,talentPoints:c.talentPoints,account:e.state.account,gear:c.gear,bag:c.bag}),before);
});
check('same ordinary boss reward, with and without a newly awarded mastery receipt',()=>{
 const source=boot(),c=hero(source);stage(source,c,10);finish(source,c);assert.deepEqual(ids(mastery(source,c)),['normal:10']);
 stage(source,c,10);const previous=clone(source.state),fresh=clone(previous);delete fresh.characters.find(x=>x.id===c.id).classMastery;
 const branch=state=>createEngine(clone(config),{state,now:()=>1730000010000,random:()=>.999999});
 const a=branch(previous),b=branch(fresh),heroA=a.state.characters.find(x=>x.id===c.id),heroB=b.state.characters.find(x=>x.id===c.id);
 const rewardA=finish(a,heroA),rewardB=finish(b,heroB);
 for(const key of ['xp','silver','loot','autoEquipped','progress','playerHp','relicChoices'])assert.deepEqual(rewardA[key],rewardB[key],key+' ordinary reward identical regardless of receipt');
 assert.deepEqual(ids(mastery(a,heroA)),['normal:10']);assert.deepEqual(ids(mastery(b,heroB)),['normal:10']);
 const economic=e=>{const state=clone(e.state);delete state.characters.find(x=>x.id===c.id).classMastery;return state;};
 assert.deepEqual(economic(a),economic(b),'only journal may change, no other account, character, gear, currency or progression difference');
});
check('real expedition final boss and reload snapshot count only once, not route combat',()=>{
 let e=boot(),c=hero(e);stage(e,c,10);
 e.setExpeditionEncounter(c.id,'elite',false,false);finish(e,c);assert.deepEqual(ids(mastery(e,c)),[]);
 e.setExpeditionEncounter(c.id,'boss',true,true);const id=c.id;
 e=boot(clone(e.state));c=e.state.characters.find(x=>x.id===id);finish(e,c);
 assert.deepEqual(ids(mastery(e,c)),['normal:10']);
});
check('old active stage without start context is never retrospectively credited',()=>{
 const e=boot(),c=hero(e);stage(e,c,10);delete c.run.stage.masteryContext;finish(e,c);assert.deepEqual(ids(mastery(e,c)),[]);
});
check('normal and heroic milestones, bounded malformed journal normalization and pure view',()=>{
 const e=boot(),c=hero(e);
 for(let floor=10;floor<=50;floor+=10){stage(e,c,floor);finish(e,c);}
 let p=mastery(e,c);assert.equal(p.rank,'Адепт');assert.equal(p.normal,5);assert.equal(p.heroic,0);assert.equal(p.capacity,25);
 c.heroic=true;for(let floor=10;floor<=30;floor+=10){stage(e,c,floor);finish(e,c);}
 p=mastery(e,c);assert.equal(p.rank,'Мастер-герой');assert.equal(p.heroic,3);assert.equal(p.branches.find(x=>x.branch==='poison').normal,5);
 const valid=p.receipts;const invalid=[null,{...valid[0],id:'mislabel'},{...valid[0],stage:11,id:'normal:11'},{...valid[0],stage:260,id:'normal:260'},{...valid[0],branch:'foreign'},valid[0]];
 c.classMastery.receipts.push(...invalid);assert.deepEqual(mastery(e,c),p);
 stage(e,c,40);finish(e,c);assert.equal(c.classMastery.receipts.length,9);assert.equal(mastery(e,c).heroic,4);
});
if(failures.length){console.error(failures.length+' failed acceptance cases');process.exitCode=1;}
