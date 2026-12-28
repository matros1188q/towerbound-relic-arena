const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=name=>fs.readFileSync(require.resolve('../'+name),'utf8');
const ui=read('rpg-rework-ui.js'),cloud=read('towerbound-cloud.js');
let resume=0,run=0,saves=0;
const state={document:{hidden:false},screen:'battle',battle:{enemyQueueState:{cursor:1},actor:{type:'enemy'},enemyQueueToken:8},resumeEnemyTurnQueue(){resume++},armEnemyQueueWatchdog(){},enemyTurnTicket:null};
vm.runInNewContext(ui.slice(ui.indexOf('function resumeAfterFocusLoss()'),ui.indexOf('document.addEventListener("visibilitychange"',ui.indexOf('function resumeAfterFocusLoss()'))),state);
state.resumeAfterFocusLoss();assert.equal(resume,1);
state.enemyTurnTicket={battle:state.battle,token:8,dueAt:0,run(){run++}};
state.resumeAfterFocusLoss();assert.equal(run,1);
state.battle.paused=true;state.resumeAfterFocusLoss();assert.equal(run,1);
Object.assign(state,{dirty:true,session:true,savesReady:true,syncing:false,restoring:false,conflict:false,clearTimeout(){},timer:0,saveLoop(){saves++}});
vm.runInNewContext(cloud.slice(cloud.indexOf('function resumeDirtySave'),cloud.indexOf("document.addEventListener('visibilitychange'",cloud.indexOf('function resumeDirtySave'))),state);
state.resumeDirtySave();
for(const k of ['syncing','restoring','conflict']){state[k]=true;state.resumeDirtySave();state[k]=false}
state.dirty=false;state.resumeDirtySave();assert.equal(saves,1);
const events={},origin='https://example.org',scope=origin+'/game/';
let release,write=new Promise(r=>release=r),response,background;
const env={self:{TB_MEDIA_HASHES:{},location:{origin},registration:{scope},addEventListener(k,fn){events[k]=fn}},importScripts(){},URL,Request,Response,fetch:async()=>new Response('network'),caches:{open:async()=>({put:()=>write,match:async()=>new Response('offline')})}};
vm.runInNewContext(read('service-worker.js'),env);
const fetchScript=()=>events.fetch({request:new Request(scope+'rpg-rework-ui.js?v=1894'),respondWith(p){response=p},waitUntil(p){background=p}});
(async()=>{
 fetchScript();
 const timeout=setTimeout(()=>{throw Error('Storage blocked script')},1500);
 assert.equal(await (await response).text(),'network');release();await background;clearTimeout(timeout);
 env.fetch=async()=>{throw Error('offline')};fetchScript();
 assert.equal(await (await response).text(),'offline');await background;
 console.log('OK · queue resume, guarded cloud retry, slow storage, offline fallback');
})().catch(e=>{console.error(e);process.exitCode=1});
