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
