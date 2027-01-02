'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require('playwright');
const origin='https://matros1188q.github.io/towerbound-relic-arena/';
const engine=process.env.TB_ENGINE||'chromium',profile=process.env.TB_PROFILE||'normal',version=process.env.TB_VERSION||'1966',out='qa-artifacts/cold';
fs.mkdirSync(out,{recursive:true});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 // Public exact deployment; do not sign in, submit any form, or touch player data.
 let sw='';for(let i=0;i<20;i++){try{sw=await(await fetch(origin+'service-worker.js?cold_audit='+Date.now())).text();if(sw.includes("towerbound-v"+version))break}catch{}await pause(15000)}
 assert(sw.includes("towerbound-v"+version),'requested deployment is not live');
 const browser=await (engine==='webkit'?webkit:chromium).launch({headless:true});
 const results=[];
 try{
 for(let trial=1;trial<=2;trial++){
 const context=await browser.newContext({viewport:{width:440,height:956},deviceScaleFactor:1,isMobile:true,hasTouch:true,locale:'ru-RU',serviceWorkers:'allow'});
 const page=await context.newPage();const errors=[],missing=[],failed=[];
 page.on('pageerror',e=>errors.push(String(e).slice(0,200)));
 page.on('requestfailed',r=>{if(r.url().startsWith(origin))failed.push({path:new URL(r.url()).pathname,type:r.resourceType(),reason:r.failure()?.errorText})});
 page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400)missing.push({path:new URL(r.url()).pathname,status:r.status(),type:r.request().resourceType()})});
 await page.addInitScript(()=>{performance.setResourceTimingBufferSize(5000);window.__coldMarks={};const f=()=>{const el=document.querySelector('.tb-login-gate [data-action="empty-login"]');if(el&&!el.disabled&&el.getBoundingClientRect().width>0&&getComputedStyle(el).visibility!=='hidden'&&!window.__coldMarks.login)window.__coldMarks.login=performance.now();if(window.TowerboundCloudReady&&!window.__coldMarks.cloudBound){window.__coldMarks.cloudBound=true;Promise.resolve(TowerboundCloudReady).then(v=>{window.__coldMarks.cloudReady=performance.now();window.__coldMarks.cloudResult={ready:v?.ready??null,reason:v?.reason??null,signedIn:v?.signedIn??null}});}};new MutationObserver(f).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','hidden','style','class']});const t=setInterval(()=>{f();if(window.__coldMarks.login&&window.__coldMarks.cloudReady)clearInterval(t)},100);});
 if(engine==='chromium'&&profile==='slow'){const cdp=await context.newCDPSession(page);await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:90000,connectionType:'cellular3g'});await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});}
 for(const visit of ['cold','warm']){
 errors.length=missing.length=failed.length=0;const start=Date.now();
 if(visit==='cold')await page.goto(origin+'?cold_audit='+version+'-'+trial,{waitUntil:'domcontentloaded',timeout:150000});else await page.reload({waitUntil:'domcontentloaded',timeout:150000});
 await page.waitForFunction(()=>window.__coldMarks?.cloudReady&&window.__coldMarks?.login,{},{timeout:120000});
 const wall=Date.now()-start;
 await page.waitForTimeout(1000);
 const data=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];const r=performance.getEntriesByType('resource').filter(x=>x.name.startsWith(location.origin));const paints=performance.getEntriesByType('paint').map(x=>[x.name,Math.round(x.startTime)]);const norm=x=>({path:new URL(x.name).pathname.split('/').pop(),type:x.initiatorType,transfer:x.transferSize,decoded:x.decodedBodySize,start:Math.round(x.startTime),end:Math.round(x.responseEnd),duration:Math.round(x.duration)});const at=window.__coldMarks.login;const prior=r.filter(x=>x.responseEnd<=at);const groups={};for(const e of prior){const x=groups[e.initiatorType]??={count:0,transfer:0,decoded:0};x.count++;x.transfer+=e.transferSize;x.decoded+=e.decodedBodySize;}const el=document.querySelector('.tb-login-gate [data-action="empty-login"]'),b=el.getBoundingClientRect();return {marks:window.__coldMarks,nav:{ttfb:n.responseStart,dcl:n.domContentLoadedEventEnd,load:n.loadEventEnd,transfer:n.transferSize},paints,groups,prior:prior.length,slowest:prior.sort((a,b)=>b.duration-a.duration).slice(0,12).map(norm),largest:prior.sort((a,b)=>b.transferSize-a.transferSize).slice(0,12).map(norm),control:{enabled:!el.disabled,visible:b.width>=44&&b.height>=30,within:b.x>=0&&b.y>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1},sw:!!navigator.serviceWorker.controller,resources:r.length,loadedPublicVersion:[...document.scripts].some(s=>s.src.includes('social-endgame.js?v=1966'))};});
 assert(data.loadedPublicVersion,'public version changed between visits');assert(data.control.enabled&&data.control.visible&&data.control.within,'login control not actionable');assert(data.marks.cloudResult.ready===true&&data.marks.cloudResult.signedIn===false&&!data.marks.cloudResult.reason,'cloud boot returned failure: '+JSON.stringify(data.marks));
 const record={engine,profile,trial,visit,wall,...data,errors:[...errors],missing:[...missing],failed:[...failed]};results.push(record);console.log('COLD '+JSON.stringify(record));await page.screenshot({path:path.join(out,engine+'-'+profile+'-'+trial+'-'+visit+'.png')});
 assert.equal(errors.length,0,'page errors on cold/warm login');assert.equal(missing.filter(x=>['document','script','stylesheet'].includes(x.type)).length,0,'critical resource missing');
 if(visit==='cold')await page.waitForTimeout(3000);
 }
 await context.close();
 }
 }finally{fs.writeFileSync(path.join(out,engine+'-'+profile+'.json'),JSON.stringify(results,null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});