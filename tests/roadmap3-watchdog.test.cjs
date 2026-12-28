'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const src=fs.readFileSync(process.env.TB_WATCHDOG_UI||process.argv[2]||path.join(__dirname,'..','rpg-rework-ui.js'),'utf8');
const range=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)+start.length));
const body=range(' function clearEnemyQueueWatchdog(', ' function recoverBattleControl(')+range(' function resumeEnemyTurnQueue(', ' function advanceToPlayerTurn(');
const h={active:new Map(),all:new Map(),count:0,now:100,document:{hidden:false},window:{},calls:[],screen:'battle',battle:{enemyQueueToken:7,paused:false,enemies:[{index:0,hp:30,alive:true},{index:1,hp:30,alive:true}]},pendingTimer:null,pendingCardTimer:null,pendingCardAction:null,enemyTurnTicket:null,enemyQueueWatchdog:null};
h.Date={now:()=>h.now};h.setTimeout=(fn,delay)=>{const id=++h.count;const job={fn,delay};h.active.set(id,job);h.all.set(id,job);return id;};h.clearTimeout=id=>h.active.delete(id);
h.runEnemyTurnQueue=(queue,index,token)=>h.calls.push({index,token,enemy:queue[index]?.index});
vm.createContext(h);vm.runInContext(body,h);
const run=code=>vm.runInContext(code,h);
const invoke=(id,force=false)=>{const job=(force?h.all:h.active).get(id);assert.ok(job,'missing timer '+id);h.active.delete(id);job.fn();};
const schedule=(index=0,delay=500)=>run('scheduleEnemyTurnQueue(battle.enemies,'+index+',battle.enemyQueueToken,'+delay+')');
schedule();const primary=h.pendingTimer,backup=h.enemyQueueWatchdog;
assert.equal(h.active.get(primary).delay,500);assert.equal(h.active.get(backup).delay,2500);
invoke(primary);assert.equal(h.calls.length,1);assert.equal(h.active.size,0);invoke(backup,true);assert.equal(h.calls.length,1,'ordinary timer revoked watchdog');
// Simulate a lost main timer; watchdog gives the identical action ownership, then revokes stale callback.
schedule(1);const dropped=h.pendingTimer,watch=h.enemyQueueWatchdog;h.active.delete(dropped);invoke(watch);assert.equal(h.calls.length,2);assert.equal(h.calls.at(-1).index,1);invoke(dropped,true);assert.equal(h.calls.length,2,'stale ordinary timer cannot attack again');
// The initial banner delay shares the cancellable timer. Blur/resume replaces the ticket.
schedule(0,1100);const staleBanner=h.pendingTimer,staleBackup=h.enemyQueueWatchdog;
run('clearPendingTurnTimer()');h.battle.paused=true;run('resumeEnemyTurnQueue(140)');assert.equal(h.battle.paused,false);
const resumed=h.pendingTimer;invoke(staleBanner,true);invoke(staleBackup,true);assert.equal(h.pendingTimer,resumed,'neither stale callback clears current pending work');invoke(resumed);assert.equal(h.calls.length,3);
schedule(1);const nowActive=h.pendingTimer;invoke(staleBanner,true);assert.equal(h.pendingTimer,nowActive);invoke(nowActive);assert.equal(h.calls.length,4);assert.equal(h.calls.at(-1).index,1);
// Foreground-only watchdog, no extra callback even if an old timer fires while hidden.
h.document.hidden=true;schedule();assert.equal(h.enemyQueueWatchdog,null);assert.equal(h.active.size,1);
h.document.hidden=false;run('armEnemyQueueWatchdog()');assert.ok(h.enemyQueueWatchdog);const hiddenBackup=h.enemyQueueWatchdog;h.document.hidden=true;invoke(hiddenBackup);assert.equal(h.calls.length,4);h.document.hidden=false;run('armEnemyQueueWatchdog()');invoke(h.enemyQueueWatchdog);assert.equal(h.calls.length,5);
// Battle identity prevents recycled token from firing a previous battle.
schedule();const oldMain=h.pendingTimer,oldBackup=h.enemyQueueWatchdog;h.battle={...h.battle};schedule();const newMain=h.pendingTimer;invoke(oldMain,true);invoke(oldBackup,true);assert.equal(h.pendingTimer,newMain);invoke(newMain);assert.equal(h.calls.length,6);
// A missing enemy in an older snapshot must not shift later positions.
h.battle.enemyQueueState={indices:[0,99,1],cursor:2};run('resumeEnemyTurnQueue(140)');invoke(h.pendingTimer);assert.equal(h.calls.at(-1).enemy,1);assert.equal(h.calls.at(-1).index,2);
assert.match(src,/scheduleEnemyTurnQueue\(queue,0,queueToken,500\+pause\)/);
assert.doesNotMatch(src,/if\(pause\)setTimeout/);
// Exercise the real currently registered focus lifecycle, not its source formatting.
Object.assign(h,{stopAutoReplay(){h.focusCalls.push('stop-replay')},flushPendingCardAction(){h.focusCalls.push('flush-card')},engine:{state:{account:{settings:{}}}},save(){h.focusCalls.push('save')},render(){h.focusCalls.push('render')},live:()=>({name:'QA'}),focusCalls:[]});
vm.runInContext(range(' function pauseForFocusLoss(', ' document.addEventListener("visibilitychange"'),h);
h.battle.actor={type:'enemy'};h.battle.enemyQueueState={indices:[0,1],cursor:1};schedule(1);const focusMain=h.pendingTimer,focusWatch=h.enemyQueueWatchdog;
run('pauseForFocusLoss()');assert.equal(h.battle.paused,true);assert.equal(h.battle.autoPausedForBlur,true);assert.equal(h.enemyQueueWatchdog,null);assert.equal(h.pendingTimer,null);assert.deepEqual(h.focusCalls,['stop-replay','flush-card','save','render']);
run('resumeAfterFocusLoss()');assert.equal(h.battle.paused,false);const focusResumed=h.pendingTimer;invoke(focusMain,true);invoke(focusWatch,true);assert.equal(h.pendingTimer,focusResumed);invoke(focusResumed);assert.equal(h.calls.at(-1).enemy,1);
assert.match(src,/window\.addEventListener\("blur",pauseForFocusLoss\)/);assert.match(src,/window\.addEventListener\("focus",resumeAfterFocusLoss\)/);
console.log('Roadmap 3: single-owner callback, lost timer, blur+resume, stale battle identity, history cursor and foreground watchdog passed.');
