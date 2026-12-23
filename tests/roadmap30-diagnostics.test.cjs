'use strict';
// RED API/contract fixture. No user save, actual storage, network or browser session.
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path');
const repo=process.env.TOWERBOUND_REPO||process.cwd(),modulePath=path.join(repo,'towerbound-diagnostics.js');
function api(){assert.ok(fs.existsSync(modulePath),'RED: no bounded diagnostic module');return require(modulePath);}
const KEY='tb-diagnostics-v1';
function fixture({initial=null,quota=false}={}){const values=new Map(initial===null?[]:[[KEY,initial]]),writes=[],reads=[];let time=1700000000000;
 const storage={getItem:k=>{reads.push(k);assert.equal(k,KEY,'diagnostics never reads game save/auth state');return values.get(k)??null;},setItem(k,v){assert.equal(k,KEY,'diagnostics never writes game save/auth state');if(quota)throw Error('quota secret token=abc');writes.push([k,v]);values.set(k,v);},removeItem(){throw Error('must never clear storage');},clear(){throw Error('must never clear cache/save');}};
 const {createDiagnosticJournal}=api();assert.equal(typeof createDiagnosticJournal,'function');const j=createDiagnosticJournal({storage,now:()=>time,release:1587});return{j,writes,reads,values,tick:ms=>time+=ms};}
const hostile='person@example.com https://project.supabase.co/rest/v1/save?access_token=SENSITIVE JWT eyJhbGciOiJIUzI1NiJ9.abc.secret {"save_data":{"characters":[{"name":"SecretHero"}]}}';
function clean(text){for(const x of ['person@example.com','project.supabase.co','access_token','SENSITIVE','eyJhbGci','SecretHero','save_data','quota secret'])assert.ok(!text.includes(x),x+' leaked');}
const throwing={get message(){throw Error('must NEVER inspect raw message');},get stack(){throw Error('must NEVER inspect raw stack');},get url(){throw Error('must NEVER inspect URL');},name:'QuotaExceededError',code:'PGRST002'};
test('RED: allowlisted error codes only, ignore message/stack/URL/token/payload and unknown code',()=>{
 const f=fixture();f.j.record('LOCAL_WRITE_FAILED',{screen:'map',error:throwing,detail:hostile,url:hostile,session:hostile,save:hostile});
 f.j.record('CLOUD_SAVE_FAILED',{screen:hostile,error:{name:hostile,code:hostile,message:hostile,stack:hostile},text:hostile});
 f.j.record(hostile,{screen:'battle'});const report=f.j.formatReport();clean(report);for(const [,value]of f.writes)clean(value);
 const rows=f.j.entries();assert.equal(rows.length,2);assert.equal(rows[0].code,'LOCAL_WRITE_FAILED');assert.equal(rows[0].errorClass,'QuotaExceededError');assert.equal(rows[1].errorClass,'Other');assert.ok(rows[1].screen==='unknown'||!rows[1].screen);
 assert.ok(report.includes('LOCAL_WRITE_FAILED'));assert.ok(report.includes('1587'));
});
test('RED: poisoned preexisting journal sanitized again, bounded ring/repeat count and no storage side effects outside own key',()=>{
 const poisoned=JSON.stringify([{code:'CLOUD_SAVE_FAILED',screen:hostile,errorClass:hostile,detail:hostile,url:hostile,secret:hostile},{code:hostile,detail:hostile}]);
 const f=fixture({initial:poisoned});for(let i=0;i<100;i++){f.tick(61000);f.j.record('UI_RENDER_FAILED',{screen:i%2?'map':'battle',error:{name:'TypeError',message:hostile}});}
 assert.ok(f.j.entries().length<=32);assert.ok(f.j.formatReport().length<=8000);clean(f.j.formatReport());for(const [,v]of f.writes)clean(v);
 f.j.record('GLOBAL_ERROR',{screen:'map'});for(let i=0;i<300;i++)f.j.record('GLOBAL_ERROR',{screen:'map'});const last=f.j.entries().at(-1);assert.equal(last.code,'GLOBAL_ERROR');assert.ok(last.count<=99);
});
test('RED: broken diagnostic storage is nonfatal, uses memory, never removes/clears actual storage',()=>{
 const f=fixture({quota:true,initial:'not valid JSON '+hostile});assert.doesNotThrow(()=>f.j.record('LOCAL_READ_FAILED',{error:{name:'SyntaxError',message:hostile}}));assert.equal(f.j.entries().length,1);clean(f.j.formatReport());assert.equal(f.reads.every(k=>k===KEY),true);
});
const safe={runtimeReady:true,bootFailed:false,localCommitted:true,localSaveFailed:false,cardPending:false,enemyPending:false,battleBusy:false,temporarySession:false,autoReplay:false,expeditionStarting:false,pvpPending:false,rewardPending:false,commitPending:false,cloudKnown:true,cloudDirty:false,cloudSyncing:false,cloudRestoring:false,cloudConflict:false,authBusy:false,onlinePending:false,hidden:false};
test('RED: all pending flags block rerender AND reload, including ignored cloud dirty/conflict and missing status',()=>{
 const {recoveryDecision}=api();assert.equal(recoveryDecision('rerender',safe).allowed,true);assert.equal(recoveryDecision('reload',safe).allowed,true);
 for(const key of ['cardPending','enemyPending','battleBusy','temporarySession','autoReplay','expeditionStarting','pvpPending','rewardPending','commitPending','cloudDirty','cloudSyncing','cloudRestoring','cloudConflict','authBusy','onlinePending','hidden','localSaveFailed']){
  for(const mode of ['rerender','reload'])assert.equal(recoveryDecision(mode,{...safe,[key]:true}).allowed,false,key+' '+mode);
 }
 assert.equal(recoveryDecision('reload',{...safe,localCommitted:false}).allowed,false);assert.equal(recoveryDecision('reload',{...safe,cloudKnown:false}).allowed,false);
 assert.equal(recoveryDecision('reload',{...safe,cloudSyncing:undefined}).allowed,false);assert.equal(recoveryDecision('reload',{...safe,runtimeReady:false}).allowed,false);assert.equal(recoveryDecision('reset',safe).allowed,false);
});
test('RED: explicit recovery only, re-evaluates state at click and calls precisely one safe callback; no reload fallback from failed render',()=>{
 const {attemptRecovery}=api();let calls=[];
 const callbacks={rerender:()=>calls.push('rerender'),reload:()=>calls.push('reload')};
 assert.equal(attemptRecovery('rerender',()=>({...safe,cardPending:true}),callbacks).allowed,false);assert.deepEqual(calls,[]);
 assert.equal(attemptRecovery('rerender',()=>safe,callbacks).allowed,true);assert.deepEqual(calls,['rerender']);
 const fail=attemptRecovery('rerender',()=>safe,{rerender(){throw Error(hostile)},reload(){calls.push('BAD reload')}});assert.equal(fail.allowed,false);clean(JSON.stringify(fail));assert.deepEqual(calls,['rerender']);
 assert.equal(attemptRecovery('reload',()=>({...safe,cloudDirty:true}),callbacks).allowed,false);assert.deepEqual(calls,['rerender']);
});
test('baseline: existing exclusive watchdog remains in current UI and request recovery does not reset storage',()=>{
 const ui=fs.readFileSync(path.join(repo,'rpg-rework-ui.js'),'utf8'),cloud=fs.readFileSync(path.join(repo,'towerbound-cloud.js'),'utf8');
 assert.match(ui,/function armEnemyQueueWatchdog\(/);assert.match(ui,/if\(ticket!==enemyTurnTicket\|\|ticket\.battle!==battle/);assert.match(ui,/function flushPendingCardAction\(/);assert.match(cloud,/if\(syncing\)await new Promise/);
});
test('browser installation does not collide with legacy inline TowerboundDiagnostics object',()=>{
 const vm=require('node:vm'),source=fs.readFileSync(modulePath,'utf8'),legacy={checks:{titleButton:true}},events=[];
 const window={document:{currentScript:{dataset:{release:'1597'}}},TowerboundDiagnostics:legacy,addEventListener:(name,fn)=>events.push([name,fn])};
 const ctx=vm.createContext({window});vm.runInContext(source,ctx);
 assert.equal(window.TowerboundDiagnostics,legacy,'legacy diagnostic API must remain intact');
 assert.equal(typeof window.TowerboundErrorJournal?.record,'function','new journal installs even when legacy API exists');
 window.TowerboundErrorJournal.record('GLOBAL_ERROR',{error:new Error('private data')});assert.equal(window.TowerboundErrorJournal.entries().length,1);assert.doesNotMatch(window.TowerboundErrorJournal.formatReport(),/private data/);
 assert.equal(events.length,2);
 vm.runInContext(source,ctx);assert.equal(events.length,2,'repeat load must not duplicate listeners');
});
