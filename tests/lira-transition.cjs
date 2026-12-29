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
// Authored options copied verbatim from current lira-companion.js. Pending receipt
// is restored into the isolated QA hero via the production restore listener;
// the launcher and choice are actual native touch actions.
const cases=[{id:'route_portal_destroyed',mood:'laugh',event:'action',target:'route_portal_care',targetMood:'flirt',label:'Мы победили, но впредь не буду рисковать зря.',options:[{label:'Да, хотел понять, кто стоит за порталом.',next:'route_portal_truth',trust:1,bond:'honesty'},{label:'Мы победили, но впредь не буду рисковать зря.',next:'route_portal_care',trust:2,bond:'respect'}]},{id:'route_treasure_claimed',mood:'smirk',event:'action',target:'route_treasure_shared',targetMood:'flirt',label:'Находка поможет нам обоим.',options:[{label:'Находка поможет нам обоим.',next:'route_treasure_shared',trust:1,bond:'warmth'},{label:'Путь важнее любого клада.',next:'route_treasure_path',trust:1,bond:'honesty'}]},{id:'route_portal_sealed',mood:'flirt',event:'action',target:'route_portal_pragmatic',targetMood:'smirk',label:'Сберёг силы для следующего боя.',options:[{label:'Не хочу, чтобы кто-то пострадал.',next:'route_portal_protect',trust:2,bond:'warmth'},{label:'Сберёг силы для следующего боя.',next:'route_portal_pragmatic',trust:1,bond:'respect'}]},{id:'lira_chapter_015',mood:'annoyed',event:'story',target:'lira_chapter_015_help',targetMood:'flirt',label:'Я помогу тебе удержать эти воспоминания.',options:[{label:'Я помогу тебе удержать эти воспоминания.',next:'lira_chapter_015_help',trust:2,promise:'recover_memory'},{label:'Не отвечай Башне. Это может быть ловушка.',next:'lira_chapter_015_caution',trust:1},{label:'Если вспомнишь — расскажешь мне сама.',next:'lira_chapter_015_wait',trust:2}]}];
const cues={};for(const k of '0123456789abcdef')Object.assign(cues,JSON.parse(fs.readFileSync(path.join(ROOT,'assets/voice/lira','visemes-'+k+'.json'),'utf8')));
async function restore(page,item){await page.evaluate(item=>{TowerboundLira.close(true);const hero=TowerboundReworkUI.inspect().character,scope='local::'+hero.id,key='tb-lira-companion-v2-'+encodeURIComponent(scope);const existing=JSON.parse(localStorage.getItem(key)||'{}'),line=TowerboundVoiceManifest.lines[item.id];localStorage.setItem(key,JSON.stringify({...existing,id:scope,characterId:hero.id,accountId:'local',seen:['welcome',item.id],choices:{},choiceReceipts:{},promises:{},history:[],chat:[],pendingStory:[],trust:0,relationship:{warmth:0,respect:0,honesty:0,shared:0},classSeen:{assassin:true},branchSeen:{},pendingLine:{id:item.id,event:item.event,mood:item.mood,text:line.text,options:item.options}}));window.dispatchEvent(new Event('towerbound-cloud-restore'));},item);await delay(260);await tap(page,'.tb-lira-orb');await page.waitForFunction(m=>document.querySelector('.tb-lira-pop:not(.is-hidden)')?.dataset.mood===m,item.mood,{timeout:15000});}
async function observeSources(page){await page.evaluate(()=>{const ctx=window.__qaCtx;window.__sourceLog=[];window.__sourceSeq=0;const create=ctx.createBufferSource.bind(ctx);ctx.createBufferSource=function(){const source=create(),id=++window.__sourceSeq,start=source.start.bind(source),stop=source.stop.bind(source);source.start=function(...args){window.__sourceLog.push({type:'start',id,ms:performance.now(),ctxTime:ctx.currentTime,scheduled:args[0]??0,duration:source.buffer?.duration,mood:document.querySelector('.tb-lira-pop:not(.is-hidden)')?.dataset.mood});return start(...args)};source.stop=function(...args){window.__sourceLog.push({type:'stop',id,ms:performance.now(),ctxTime:ctx.currentTime,scheduled:args[0]??0});return stop(...args)};source.addEventListener('ended',()=>window.__sourceLog.push({type:'ended',id,ms:performance.now(),ctxTime:ctx.currentTime}));return source;};});}
async function runOne(browser,url,rate,item){const {context,page,errors}=await nativeSetup(browser,url,{width:440,height:956});try{const cdp=await context.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate});await observeSources(page);await restore(page,item);if(!await page.evaluate(()=>TowerboundSpeech.isPlaying())){const button=page.locator('[data-aaa-speech-controls] button');if(await button.getAttribute('aria-pressed')==='true')await tap(page,'[data-aaa-speech-controls] button');}await page.waitForFunction(()=>{const p=document.querySelector('.tb-lira-pop:not(.is-hidden)'),v=TowerboundSpeech.getLiraSpeechPose(p);return v.source==='mfa-ru-v2'&&v.seconds>.65&&v.speaking},null,{timeout:20000});
 const before=await info(page);const choice=page.locator('.tb-lira-choice').filter({hasText:item.label}).first();await choice.waitFor({state:'visible',timeout:10000});const pos=await choice.evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}});
 await page.evaluate(()=>{window.__switchTrace=[];window.__switchFlag=true;function f(now){if(!window.__switchFlag)return;const p=document.querySelector('.tb-lira-pop:not(.is-hidden)'),i=p?.querySelector('.tb-lira-portrait img'),c=p?.querySelector('.tb-lira-live-portrait'),v=TowerboundSpeech.getLiraSpeechPose(p),live=TowerboundLiraLive.status();window.__switchTrace.push({ms:performance.now(),mood:p?.dataset.mood,visible:!!p,img:i?.currentSrc||i?.src,decoded:!!(i?.complete&&i?.naturalWidth),canvas:!!(c&&getComputedStyle(c).visibility==='visible'&&!c.hidden),liveMood:live.mood,key:live.mouthShape,source:v.source,seconds:v.seconds,viseme:v.viseme,playing:TowerboundSpeech.isPlaying()});requestAnimationFrame(f)}requestAnimationFrame(f)});
 const t0=await page.evaluate(()=>performance.now());await page.touchscreen.tap(pos.x,pos.y);await page.waitForFunction(m=>document.querySelector('.tb-lira-pop:not(.is-hidden)')?.dataset.mood===m,item.targetMood,{timeout:15000});await page.waitForFunction(()=>{const panel=document.querySelector('.tb-lira-pop:not(.is-hidden)'),p=TowerboundSpeech.getLiraSpeechPose(panel);return p.source==='mfa-ru-v2'&&p.seconds>.65},null,{timeout:15000});await delay(200);const data=await page.evaluate(()=>{window.__switchFlag=false;return {trace:window.__switchTrace,sources:window.__sourceLog}});const after=await info(page),firstNew=data.trace.find(x=>x.mood===item.targetMood),newRender=data.trace.find(x=>x.mood===item.targetMood&&(x.decoded||x.canvas)),firstPose=data.trace.find(x=>x.mood===item.targetMood&&x.source==='mfa-ru-v2'),blanks=data.trace.filter(x=>x.mood===item.targetMood&&!x.decoded&&!x.canvas),stale=data.trace.filter(x=>x.mood===item.targetMood&&x.liveMood&&x.liveMood!==item.targetMood),old=data.sources.filter(x=>x.type==='start'&&x.mood===item.mood).at(-1),next=data.sources.find(x=>x.type==='start'&&x.mood===item.targetMood),stop=old&&data.sources.find(x=>x.id===old.id&&(x.type==='stop'||x.type==='ended')&&x.ms>=t0-30);const expected=cues[item.target],mismatch=data.trace.filter(x=>x.mood===item.targetMood&&x.source==='mfa-ru-v2'&&Number.isFinite(x.seconds)).filter(x=>{let key=null;for(const [t,k] of expected[1])if(t<=x.seconds*100)key=k;else break;return key!==x.viseme});const summary={rate,from:item.mood,to:item.targetMood,source:item.id,target:item.target,beforeAudioSec:before.pose.seconds,firstNewPanelMs:firstNew?firstNew.ms-t0:null,firstRenderMs:newRender?newRender.ms-t0:null,firstNewVoiceMs:firstPose?firstPose.ms-t0:null,visibleBlankFrames:blanks.length,staleCanvasFrames:stale.length,oldAudioStopAfterTapMs:stop?stop.ms-t0:null,newAudioStartAfterTapMs:next?next.ms-t0:null,overlapMs:stop&&next?Math.max(0,stop.ms-next.ms):null,newCueMismatches:mismatch.length,newCueSamples:data.trace.filter(x=>x.mood===item.targetMood&&x.source==='mfa-ru-v2').length,afterAudioSec:after.pose.seconds,afterMood:after.live.mood,errors};console.log('SWITCH',JSON.stringify(summary));fs.writeFileSync(path.join(OUT,`rate${rate}-${item.id}.json`),JSON.stringify({summary,data}));await tap(page,'.tb-lira-close');}finally{await context.close();}}
(async()=>{fs.mkdirSync(OUT,{recursive:true});const {server,url}=await listen();try{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--disable-gpu','--renderer-process-limit=2']});try{for(const r of [1,4])for(const c of cases)await runOne(b,url,r,c)}finally{await b.close()}}finally{server.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
