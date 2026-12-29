'use strict';
// Native local game page and production Lira launcher/speech. No user data,
// no external network, no fake animation state; only an isolated QA hero and
// explicit authored dialogue receipt per expression.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'), OUT=process.env.LIRA_QA_OUT||path.join(ROOT,'qa');
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json'};
const phonemeEvidence=JSON.parse(fs.readFileSync(path.join(ROOT,'tests/fixtures/lira-mfa-reference.json'),'utf8'));
const CASES={smirk:'route_treasure_path',laugh:'route_portal_destroyed',annoyed:'lowhp',flirt:'route_portal_protect'};
const CLOUD='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,queueSave:()=>{},flushSave:async()=>true,status:()=>({})};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function listen(){
 const server=http.createServer((req,res)=>{try{
  const u=new URL(req.url,'http://localhost');const file=path.resolve(ROOT,'.'+decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname));
  if(!file.startsWith(ROOT+path.sep))return res.writeHead(403).end();
  if(u.pathname==='/towerbound-cloud.js')return res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'}).end(CLOUD);
  fs.readFile(file,(e,b)=>e?res.writeHead(404).end():res.writeHead(200,{'Content-Type':MIME[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(b));
 }catch(e){res.writeHead(500).end(String(e));}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 return {server,url:'http://127.0.0.1:'+server.address().port};
}
async function tap(page,selector){
 const loc=page.locator(selector).filter({visible:true}).first();await loc.waitFor({state:'visible',timeout:10000});
 const point=await loc.evaluate(el=>{const r=el.getBoundingClientRect();for(const y0 of [.5,.3,.7])for(const x0 of [.5,.3,.7]){const x=r.left+r.width*x0,y=r.top+r.height*y0;if(el.contains(document.elementFromPoint(x,y)))return{x,y};}return null});
 assert.ok(point,'native hit test: '+selector);await page.touchscreen.tap(point.x,point.y);
}
async function nativeSetup(browser,url,viewport,reduce=false){
 const context=await browser.newContext({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:reduce?'reduce':'no-preference',serviceWorkers:'block'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');});
 await page.addInitScript(noWorker=>{window.__qaWorkerCounts={created:0,terminated:0};if(noWorker==='unsupported'){window.Worker=undefined;return;}if(noWorker==='blocked'){window.Worker=function(){throw new DOMException('Worker blocked by test policy','SecurityError')};return;}const W=window.Worker;if(!W)return;window.Worker=function(...args){const w=new W(...args),post=w.postMessage.bind(w),end=w.terminate.bind(w);let lira=false,dead=false;w.postMessage=function(m,...rest){if(!lira&&m?.type==='init'&&m?.p?.kind==='body'){lira=true;window.__qaWorkerCounts.created++;}return post(m,...rest)};w.terminate=function(){if(lira&&!dead){dead=true;window.__qaWorkerCounts.terminated++;}return end()};return w;};window.Worker.prototype=W.prototype;},process.env.LIRA_NO_WORKER||'');
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.TowerboundBalanceQA&&window.TowerboundReworkUI&&window.TowerboundCloud?.signedIn&&window.TowerboundSpeech&&window.TowerboundLiraLive&&window.TowerboundLira&&window.TowerboundBalanceQA.engine?.(),null,{timeout:45000});
 await page.evaluate(()=>window.dispatchEvent(new Event('towerbound-auth-change')));
 await page.evaluate(()=>{const q=TowerboundBalanceQA;q.createCharacter('Lira local QA','assassin');const e=q.engine(),c=e.state.characters[0];const cards=[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')];c.cardDecks={active:'qa',equipped:'',list:[{id:'qa',name:'QA',icon:0,cards}]};e.selectSavedDeck(c.id,'qa');TowerboundSaveManager.save(e.state);TowerboundReworkUI.showMap();});
 await page.waitForFunction(()=>document.querySelector('#tbRpg .tb-v2[data-screen="map"]')&&TowerboundLira&&document.querySelector('.tb-lira-orb'));
 // Existing auto-dialogue/ordinary levelup fixtures may have opened first.
 for(let i=0;i<5;i++){
  let sel=await page.evaluate(()=>{const all=['.tb-lira-pop:not(.is-hidden) .tb-lira-close','.tb-polish-backdrop.tb-levelup-burst button','[data-level-up-continue]'];return all.find(s=>[...document.querySelectorAll(s)].some(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}));});
  if(!sel)break;await tap(page,sel);await delay(130);
 }
 // Same game WebAudio API, a real isolated context for exact PCM clock.
 await page.evaluate(()=>{
  const A=window.AudioContext||window.webkitAudioContext;let ctx;
  try{ctx=new A();}catch(_){}
  window.__qaCtx=ctx||null;
  if(ctx){try{window.__qaVoiceCapture=ctx.createMediaStreamDestination();const create=ctx.createGain.bind(ctx);ctx.createGain=function(){const g=create();g.connect(window.__qaVoiceCapture);return g;};}catch(_){}}
  TowerboundSpeech.configure({context:()=>window.__qaCtx,prefs:()=>({sound_enabled:true,volume_master:1,volume_effects:.8})});
 });
 return {context,page,errors};
}
async function openMood(page,mood){
 await page.evaluate(({mood,id})=>{
  TowerboundLira.close(true);TowerboundSpeech.cancel();
  const hero=TowerboundReworkUI.inspect().character,scope='local::'+hero.id,key='tb-lira-companion-v2-'+encodeURIComponent(scope);
  const existing=JSON.parse(localStorage.getItem(key)||'{}'),line=TowerboundVoiceManifest.lines[id];
  // Fixture restores a legitimate authored pending line, through the actual
  // cloud-restore listener and native launcher, not a fake 'show' code path.
  localStorage.setItem(key,JSON.stringify({...existing,id:scope,characterId:hero.id,accountId:'local',seen:['welcome',id],choices:{},choiceReceipts:{},promises:{},history:[],chat:[],pendingStory:[],trust:0,relationship:{warmth:0,respect:0,honesty:0,shared:0},classSeen:{assassin:true},branchSeen:{},pendingLine:{id,event:'branch',mood,text:line.text,end:true}}));
  window.dispatchEvent(new Event('towerbound-cloud-restore'));
 },{mood,id:CASES[mood]});
 await delay(260);
 await tap(page,'.tb-lira-orb');
 await page.waitForFunction(m=>document.querySelector('.tb-lira-pop:not(.is-hidden)')?.dataset.mood===m,mood);
 await page.locator('.tb-lira-portrait img').evaluate(img=>img.decode());
}
async function info(page){
 return page.evaluate(()=>{
  const a=document.querySelector('.tb-lira-pop:not(.is-hidden)'),i=a?.querySelector('.tb-lira-portrait img'),c=a?.querySelector('.tb-lira-live-portrait'),r=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height]};
  return {live:TowerboundLiraLive.status(),pose:TowerboundSpeech.getLiraSpeechPose(a),playing:TowerboundSpeech.isPlaying(),audioContext:window.__qaCtx?.state,image:i&&r(i),canvas:c&&r(c),card:a&&r(a.querySelector('.tb-lira-card')),text:a?.querySelector('.tb-lira-conversation')?.textContent,style:i&&getComputedStyle(i).objectFit,canvasStyle:c&&getComputedStyle(c).objectFit,canvis:c&&getComputedStyle(c).visibility};
 });
}
async function snapshot(page,label){const v=await page.evaluate(()=>({counts:window.__qaWorkerCounts,live:TowerboundLiraLive.status(),parity:window.__qaWorkerParity||[],hidden:document.hidden}));console.log(label,JSON.stringify(v));return v;}
async function inactive(page,label){await page.waitForFunction(()=>!TowerboundLiraLive.status().running&&window.__qaWorkerCounts.created===window.__qaWorkerCounts.terminated,null,{timeout:15000});const s=await snapshot(page,label);assert.equal(s.counts.created,s.counts.terminated);assert(!s.live.bodyWorker);return s;}
async function run(browser,url){const {context,page,errors}=await nativeSetup(browser,url,{width:440,height:956});try{const cdp=await context.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await page.evaluate(()=>{window.__qaWorkerParity=[];window.__qaDelayed=[];const W=window.Worker;window.Worker=function(...args){const w=new W(...args),post=w.postMessage.bind(w);let input,checked=false;w.postMessage=function(m,...rest){if(m?.type==='init'&&m?.p?.kind==='body')input=m;return post(m,...rest)};w.addEventListener('message',e=>{if(checked||!input||e.data?.type!=='frame')return;checked=true;const m=e.data;window.__qaDelayed.push({callback:w.onmessage,data:{...m,buffer:m.buffer.slice(0)}});const mood=TowerboundLiraLive.status().mood,rig=TowerboundLiraLive.makeRig(mood,input.rig.width,input.rig.height,input.rig.base),expected=TowerboundLiraLive.renderPatch(rig.patches[0],rig,m.motion),actual=new Uint8ClampedArray(m.buffer);let mismatch=0;for(let i=0;i<actual.length;i++)if(actual[i]!==expected[i])mismatch++;window.__qaWorkerParity.push({mood,bytes:actual.length,mismatch});});return w;};window.Worker.prototype=W.prototype;});
 await openMood(page,'annoyed');await page.waitForFunction(()=>TowerboundLiraLive.status().bodyWorker&&window.__qaWorkerParity.length>0,null,{timeout:20000});let a=await snapshot(page,'active full worker');assert.equal(a.parity[0].mismatch,0);
 // The browser visibility handler is exercised by a controlled fixture change;
 // this is not a claim that we emulated an actual phone's OS backgrounding.
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});await inactive(page,'hidden handler');
 await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});await page.waitForFunction(()=>TowerboundLiraLive.status().running,null,{timeout:15000});await page.waitForFunction(()=>TowerboundLiraLive.status().bodyWorker,null,{timeout:20000});await snapshot(page,'visible again');
 await page.evaluate(()=>document.body.classList.add('tbp-low-effects'));await inactive(page,'low effects');await page.evaluate(()=>document.body.classList.remove('tbp-low-effects'));await page.waitForFunction(()=>TowerboundLiraLive.status().running,null,{timeout:15000});
 await page.emulateMedia({reducedMotion:'reduce'});await inactive(page,'reduced motion');await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForFunction(()=>TowerboundLiraLive.status().running,null,{timeout:15000});
 await tap(page,'.tb-lira-close');await page.waitForFunction(()=>!TowerboundLiraLive.status().mounted&&!TowerboundSpeech.isPlaying());const end=await inactive(page,'native close');assert(end.counts.created>=2);const closed=await page.evaluate(()=>{const stale=window.__qaDelayed[0],before=JSON.stringify(TowerboundLiraLive.status()),canvases=document.querySelectorAll('.tb-lira-live-portrait').length,playing=TowerboundSpeech.isPlaying();stale.callback({data:stale.data});return {unchanged:JSON.stringify(TowerboundLiraLive.status())===before,canvasesBefore:canvases,canvasesAfter:document.querySelectorAll('.tb-lira-live-portrait').length,playingBefore:playing,playingAfter:TowerboundSpeech.isPlaying()};});assert(closed.unchanged&&closed.canvasesBefore===0&&closed.canvasesAfter===0&&!closed.playingBefore&&!closed.playingAfter);console.log('DELAYED AFTER CLOSE',closed);
 await openMood(page,'flirt');await page.waitForFunction(()=>{const panel=document.querySelector('.tb-lira-pop:not(.is-hidden)'),v=TowerboundSpeech.getLiraSpeechPose(panel);return TowerboundLiraLive.status().mood==='flirt'&&v.source==='mfa-ru-v2'&&v.seconds>.15&&v.speaking;},null,{timeout:15000});
 const replacement=await page.evaluate(()=>{const stale=window.__qaDelayed[0],panel=document.querySelector('.tb-lira-pop:not(.is-hidden)'),canvas=panel.querySelector('canvas.tb-lira-live-portrait'),ctx=canvas.getContext('2d'),img=panel.querySelector('img'),src=img.src,bytes=ctx.getImageData(0,0,canvas.width,canvas.height).data,live=JSON.stringify(TowerboundLiraLive.status()),before=TowerboundSpeech.getLiraSpeechPose(panel),playing=TowerboundSpeech.isPlaying();stale.callback({data:stale.data});const after=TowerboundSpeech.getLiraSpeechPose(panel),pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;let changed=0;for(let i=0;i<bytes.length;i++)if(bytes[i]!==pixels[i])changed++;return {panelSame:document.querySelector('.tb-lira-pop:not(.is-hidden)')===panel,canvasSame:panel.querySelector('canvas.tb-lira-live-portrait')===canvas,mood:panel.dataset.mood,srcSame:img.src===src,liveSame:JSON.stringify(TowerboundLiraLive.status())===live,pixelBytes:bytes.length,pixelChanges:changed,playingBefore:playing,playingAfter:TowerboundSpeech.isPlaying(),beforeSeconds:before.seconds,afterSeconds:after.seconds,sourceBefore:before.source,sourceAfter:after.source};});assert(replacement.panelSame&&replacement.canvasSame&&replacement.srcSame&&replacement.liveSame&&replacement.mood==='flirt'&&replacement.pixelChanges===0&&replacement.playingBefore&&replacement.playingAfter&&replacement.afterSeconds>=replacement.beforeSeconds&&replacement.sourceBefore==='mfa-ru-v2'&&replacement.sourceAfter==='mfa-ru-v2');console.log('DELAYED AFTER REPLACEMENT',replacement);
 await delay(120);assert.equal((await info(page)).live.mood,'flirt');await tap(page,'.tb-lira-close');await inactive(page,'replacement close');assert.equal(errors.length,0);console.log('STALE WORKER PASS',errors);
 }finally{await context.close();}}
(async()=>{fs.mkdirSync(OUT,{recursive:true});const {server,url}=await listen();try{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--disable-gpu','--renderer-process-limit=2']});try{await run(b,url)}finally{await b.close()}}finally{server.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
