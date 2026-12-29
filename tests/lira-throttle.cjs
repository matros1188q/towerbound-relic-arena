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
const cues={};for(const k of '0123456789abcdef')Object.assign(cues,JSON.parse(fs.readFileSync(path.join(ROOT,'assets/voice/lira','visemes-'+k+'.json'),'utf8')));
const pct=(a,p)=>a.length?Number(a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.ceil(a.length*p)-1)].toFixed(2)):null;
async function probe(page){await page.evaluate(()=>{if(window.__probeInstalled)return;window.__probeInstalled=true;window.__drawTrace=[];window.__rafTrace=[];
 const cols='XABCDEFGHI',trans=[...'CDEFGHI'].map(k=>'B'+k).concat(['DG','GI','CG','CH','HI','DH','EG','EH']);const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
 proto.drawImage=function(...args){const result=draw.apply(this,args);if(this.canvas?.classList?.contains('tb-lira-live-portrait')&&args.length===9){const src=String(args[0]?.src||'');let key=null;if(src.includes('mouth-transitions-v2.webp'))key=trans[Math.round(args[1]/96)];else if(src.includes('mouth-rig-v2.webp'))key=cols[Math.round(args[1]/96)];else if(src.includes('mouth-rig-preview-v1.webp'))key=cols[Math.round(args[1]/48)];if(key){const panel=document.querySelector('.tb-lira-pop:not(.is-hidden)'),pose=TowerboundSpeech.getLiraSpeechPose(panel);window.__drawTrace.push({ms:performance.now(),seconds:pose.seconds,source:pose.source,viseme:pose.viseme,key,mood:panel?.dataset.mood});}}return result;};
 window.__watchStart=()=>{window.__drawTrace.length=0;window.__rafTrace.length=0;window.__watchFlag=true;function raf(now){if(!window.__watchFlag)return;const panel=document.querySelector('.tb-lira-pop:not(.is-hidden)'),pose=TowerboundSpeech.getLiraSpeechPose(panel),live=TowerboundLiraLive.status();window.__rafTrace.push({now,seconds:pose.seconds,source:pose.source,kind:pose.kind,speaking:pose.speaking,viseme:pose.viseme,key:live.mouthShape,mood:live.mood,frames:live.frames,bodyWorker:!!live.bodyWorker,playing:TowerboundSpeech.isPlaying()});requestAnimationFrame(raf)}requestAnimationFrame(raf)};
 window.__watchStop=()=>{window.__watchFlag=false;return {draw:window.__drawTrace,raf:window.__rafTrace}};
});}
function summarize(mood,trace){const id=CASES[mood],v=cues[id],exact=trace.raf.filter(s=>s.source==='mfa-ru-v2'),draw=trace.draw.filter(s=>s.source==='mfa-ru-v2'&&s.mood===mood);const rows=[];for(let i=0;i<v[1].length;i++){const [start,key]=v[1][i],end=v[1][i+1]?.[0]??v[2],d=draw.filter(x=>x.seconds*100>=start&&x.seconds*100<end),samples=exact.filter(x=>x.seconds*100>=start&&x.seconds*100<end);const hit=d.find(x=>x.key===key),prior=v[1][i-1]?.[1],transition=prior&&[prior,key].sort().join(''),progress=d.find(x=>x.key===key||x.key===transition),observed=samples.find(x=>x.key===key);rows.push({start,end,key,duration:(end-start)*10,latency:hit?+(hit.seconds*1000-start*10).toFixed(3):null,progressLatency:progress?+(progress.seconds*1000-start*10).toFixed(3):null,observed:!!observed,samples:samples.length,draws:d.length});}const measured=rows.filter(x=>x.latency!==null),lat=measured.map(x=>x.latency),progress=rows.filter(x=>x.progressLatency!==null).map(x=>x.progressLatency),closed=rows.filter(x=>x.key==='A'),short=closed.filter(x=>x.duration<=60),time=exact.length>1?exact.at(-1).seconds-exact[0].seconds:0,frameGaps=exact.slice(1).map((x,i)=>x.now-exact[i].now),phones=phonemeEvidence[id].phones.filter(p=>p[2]&&'mbp'.includes(p[2][0])),phoneHits=phones.filter(([a,b])=>draw.some(x=>x.seconds>=a&&x.seconds<b&&x.key==='A'));return {id,mood,cues:rows.length,matched:measured.length,missed:rows.filter(x=>x.latency===null).length,observedButNoDraw:rows.filter(x=>x.latency===null&&x.observed).length,missedNoSample:rows.filter(x=>x.latency===null&&!x.samples).length,allLatency:{p50:pct(lat,.5),p95:pct(lat,.95),max:pct(lat,1),over50:lat.filter(x=>x>50).length},progressLatency:{p50:pct(progress,.5),p95:pct(progress,.95),max:pct(progress,1)},closures:{total:closed.length,matched:closed.filter(x=>x.latency!==null).length,short:short.length,shortMatched:short.filter(x=>x.latency!==null).length,p95:pct(closed.filter(x=>x.latency!==null).map(x=>x.latency),.95),max:pct(closed.filter(x=>x.latency!==null).map(x=>x.latency),1)},phones:{total:phones.length,matched:phoneHits.length},rafHz:time?Number((exact.length/time).toFixed(1)):0,rafGap95:pct(frameGaps,.95),rafGapMax:pct(frameGaps,1),workerSamples:exact.filter(x=>x.bodyWorker).length,bodyFrames:exact.length?exact.at(-1).frames-exact[0].frames:0,samples:exact.length,draws:draw.length,fallback:trace.raf.filter(s=>s.playing&&s.speaking&&s.source!=='mfa-ru-v2').length,detail:rows};}
async function run(browser,url,rate){const {context,page,errors}=await nativeSetup(browser,url,{width:440,height:956});try{const cdp=await context.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate});await probe(page);for(const mood of (process.env.LIRA_MOODS||Object.keys(CASES).join(",")).split(",")){await openMood(page,mood);await page.waitForFunction(m=>TowerboundLiraLive.status().running&&TowerboundLiraLive.status().mood===m,mood,{timeout:15000});if(await page.locator('[data-aaa-speech-controls] button').getAttribute('aria-pressed')==='false')await tap(page,'[data-aaa-speech-controls] button');await page.evaluate(()=>window.__watchStart());await tap(page,'[data-aaa-speech-controls] button');await page.waitForFunction(()=>TowerboundSpeech.isPlaying(),null,{timeout:10000});await page.waitForFunction(()=>!TowerboundSpeech.isPlaying(),null,{timeout:30000});await delay(200);const trace=await page.evaluate(()=>window.__watchStop());const summary=summarize(mood,trace);fs.writeFileSync(path.join(OUT,`rate${rate}-${mood}.json`),JSON.stringify({summary,trace,errors}));const {detail,...compact}=summary;console.log('STRESS',rate,JSON.stringify(compact));await tap(page,'.tb-lira-close');await page.waitForFunction(()=>!TowerboundLiraLive.status().mounted&&!TowerboundSpeech.isPlaying());const workers=await page.evaluate(()=>window.__qaWorkerCounts);console.log('WORKER_LIFECYCLE',rate,mood,workers);assert.equal(workers.created,workers.terminated,'all Lira workers terminated after native close');}console.log('ERRORS',rate,errors);assert.equal(errors.length,0);}finally{await context.close();}}
(async()=>{fs.mkdirSync(OUT,{recursive:true});const {server,url}=await listen();try{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--disable-gpu','--renderer-process-limit=2']});try{for(const rate of (process.env.LIRA_RATES||"1,4").split(",").map(Number))await run(b,url,rate);}finally{await b.close()}}finally{server.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
