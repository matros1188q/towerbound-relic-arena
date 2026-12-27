'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=process.env.TB_ROOT||process.cwd(),src=fs.readFileSync(process.env.TB_GUILD_JS||path.join(root,'towerbound-guild.js'),'utf8'),code=src.slice(src.indexOf('function refreshPollingPane('),src.indexOf("window.addEventListener('towerbound-auth-change'"));
function env(tab){let tick,loads=0,renders=0,release=null;const main={innerHTML:'original',querySelector:()=>null,querySelectorAll:()=>[]},panel={dataset:{tab},hidden:false,getClientRects:()=>[{}],querySelector:()=>main};
 let livePanel=panel;const ctx={document:{activeElement:null},pollTimer:0,clearInterval(){},setInterval:fn=>{tick=fn;return 1},cloud:()=>({signedIn:true}),$:()=>livePanel,Date:{now:()=>100000},view:'overview',lastPresence:0,loadTask:null,nextLoadAt:0,lastRevisionCheck:100000,load:async()=>{loads++;if(ctx.defer)await new Promise(r=>release=r)},taskVisible:()=>false,busy:false,loadTasks:async()=>{},syncServerRevision:async()=>{},render:()=>{renders++;return 'guild'},console,defer:false};
 vm.createContext(ctx);vm.runInContext(code,ctx);ctx.startPolling();return{panel,main,ctx,replacePanel:()=>{livePanel={...panel,dataset:{tab:'guild'}}},tick:()=>tick(),release:()=>release(),stats:()=>({loads,renders})};}
(async()=>{
 for(const t of ['home','duels','pass','leaderboard','endgame','tower']){const f=env(t);await f.tick();assert.deepEqual(f.stats(),{loads:0,renders:0},t+' untouched');assert.equal(f.main.innerHTML,'original');}
 const f=env('guild');f.ctx.defer=true;const pending=f.tick();await Promise.resolve();f.panel.dataset.tab='duels';f.release();await pending;assert.deepEqual(f.stats(),{loads:1,renders:0},'late guild poll never overwrites new Friends page');assert.equal(f.main.innerHTML,'original');
 const f2=env('guild');f2.ctx.defer=true;const pending2=f2.tick();await Promise.resolve();f2.replacePanel();f2.release();await pending2;assert.deepEqual(f2.stats(),{loads:1,renders:0},'new guild panel identity cannot be overwritten by previous panel poll');
 const g=env('guild');await g.tick();assert.deepEqual(g.stats(),{loads:1,renders:1});assert.equal(g.main.innerHTML,'guild');
 console.log('Guild poll: other society views untouched; async navigation cannot overwrite; current guild still refreshes.');
})().catch(e=>{console.error(e);process.exitCode=1;});
