'use strict';
// Native local game page and production Lira launcher/speech. No user data,
// no external network, no fake animation state; only an isolated QA hero and
// explicit authored dialogue receipt per expression.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require('playwright');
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
async function captureFrame(page,name){const s=await page.locator('.tb-lira-live-portrait').evaluate(c=>c.toDataURL());fs.writeFileSync(path.join(OUT,name+'.png'),Buffer.from(s.split(',')[1],'base64'));}
async function recordStart(page){
 return page.evaluate(()=>{
  try{
   const canvas=document.querySelector('.tb-lira-live-portrait'),stream=canvas.captureStream(60);
   if(window.__qaVoiceCapture)for(const track of window.__qaVoiceCapture.stream.getAudioTracks())stream.addTrack(track);
   const mime=MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')?'video/webm;codecs=vp8,opus':'video/webm';
   const chunks=[],r=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1800000,audioBitsPerSecond:96000});
   window.__qaRecording={r,chunks};r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};r.start();return true;
  }catch(_){return false;}
 });
}
async function recordStop(page,name){
 const data=await page.evaluate(async()=>{const {r,chunks}=window.__qaRecording||{};if(!r)return '';await new Promise(resolve=>{r.onstop=resolve;r.stop();});const blob=new Blob(chunks,{type:'video/webm'});return await new Promise(resolve=>{const rd=new FileReader();rd.onload=()=>resolve(rd.result);rd.readAsDataURL(blob);});});
 if(data)fs.writeFileSync(path.join(OUT,name+'.webm'),Buffer.from(data.split(',')[1],'base64'));
}
async function runNormal(browser,url,engine,viewport,evidence){
 const {context,page,errors}=await nativeSetup(browser,url,viewport);
 try{
  for(const mood of (evidence?Object.keys(CASES):['smirk','annoyed'])){
   await openMood(page,mood);await page.waitForFunction(m=>TowerboundLiraLive.status().running&&TowerboundLiraLive.status().mood===m,mood);
   const opened=await info(page);assert.equal(opened.style,opened.canvasStyle,'canvas preserves actual image fit');
   assert.ok(opened.canvas[2]>0&&opened.canvas[3]>0&&opened.canvis==='visible');
   assert.ok(opened.card[0]>=-1&&opened.card[1]>=-1&&opened.card[0]+opened.card[2]<=viewport.width+1&&opened.card[1]+opened.card[3]<=viewport.height+1,'original fully contained card');
   // Neutral baseline from actual native layout; remove only the added layer
   // and its animation override. No design or assets are swapped.
   if(evidence){
    await page.evaluate(()=>TowerboundLiraLive.unmount());await page.screenshot({path:path.join(OUT,engine+'-'+mood+'-before.png'),animations:'disabled'});
    const before=await info(page);await page.evaluate(()=>TowerboundLiraLive.mount(document.querySelector('.tb-lira-pop:not(.is-hidden)')));
    await page.waitForFunction(()=>TowerboundLiraLive.status().running);
    const after=await info(page);for(let i=0;i<4;i++)assert.ok(Math.abs(after.card[i]-before.card[i])<.75,'native card geometry unchanged');
    await page.screenshot({path:path.join(OUT,engine+'-'+mood+'-after.png')});
    await captureFrame(page,engine+'-'+mood+'-neutral');
   }
   // Actual user control stops and restarts the exact original recording.
   if(await page.locator('[data-aaa-speech-controls] button').getAttribute('aria-pressed')==='false')await tap(page,'[data-aaa-speech-controls] button');
   const stopped=await info(page);assert.equal(stopped.playing,false);
   const rec=evidence&&await recordStart(page);
   await tap(page,'[data-aaa-speech-controls] button');
   // Observe inside the real renderer at RAF cadence. Slow WebKit IPC
   // screenshots can otherwise miss a sub-200ms eyelid closure entirely.
   const observed=await page.evaluate(({duration,evidence})=>new Promise(resolve=>{
    const samples=[],shots={};const start=performance.now();
    function watch(now){
     const p=document.querySelector('.tb-lira-pop:not(.is-hidden)'),canvas=p?.querySelector('.tb-lira-live-portrait');
     const live=TowerboundLiraLive.status(),pose=TowerboundSpeech.getLiraSpeechPose(p);
     samples.push({live,pose,playing:TowerboundSpeech.isPlaying(),audioContext:window.__qaCtx?.state});
     if(evidence&&canvas){
      if(live.blink>.78&&!shots.blink)shots.blink=canvas.toDataURL();
      if(live.mouth>.42&&!shots.mouth)shots.mouth=canvas.toDataURL();
      if(now-start>2300&&!shots.breath)shots.breath=canvas.toDataURL();
     }
     if(now-start>=duration){resolve({samples,shots});return;}
     requestAnimationFrame(watch);
    }
    requestAnimationFrame(watch);
   }),{duration:({smirk:5400,laugh:10500,annoyed:12500,flirt:5400}[mood]),evidence});
   const samples=observed.samples,hasBlink=samples.some(v=>v.live.blink>.35),hasMouth=samples.some(v=>v.live.mouth>.12),hadVoice=samples.some(v=>v.pose.speaking),voiceWasPCM=samples.some(v=>v.pose.speaking&&v.pose.kind==='pcm'),voiceWasPhonetic=samples.some(v=>v.pose.speaking&&v.pose.kind==='phonetic');
   for(const [label,data] of Object.entries(observed.shots))fs.writeFileSync(path.join(OUT,engine+'-'+mood+'-'+label+'.png'),Buffer.from(data.split(',')[1],'base64'));
   if(rec)await recordStop(page,engine+'-'+mood+'-live');
   console.log('OBSERVED',engine,mood,JSON.stringify({samples:samples.length,first:samples[0].live,last:samples.at(-1).live,maxBlink:Math.max(...samples.map(s=>s.live.blink)),voiceWasPCM}));
   assert.ok(samples.some(s=>s.live.atlasReady&&s.live.mouthPaints>0),'original mouth atlas actually renders');
   const mfaSamples=samples.filter(s=>s.pose.source==='mfa-ru-v2');
   const closedPhones=phonemeEvidence[CASES[mood]].phones.filter(p=>p[2]&&'mbp'.includes(p[2][0]));
   const matched=closedPhones.filter(([a,b])=>mfaSamples.some(s=>s.pose.seconds>=a&&s.pose.seconds<b&&s.live.mouthShape==='A'));
   console.log('MFA-CLOSURES',mood,matched.length+'/'+closedPhones.length);
   assert.ok(matched.length>=Math.max(1,closedPhones.length-1),'visible exact audio-clock bilabial closures');
   assert.ok(hadVoice,engine+' '+mood+' actual recording starts');
   assert.ok(voiceWasPhonetic,engine+' '+mood+' exact recording cues drive mouth');
   assert.ok(hasMouth,engine+' '+mood+' mouth opens during real playback');
   assert.ok(hasBlink,engine+' '+mood+' eye motion');
   assert.ok(samples.at(-1).live.frames>samples[0].live.frames+20,engine+' '+mood+' continues bounded frame loop');
   console.log('NATIVE',JSON.stringify({engine,viewport,mood,samples:samples.length,frames:samples.at(-1).live.frames-samples[0].live.frames,hadVoice,voiceWasPCM,voiceWasPhonetic,maxMouth:Math.max(...samples.map(s=>s.live.mouth)),maxBlink:Math.max(...samples.map(s=>s.live.blink)),card:opened.card,portrait:opened.image,canvas:opened.canvas,errors:errors.slice(0,4)}));
   if(evidence){await page.waitForFunction(()=>!TowerboundSpeech.isPlaying()&&TowerboundLiraLive.status().mouth===0,null,{timeout:18000});const ended=await info(page);assert.equal(ended.playing,false,'original recorded line naturally ends');assert.equal(ended.live.mouth,0,'mouth fully rests after the final voiced syllable');}
   // Muting must bring the mouth to rest while idle animation stays active.
   await tap(page,'[data-aaa-speech-controls] button');await delay(700);
   const mute=await info(page);assert.equal(mute.pose.speaking,false);assert.equal(mute.live.mouth,0);assert.equal(mute.live.running,true);
   await tap(page,'.tb-lira-close');
   await page.waitForFunction(()=>!TowerboundLiraLive.status().mounted&&!document.querySelector('.tb-lira-live-portrait')&&!TowerboundSpeech.isPlaying());
  }
  await openMood(page,'flirt');await page.waitForFunction(()=>TowerboundLiraLive.status().running);
  await page.evaluate(()=>document.body.classList.add('tbp-low-effects'));
  await page.waitForFunction(()=>!TowerboundLiraLive.status().running);
  await page.evaluate(()=>document.body.classList.remove('tbp-low-effects'));
  await page.waitForFunction(()=>TowerboundLiraLive.status().running);
  await page.evaluate(()=>document.querySelector('.tb-lira-pop:not(.is-hidden)').classList.add('tb-aaa-campaign-open'));
  await page.waitForFunction(()=>!TowerboundLiraLive.status().running&&!TowerboundSpeech.isPlaying());
  await page.evaluate(()=>document.querySelector('.tb-lira-pop:not(.is-hidden)').classList.remove('tb-aaa-campaign-open'));
  await page.waitForFunction(()=>TowerboundLiraLive.status().running);
  await page.evaluate(()=>TowerboundSpeech.configure({context:()=>null}));
  if(await page.locator('[data-aaa-speech-controls] button').getAttribute('aria-pressed')==='false')await tap(page,'[data-aaa-speech-controls] button');
  await tap(page,'[data-aaa-speech-controls] button');
  await page.waitForFunction(()=>['phonetic','media-clock'].includes(TowerboundSpeech.getLiraSpeechPose(document.querySelector('.tb-lira-pop:not(.is-hidden)')).kind),null,{timeout:5000});
  await tap(page,'.tb-lira-close');
  assert.equal(await page.evaluate(()=>TowerboundLiraLive.status().mounted||TowerboundSpeech.isPlaying()),false,'close while actual HTMLAudio fallback is playing releases both');
 }finally{await context.close();}
}
async function runReduced(browser,url,engine,viewport){
 const {context,page}=await nativeSetup(browser,url,viewport,true);
 try{await openMood(page,'smirk');await delay(500);
 const v=await info(page);
 assert.equal(v.live.running,false);assert.ok(!v.canvas||v.canvis==='hidden');assert.ok(v.image[2]>0);
 assert.ok(v.card[2]>0);await tap(page,'.tb-lira-close');
 assert.equal(await page.evaluate(()=>TowerboundLiraLive.status().mounted),false);
 console.log('REDUCED',engine,JSON.stringify(viewport),'original visible; no rig loop; close succeeds');
 }finally{await context.close();}
}
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const {server,url}=await listen();
 try{
  const selected=process.env.LIRA_ENGINE||'chromium',engine=selected==='webkit'?webkit:chromium;
  const browser=await engine.launch(selected==='webkit'?{headless:true}:{headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--disable-gpu','--renderer-process-limit=2']});
  try{
   await runNormal(browser,url,selected,{width:440,height:956},true);
   await runReduced(browser,url,selected,{width:375,height:812});
   if(selected==='webkit'||process.env.LIRA_EXTRA_VIEWPORTS==='1')await runNormal(browser,url,selected,{width:440,height:770},false);
   if(process.env.LIRA_EXTRA_VIEWPORTS==='1')await runNormal(browser,url,selected,{width:390,height:844},false);
  }finally{await browser.close();}
 }finally{server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
