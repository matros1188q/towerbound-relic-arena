'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TOWERBOUND_REPO||process.cwd(),ui=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),cloud=fs.readFileSync(path.join(root,'towerbound-cloud.js'),'utf8'),api=require(path.join(root,'towerbound-diagnostics.js'));
const part=(source,a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return source.slice(i,j);};
const helpers=part(ui,' function diagnosticFlags(mode){','function accountSettingsMarkup(){');
function fixture(){
 const state={characters:[{id:'secret-hero',name:'private-name',run:{},silver:100}],account:{settings:{},email:'private@example.com'}},canonical=JSON.stringify(state);
 let storageValue=canonical,rendered=0,reloaded=0,focus=0,select=0,copy=null,resolveCopy=null,rejectCopy=null;
 const j=api.createDiagnosticJournal({now:()=>1700000000000,release:1590}),status={isConnected:true,textContent:''},report={isConnected:true,hidden:true,value:'',focus(){focus++},select(){select++}},panel={open:false,querySelector:s=>s.includes('status')?status:report};
 let cloudFlags={known:true,dirty:false,syncing:false,restoring:false,conflict:false,authBusy:false},onlineFlags={known:true,pending:false},overlay=false;
 const ctx=vm.createContext({window:{TowerboundErrorJournal:{...j,recoveryDecision:api.recoveryDecision,attemptRecovery:api.attemptRecovery},TowerboundCloud:{recoveryStatus:()=>cloudFlags},TowerboundOnline:{recoveryStatus:()=>onlineFlags},location:{reload(){reloaded++}}},
  engine:{state},live:()=>ctx.engine?state.characters[0]:null,screen:'profile',profileTab:'account',document:{hidden:false,querySelector:()=>overlay?{}:null},
  root:{querySelector:()=>panel},localStorage:{getItem:k=>{assert.equal(k,'tb-rpg-v2');return storageValue;},setItem(){throw Error('recovery cannot save');},removeItem(){throw Error('recovery cannot clear');}},
  navigator:{clipboard:{writeText(v){copy=v;return new Promise((a,b)=>{resolveCopy=a;rejectCopy=b;});}}},
  diagnosticBootFailed:false,diagnosticLocalWriteObserved:false,diagnosticLocalSaveFailed:false,diagnosticRecoveryBusy:false,
  pendingCardAction:null,pendingCardTimer:null,enemyTurnTicket:null,pendingTimer:null,battle:null,trainingSession:null,guildRaid:null,dailyBossSession:null,towerFloorSession:null,autoReplaySession:null,expeditionBattleStarting:false,pvpSearchOperation:null,postBattleSummary:null,dialogOpen:false,activityScreen:null,render(){rendered++}
 });
 vm.runInContext(helpers,ctx);return{ctx,state,canonical,j,status,report,panel,cloudFlags,onlineFlags,counts:()=>({rendered,reloaded,focus,select}),storage:set=>storageValue=set,copy:()=>copy,reject:()=>rejectCopy(Error('private@example.com https://bad.test/?token=abc')),resolve:()=>resolveCopy(),overlay:b=>overlay=b};
}
test('real UI recovery callback rerenders idle account only; hard reload requires exact local commit and fresh clean cloud flags',()=>{
 const f=fixture(),before=JSON.stringify(f.state);f.ctx.handleDiagnosticAction('rerender');assert.equal(f.counts().rendered,1);assert.equal(JSON.stringify(f.state),before);assert.equal(f.counts().reloaded,0);
 f.storage('{}');f.ctx.handleDiagnosticAction('reload');assert.equal(f.counts().reloaded,0);assert.match(f.status.textContent,/Сохранение ещё не подтверждено/);
 f.storage(f.canonical);f.cloudFlags.syncing=true;f.ctx.handleDiagnosticAction('reload');assert.equal(f.counts().reloaded,0);f.cloudFlags.syncing=false;
 f.ctx.handleDiagnosticAction('reload');assert.equal(f.counts().reloaded,1);assert.equal(JSON.stringify(f.state),before);
});
test('real UI blocks pending card/timer, queued enemy, active battle, temporary, quest/reward, online/unknown cloud, auth conflict without side effects',()=>{
 const f=fixture();for(const key of ['pendingCardAction','pendingCardTimer','enemyTurnTicket','pendingTimer','battle','trainingSession','guildRaid','dailyBossSession','towerFloorSession','autoReplaySession','expeditionBattleStarting','pvpSearchOperation','postBattleSummary','dialogOpen','activityScreen','diagnosticLocalSaveFailed']){
  const old=f.ctx[key];f.ctx[key]=key==='postBattleSummary'?{ready:true}:true;f.ctx.handleDiagnosticAction('reload');f.ctx.handleDiagnosticAction('rerender');assert.equal(f.counts().reloaded,0,key);assert.equal(f.counts().rendered,0,key);f.ctx[key]=old;
 }
 f.state.characters[0].pendingCardReward=[{}];f.ctx.handleDiagnosticAction('reload');assert.equal(f.counts().reloaded,0);delete f.state.characters[0].pendingCardReward;
 f.onlineFlags.pending=true;f.ctx.handleDiagnosticAction('rerender');assert.equal(f.counts().rendered,0);f.onlineFlags.pending=false;
 for(const key of ['dirty','syncing','restoring','conflict','authBusy']){f.cloudFlags[key]=true;f.ctx.handleDiagnosticAction('reload');assert.equal(f.counts().reloaded,0,key);f.cloudFlags[key]=false;}
 delete f.cloudFlags.syncing;f.ctx.handleDiagnosticAction('reload');assert.equal(f.counts().reloaded,0);
});
test('startup retry guarded, no in-memory state overwritten or recovery reload fallback',()=>{
 const f=fixture();f.ctx.engine=null;f.ctx.diagnosticBootFailed=true;f.ctx.screen='characters';f.cloudFlags.authBusy=true;f.ctx.handleDiagnosticAction('reload');assert.equal(f.counts().reloaded,0);
 f.cloudFlags.authBusy=false;f.ctx.handleDiagnosticAction('reload');assert.equal(f.counts().reloaded,1);
 f.ctx.diagnosticLocalWriteObserved=true;f.ctx.handleDiagnosticAction('reload');assert.equal(f.counts().reloaded,1);
});
test('report displayed locally; explicit clipboard failure manual fallback, stale async callback does not change detached UI',async()=>{
 const f=fixture();f.j.record('CLOUD_SAVE_FAILED',{error:{message:'private@example.com https://bad.test/?token=abc'},screen:'map'});f.ctx.handleDiagnosticAction('report');assert.equal(f.copy(),null);assert.ok(!f.report.value.includes('private@example.com'));assert.ok(!f.report.value.includes('token=abc'));
 f.ctx.handleDiagnosticAction('copy');assert.match(f.copy(),/CLOUD_SAVE_FAILED/);f.reject();await new Promise(setImmediate);assert.equal(f.counts().select,1);assert.match(f.status.textContent,/вручную/);
 f.ctx.handleDiagnosticAction('copy');f.status.isConnected=false;f.report.isConnected=false;const old=f.status.textContent;f.reject();await new Promise(setImmediate);assert.equal(f.counts().select,1);assert.equal(f.status.textContent,old);
});
test('cloud recovery flags reflect real queued/active async even with dirty false, tracked public ops stay busy until settlement',async()=>{
 const source=part(cloud,'let diagnosticAuthTasks=0','let resolveCloudBootstrap;');
 const ctx=vm.createContext({authInitialized:true,dirty:false,syncing:false,restoring:false,conflict:false,pendingConflict:null,sessionBusy:false,session:{user:{id:'never export'}},savesReady:true});vm.runInContext(source+'\nthis.track=trackedCloud;',ctx);
 assert.equal(ctx.cloudRecoveryStatus().known,true);assert.equal(ctx.cloudRecoveryStatus().syncing,false);ctx.syncing=true;assert.equal(ctx.cloudRecoveryStatus().syncing,true);ctx.syncing=false;
 let release;const job=ctx.track(()=>new Promise(r=>release=r))();assert.equal(ctx.cloudRecoveryStatus().authBusy,true);release(true);await job;assert.equal(ctx.cloudRecoveryStatus().authBusy,false);
 const text=JSON.stringify(ctx.cloudRecoveryStatus());assert.doesNotMatch(text,/never export|user|id|revision/i);
});
test('diagnostic clicks are trusted capture, never trigger the generic gameplay autosave',()=>{
 assert.match(ui,/dataset\.diagnosticAction\);\},true\);/);
 assert.match(ui,/event\.stopImmediatePropagation\(\);if\(event\.isTrusted===true\)handleDiagnosticAction/);
 const capture=ui.match(/^ root\.addEventListener\("click",event=>\{const target=event\.target\?\.closest\?\.\("\[data-diagnostic-action\]"\).*?\},true\);$/m)?.[0];assert.ok(capture,'actual trusted capture listener');
 const autosave=part(ui,' // Safety net for every in-game button',' async function handleShopAction(');
 const handlers=[],jobs=[],actions=[];let saves=0;
 const root={contains:x=>!!x,isConnected:true,addEventListener:(type,fn,capture)=>handlers.push({type,fn,capture})};
 const ctx=vm.createContext({root,engine:{state:{}},queueMicrotask:fn=>jobs.push(fn),save:()=>saves++,handleDiagnosticAction:id=>actions.push(id)});
 vm.runInContext(capture+'\n'+autosave,ctx);assert.equal(handlers.length,2);assert.equal(handlers[0].capture,true);
 const click=(attribute,trusted)=>{let stopped=false,prevented=false;const button={dataset:{diagnosticAction:'report'},disabled:false,hasAttribute:k=>k===attribute,closest:s=>s==='[data-diagnostic-action]'&&attribute!=='data-diagnostic-action'?null:button};const event={target:button,isTrusted:trusted,preventDefault(){prevented=true},stopImmediatePropagation(){stopped=true}};handlers[0].fn(event);handlers[1].fn(event);return{stopped,prevented};};
 assert.deepEqual(click('data-diagnostic-action',false),{stopped:true,prevented:true});assert.deepEqual(actions,[]);assert.equal(jobs.length,0);
 assert.deepEqual(click('data-diagnostic-action',true),{stopped:true,prevented:true});assert.deepEqual(actions,['report']);assert.equal(jobs.length,0,'even direct safety net call excludes diagnostic');
 assert.deepEqual(click('data-reforge-action',true),{stopped:false,prevented:false});assert.equal(jobs.length,0,'reforge has its own settlement');
 assert.deepEqual(click('data-gameplay-action',true),{stopped:false,prevented:false});assert.equal(jobs.length,1);jobs.shift()();assert.equal(saves,1);
});
test('actual online pending remains true for scheduled publish, season write and claim until RPC settles',async()=>{
 const source=fs.readFileSync(path.join(root,'towerbound-online.js'),'utf8'),timers=new Map();let seq=0,resolveRPC;
 const client={auth:{onAuthStateChange(){}},rpc:()=>new Promise(resolve=>resolveRPC=resolve)},cloud={client,session:{user:{id:'private-user'}},syncNow:async()=>true};
 const ctx=vm.createContext({window:{TowerboundCloud:cloud,TowerboundUtils:{clamp:x=>x}},console,setTimeout(fn){timers.set(++seq,fn);return seq},clearTimeout:id=>timers.delete(id)});
 vm.runInContext(source,ctx);const online=ctx.window.TowerboundOnline,drain=()=>{for(const [id,fn]of [...timers]){timers.delete(id);fn()}};
 assert.equal(online.recoveryStatus().pending,true,'initial scheduled publish');drain();assert.equal(online.recoveryStatus().pending,false);
 online.queuePublish();assert.equal(online.recoveryStatus().pending,true);drain();assert.equal(online.recoveryStatus().pending,false);
 const pub=online.publishSeasonRank();assert.equal(online.recoveryStatus().pending,true);await new Promise(setImmediate);resolveRPC({data:{verification:'cloud_snapshot_not_anticheat',record:{}},error:null});await pub;assert.equal(online.recoveryStatus().pending,false);
 const claim=online.claimSeasonRank(2);assert.equal(online.recoveryStatus().pending,true);resolveRPC({data:{seasonId:2,awardKey:'season_top10'},error:null});await claim;assert.equal(online.recoveryStatus().pending,false);
 assert.equal(JSON.stringify(online.recoveryStatus()),'{"known":true,"pending":false}');
});
