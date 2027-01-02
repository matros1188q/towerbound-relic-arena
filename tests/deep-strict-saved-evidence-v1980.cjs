'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createEngine}=require('../rpg-rework-v2.js'),config=require('../configs/balance/bundle.json').configs;
require('../tower-expedition-map.js');const API=globalThis.TowerboundExpeditionMap;
const ui=fs.readFileSync(path.join(__dirname,'../rpg-rework-ui.js'),'utf8');
const readFn=name=>{const i=ui.indexOf(' function '+name+'(');if(i<0)return '';const j=ui.indexOf('\n function ',i+11);assert.ok(j>i);return ui.slice(i,j);};
const repairAt=ui.lastIndexOf('const pendingCombat=active.run.stage.uiBattleSnapshot?.combatState;');
const bootStart=ui.lastIndexOf('    if(active?.run?.stage){',repairAt),bootEnd=ui.indexOf('    // Always land on character selection',repairAt);assert.ok(bootStart>=0&&bootEnd>bootStart);
const boot=ui.slice(bootStart,bootEnd);
function fixture(marker,dead=true){
 let seq=0;const E=createEngine(structuredClone(config),{now:()=>1700000000000+seq++,random:()=>.31});
 E.createCharacter('QA legacy raid','assassin');const c=E.state.characters[0];
 c.progress.highestEver=9;c.progress.currentStage=10;
 E.beginStage(c.id,10);E.setExpeditionEncounter(c.id,'boss',true,true);
 const st=c.run.stage;
 const map=API.createMap(10,'qa-restore',{bossEvery:10,chapters:config.chapters.chapters});c.run.expeditionMap=map;map.currentNodeId='boss';map.boss.status='current';
 st.uiBattleSnapshot={enemies:st.mobs.map((m,i)=>({...m,index:i,name:marker==='legacy-name'?'Древний Пожиратель':'QA boss',hp:dead?0:100,alive:!dead,dead})),combatState:marker==='combat-guild'?{guildRaid:true}:marker==='combat-daily'?{dailyBoss:true}:{},cardState:{}};
 if(['guildRaid','dailyBoss','tower'].includes(marker))st.temporaryEncounterType=marker;
 if(marker==='marker-no-snapshot'){st.temporaryEncounterType='guildRaid';delete st.uiBattleSnapshot;}
 if(marker==='legacy-shape'){const node=map.nodes.find(n=>n.type==='battle');assert.ok(node);map.currentNodeId=node.id;node.status='current';}
 return {E,c,map,st};
}
const economic=c=>JSON.parse(JSON.stringify({progress:c.progress,xp:c.xp,silver:c.silver,gear:c.gear,bag:c.bag,relics:c.relics,stats:c.stats,map:c.run.expeditionMap}));
function execute(E,c,mode){
 let saves=0,settles=0;const ctx=vm.createContext({engine:E,window:{TowerboundExpeditionMap:API},console,notify(){},save(){saves++},releaseCardTheft(){},releaseCombatManeuvers(){},autoReplayDead:x=>!!x.run.rebirthOffer||x.run.playerHp<=0,completePortalVictoryNode:(hero,map)=>{settles++;return API.completeCurrentNode(map)},battle:null,postBattleSummary:null,resumedBattle:false,active:c});
 vm.runInContext(readFn('discardTemporarySavedBattle')+'\n'+readFn('restoreSavedBattle')+'\nfunction qaBoot(active){'+boot+'}',ctx);
 if(mode==='boot')ctx.qaBoot(c);else ctx.restoreSavedBattle(c);
 return{saves,settles};
}
// A dead/hidden presentation flag is not an authoritative HP receipt. Null, absent,
 // and string HP must never be converted into a zero-HP kill.
const malformed=[
 {label:"alive-false-positive",hp:500,alive:false,dead:false},
 {label:"dead-true-positive",hp:500,alive:true,dead:true},
 {label:"null",hp:null,alive:false,dead:true},
 {label:"absent",alive:false,dead:true},
 {label:"string-zero",hp:"0",alive:false,dead:true},
 {label:"nan",hp:NaN,alive:false,dead:true}
];
const evidenceRows=[];
for(const m of malformed)for(const mode of ["boot","restore","engine"]){
 const {E,c,st}=fixture("ordinary");const {label,...state}=m;st.uiBattleSnapshot.enemies=[{index:0,type:"boss",...state}];const before=economic(c);let outcome;
 if(mode==="engine")outcome=E.sanitizeActiveStage(c.id);else outcome=execute(E,c,mode);
 const after=economic(c);evidenceRows.push({label,mode,same:JSON.stringify(before)===JSON.stringify(after),stage:c.run.stage===st,killed:c.run.stage?.killedIndices,after:{xp:after.xp,silver:after.silver,floor:after.progress.currentStage},outcome});
}
console.log("MALFORMED_HP_EVIDENCE "+JSON.stringify(evidenceRows));
for(const r of evidenceRows){assert.equal(r.same,true,r.mode+" "+r.label+" cannot pay victory");assert.equal(r.stage,true,"canonical unfinished stage preserved");assert.deepEqual(r.killed,[]);}
for(const mode of ["boot","restore","engine"]){
 const {E,c,st}=fixture("ordinary");st.uiBattleSnapshot.enemies=[{index:0,type:"boss",hp:0,alive:true,dead:false}];const before=economic(c);
 if(mode==="engine")E.sanitizeActiveStage(c.id);else execute(E,c,mode);
 assert.equal(c.progress.highestEver,10,"numeric zero is sufficient even with stale alive flag");assert.ok(c.xp>before.xp);assert.equal(c.run.stage,null);
}
for(const priorPaid of [false,true]){
 const {E,c,st}=fixture("ordinary");st.mobs[0].fusionPartnerIndex=1;st.mobs.push({index:1,type:"normal",role:"normal",fusionLeaderIndex:0});st.count=2;
 if(priorPaid)E.finishEnemy(c.id,{targetIndex:0});
 st.uiBattleSnapshot.enemies=priorPaid?[{index:1,type:"normal",hp:500,alive:false,dead:false}]:[{index:0,type:"boss",hp:0,alive:true,dead:false},{index:1,type:"normal",hp:500,alive:false,dead:false}];
 const res=E.sanitizeActiveStage(c.id);assert.equal(res.completed,true);assert.equal(c.progress.highestEver,10);assert.equal(c.stats.kills,2,"real leader death/paid ledger authorizes exactly both originals");assert.deepEqual(res.processed,priorPaid?[1]:[0,1]);
}
console.log("PASS strict numeric zero/dead evidence, 18 malformed cases, real numeric zero, fusion original pair ledger preserved");
// Actual engine + exact production restore/boot snippets; incomplete visual snapshot is not a kill.
function partialFixture(missingCount,empty=false){
 const f=fixture("ordinary"),{E,c,st}=f;
 for(let i=0;i<missingCount;i++)st.mobs.push({index:st.mobs.length,type:"normal",role:"normal",statMultiplier:1});st.count=st.mobs.length;
 if(empty){E.finishEnemy(c.id,{targetIndex:0});st.uiBattleSnapshot={enemies:[],combatState:{},cardState:{}};}
 // Otherwise snapshot holds only real zero-HP boss, missing the unresolved adds.
 return f;
}
const incompleteRows=[];
for(const missing of [1,2])for(const mode of ["boot","restore"]){
 const f=partialFixture(missing),control=partialFixture(missing),{E,c,st}=f;
 control.E.finishEnemy(control.c.id,{targetIndex:0});const expected=economic(control.c);
 const r=execute(E,c,mode),after=economic(c);
 incompleteRows.push({missing,mode,expected:{xp:expected.xp,silver:expected.silver,floor:expected.progress.currentStage,items:expected.stats.items_found},after:{xp:after.xp,silver:after.silver,floor:after.progress.currentStage,items:after.stats.items_found},economicSame:JSON.stringify(expected)===JSON.stringify(after),stage:c.run.stage===st,killed:c.run.stage?.killedIndices,remaining:c.run.stage?.mobs?.length-(c.run.stage?.killedIndices?.length||0),snapshotCleared:!c.run.stage?.uiBattleSnapshot,settles:r.settles});
}
const zero=partialFixture(1,true),zeroBefore=economic(zero.c),zeroStage=zero.c.run.stage,zeroR=execute(zero.E,zero.c,"boot");
console.log("INCOMPLETE_RESTORE_CASES "+JSON.stringify(incompleteRows));
console.log("ZERO_SNAPSHOT "+JSON.stringify({same:JSON.stringify(economic(zero.c))===JSON.stringify(zeroBefore),stage:zero.c.run.stage===zeroStage,killed:zero.c.run.stage?.killedIndices,snapshotCleared:!zero.c.run.stage?.uiBattleSnapshot,settles:zeroR.settles}));
for(const r of incompleteRows){assert.equal(r.economicSame,true,"only actually documented boss kill may be paid");assert.equal(r.stage,true,"unfinished canonical encounter retained");assert.deepEqual(r.killed,[0]);assert.equal(r.remaining,r.missing);assert.equal(r.snapshotCleared,true);assert.equal(r.settles,0);}
assert.deepEqual(economic(zero.c),zeroBefore);assert.equal(zero.c.run.stage,zeroStage);assert.deepEqual(zero.c.run.stage.killedIndices,[0]);assert.equal(zero.c.run.stage.uiBattleSnapshot,undefined);
// Rebuild through actual production battle loader: paid normal-flow enemy stays dead and cannot repay.
const {E:cE,c:cc}=zero;const battle={stage:10,enemies:null,round:1};const ctx=vm.createContext({engine:cE,live:()=>cc,balance:config,battle,window:{},originalEnemyPacing:()=>true,restoreEnemyTransforms(){},planEnemyIntents(){},updateBossPhase(){return 1},trackStatusValue(){},statusSourceName(){return ""},logCombatEvent(){},notify(){}});
vm.runInContext(readFn("loadBattleEnemy"),ctx);ctx.loadBattleEnemy();
assert.equal(battle.enemies[0].alive,false);assert.equal(battle.enemies[0].hp,0);assert.equal(battle.enemies[1].alive,true);assert.equal(battle.targetIndex,1);
const paid=economic(cc);assert.throws(()=>cE.finishEnemy(cc.id,{targetIndex:0}),/уже повержен/);assert.deepEqual(economic(cc),paid);
const legitimate=cE.finishEnemy(cc.id,{targetIndex:1});assert.equal(legitimate.stageComplete,true);assert.equal(cc.progress.highestEver,10);assert.ok(cc.xp>paid.xp);assert.equal(cc.run.stage,null);
console.log("PASS paid mobs not rebuilt, unresolved enemy resumes and pays once only");
const deathRows=[];
for(const mode of ["boot","restore","engine"]){
 for(const type of ["hp-zero","rebirth-offer"]){
  const {E,c}=fixture("ordinary"),stage=c.run.stage;
  if(type==="hp-zero")c.run.playerHp=0;else c.run.rebirthOffer=true;
  const before=economic(c),progressBefore=c.progress.currentStage,checkpointBefore=JSON.stringify(c.run.snapshot);
  let result;
  if(mode==="engine")result=E.sanitizeActiveStage(c.id);else result=execute(E,c,mode);
  const after=economic(c);
  deathRows.push({mode,type,same:JSON.stringify(before)===JSON.stringify(after),before:{xp:before.xp,silver:before.silver,floor:progressBefore},after:{xp:after.xp,silver:after.silver,floor:after.progress.currentStage},stage:c.run.stage===stage,checkpoint:JSON.stringify(c.run.snapshot)===checkpointBefore,result});
 }
}
console.log("DEAD_RESTORE_CASES "+JSON.stringify(deathRows));
for(const d of deathRows){assert.equal(d.same,true,d.mode+" "+d.type+" must not settle victory after defeat");assert.equal(d.stage,true,"keep original defeated encounter for explicit recovery");assert.equal(d.checkpoint,true,"no replacement checkpoint on death");if(d.mode==="engine")assert.equal(d.result.dead,true);}
const labels=['guildRaid','dailyBoss','tower','combat-guild','combat-daily','legacy-name','legacy-shape','marker-no-snapshot'];
const rows=[];
for(const marker of labels){
 for(const mode of ['boot','restore']){
  const {E,c}=fixture(marker),before=economic(c),r=execute(E,c,mode),after=economic(c);
  const same=JSON.stringify(before)===JSON.stringify(after);
  rows.push({marker,mode,same,before:{xp:before.xp,silver:before.silver,floor:before.progress.currentStage,items:before.stats.items_found},after:{xp:after.xp,silver:after.silver,floor:after.progress.currentStage,items:after.stats.items_found},settles:r.settles,stage:!!c.run.stage,saves:r.saves});
 }
}
console.log('TEMPORARY_RESTORE_CASES '+JSON.stringify(rows));
for(const r of rows){assert.equal(r.same,true,r.marker+' '+r.mode+' must never settle as campaign');assert.equal(r.stage,false,'discard only stale temporary battle');assert.equal(r.settles,0,'temporary must not invoke expedition settlement');}
for(const marker of labels.filter(x=>['guildRaid','dailyBoss','tower','combat-guild','combat-daily','marker-no-snapshot'].includes(x))){
 const {E,c}=fixture(marker),before=economic(c),stage=c.run.stage,res=E.sanitizeActiveStage(c.id);
 assert.equal(res.temporary,true,'direct engine guard recognizes explicit '+marker);assert.equal(c.run.stage,stage,'engine reports temporary without paying or altering stage');assert.deepEqual(economic(c),before);
}
// Normal saved dead boss still receives actual XP/silver and floor progression exactly once.
const ordinary=fixture('ordinary'),pre=economic(ordinary.c);
execute(ordinary.E,ordinary.c,'boot');const post=economic(ordinary.c);
assert.equal(post.progress.highestEver,10);assert.equal(post.progress.currentStage,11);assert.ok(post.xp>pre.xp);assert.ok(post.silver>pre.silver);assert.equal(ordinary.c.run.stage,null);
execute(ordinary.E,ordinary.c,'boot');assert.deepEqual(economic(ordinary.c),post,'repeated startup does not duplicate reward');
console.log('PASS 16 temporary UI restore/boot cases, 6 direct engine guards, normal boss recovery conserved');
