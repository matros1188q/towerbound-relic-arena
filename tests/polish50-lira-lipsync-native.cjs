'use strict';
// Read-only native QA of the exact authorized Lira recordings and authored
// portrait. Synthetic local account only; normal HTTP cache, no external I/O.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{chromium}=require('playwright');
const root=process.cwd(),out=path.join(root,'qa-artifacts','polish50-lira-lipsync'),base='http://127.0.0.1:8123/';
fs.mkdirSync(out,{recursive:true});
const cloud='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-visual-audit"}},getSeasonElection:async()=>({data:{source:"closed_season_poll",seasonId:Math.floor(Date.now()/2592000000),serverNow:new Date().toISOString(),selectedChoice:null}}),queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true,client:{auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}})},rpc:async()=>({data:[],error:null}),functions:{invoke:async()=>({data:{status:"none"},error:null})}}};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const original=fs.readFileSync(path.join(root,'lira-companion.js'),'utf8'),key='window.TowerboundLira={open:showManual,';
assert.equal(original.split(key).length,2);
const fixture=original.replace(key,"if(window.__TB_BALANCE_TEST_MODE){window.__qaLiraShow=(id)=>{const line=allStoryLines().concat(relationshipScenes).find(x=>x.id===id);if(!line)throw Error('Missing canonical Lira line '+id);hide(true);show(line);return {id:line.id,mood:line.mood,text:liraSpokenText(line),voiceId:line.voiceId||line.id};};}"+key);
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json; charset=utf-8','.woff2':'font/woff2','.woff':'font/woff','.mp3':'audio/mpeg'};
let missing=[],served=[];
const server=http.createServer((req,res)=>{
 let f;try{f=decodeURIComponent(new URL(req.url,base).pathname.slice(1))||'index.html'}catch{res.writeHead(400);return res.end();}
 function body(type,value,cache='public, max-age=600'){res.writeHead(200,{'Content-Type':type,'Cache-Control':cache});res.end(value);}
 if(/\.(mp3|wav|ogg|mp4)$/i.test(f)&&!/^assets\/voice\/lira\/[a-z0-9_-]+\.mp3$/i.test(f)){res.writeHead(204);return res.end();}
 if(f==='qa-phaser.js')return body('application/javascript',fs.readFileSync(require.resolve('phaser/dist/phaser.min.js')));
 if(f==='towerbound-cloud.js')return body('application/javascript',cloud,'no-store');
 if(f==='lira-companion.js')return body('application/javascript',fixture,'no-store');
 const local=path.resolve(root,f);assert(local.startsWith(root+path.sep));
 if(!fs.existsSync(local)||!fs.statSync(local).isFile()){if(!/favicon\.ico$/.test(f))missing.push(f);res.writeHead(404);return res.end();}
 if(f==='index.html'){let html=fs.readFileSync(local,'utf8').replace('https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js','./qa-phaser.js').replace(/<link\b[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/gi,'');return body(mime['.html'],html,'no-store');}
 const bytes=fs.readFileSync(local);if(/^assets\/voice\/lira\//.test(f)||/^assets\/lira\/mouth-/.test(f))served.push({path:f,hash:crypto.createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length});
 body(mime[path.extname(local)]||'application/octet-stream',bytes);
});
const cases=[
 {name:'smirk-russian',id:'battle',mood:'smirk',w:440,h:956},
 {name:'laugh-russian',id:'floor5',mood:'laugh',w:375,h:812},
 {name:'annoyed-russian',id:'deck',mood:'annoyed',w:440,h:956},
 {name:'flirt-desktop',id:'route_portal_protect',mood:'flirt',w:1440,h:900},
 {name:'media-fallback',id:'route_portal_protect',mood:'flirt',w:440,h:956,media:true},
 {name:'reduced-motion',id:'floor5',mood:'laugh',w:440,h:956,reduced:true},
 {name:'mute-close',id:'battle',mood:'smirk',w:440,h:956,mute:true},
 {name:'english-no-recording',id:'battle',mood:'smirk',w:440,h:956,english:true}
].filter(x=>!process.env.QA_LIRA_CASE||process.env.QA_LIRA_CASE===x.name);assert(cases.length);
const fullCols='XABCDEFGHI',transitions=[...'CDEFGHI'].map(k=>'B'+k).concat(['DG','GI','CG','CH','HI','DH','EG','EH']);
async function record(browser,test){
 missing=[];served=[];const errors=[];
 const page=await browser.newPage({viewport:{width:test.w,height:test.h},isMobile:test.w<900,hasTouch:test.w<900,deviceScaleFactor:1,locale:test.english?'en-US':'ru-RU',timezoneId:'Europe/Moscow',serviceWorkers:'block',reducedMotion:test.reduced?'reduce':'no-preference'});
 page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(test=>{
  window.__TB_BALANCE_TEST_MODE=true;localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1',test.english?'en':'ru');localStorage.setItem('tb_lira_voice_enabled','1');
  const q=window.__qaLip={active:false,starts:[],draws:[],samples:[],mediaStarts:[],drawErrors:[]};
  const sourceProto=window.AudioBufferSourceNode?.prototype;if(sourceProto){const original=sourceProto.start;sourceProto.start=function(when,...args){if(q.active&&this.buffer)q.starts.push({ctx:this.context,start:when||this.context.currentTime,duration:this.buffer.duration,sampleRate:this.buffer.sampleRate,t:performance.now()});return original.call(this,when,...args)};}
  const mediaProto=window.HTMLMediaElement?.prototype;if(mediaProto){const original=mediaProto.play;mediaProto.play=function(...args){if(q.active&&/\/assets\/voice\/lira\//.test(this.src))q.mediaStarts.push({element:this,path:this.src,t:performance.now()});return original.apply(this,args)};}
  const ctx=window.CanvasRenderingContext2D?.prototype;if(ctx){const original=ctx.drawImage;ctx.drawImage=function(src,...args){
   if(q.active&&this.canvas?.classList?.contains('tb-lira-live-portrait')&&/\/assets\/lira\/mouth-(rig|transitions)/.test(src?.src||'')){
    try{const p=window.TowerboundSpeech?.getLiraSpeechPose(document.querySelector('.tb-lira-pop'));q.draws.push({t:performance.now(),path:src.src,sx:args[0],sy:args[1],sw:args[2],sh:args[3],dx:args[4],dy:args[5],dw:args[6],dh:args[7],pose:p});}catch(e){q.drawErrors.push(String(e))}
   }return original.call(this,src,...args);};}
 },test);
 try{
  await page.goto(base+'?localQA=lira-lipsync',{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.TowerboundBalanceQA?.engine()&&TowerboundCloud?.signedIn&&window.TowerboundOnline&&window.TowerboundSpeech&&window.TowerboundLiraLive&&window.__qaLiraShow,{timeout:90000});
  await page.evaluate(test=>{window.dispatchEvent(new Event('towerbound-auth-change'));const q=TowerboundBalanceQA,e=q.engine();q.createCharacter('QA речь','assassin');q.prepareSpecialization('poison',10);e.state.account.settings={...e.state.account.settings,sound_enabled:true,volume_master:1,volume_effects:1};TowerboundCloud.session={user:{id:'qa-local'}};const c=e.state.characters[0];localStorage.setItem('tb-lira-companion-v2-'+encodeURIComponent('qa-local::'+c.id),JSON.stringify({id:'qa-local::'+c.id,accountId:'qa-local',characterId:c.id,trust:4,seen:['welcome'],relationship:{warmth:0,respect:0,honesty:0,shared:0}}));TowerboundReworkUI.showMap();TowerboundLira.close(true);TowerboundSpeech.cancel();TowerboundCloud.client=null;document.querySelector('[data-aaa-intro-skip]')?.click();if(test.media)TowerboundSpeech.configure({context:()=>null});},test);
  await page.mouse.click(5,5);
  const line=await page.evaluate(id=>{const q=window.__qaLip;q.active=true;q.start=performance.now();const rec=window.__qaLiraShow(id);const panel=document.querySelector('.tb-lira-pop');q.panel=panel;const sample=()=>{if(!q.active)return;try{const p=TowerboundSpeech.getLiraSpeechPose(q.panel),r=TowerboundLiraLive.status(),canvas=q.panel?.querySelector('canvas.tb-lira-live-portrait'),ctx=q.starts.findLast(s=>s.ctx?.state==='running')?.ctx,stamp=ctx?.getOutputTimestamp?.(),media=q.mediaStarts.at(-1)?.element;q.samples.push({t:performance.now(),p,r,canvas:!!canvas,canvasVisible:!!canvas&&getComputedStyle(canvas).visibility==='visible'&&!canvas.hidden,ctxTime:ctx?.currentTime,outputTime:stamp?.contextTime,outputPerformance:stamp?.performanceTime,mediaTime:media?.currentTime});}catch(e){q.drawErrors.push(String(e))}requestAnimationFrame(sample);};requestAnimationFrame(sample);return rec;},test.id);
  assert.equal(line.mood,test.mood);const plan=await page.evaluate(({line,test})=>TowerboundSpeech.recordedPlan(line.voiceId,line.text,test.english?'en':'ru'),{line,test});
  if(test.english){assert.equal(plan.length,0);await page.waitForTimeout(1400);}
  else{
   assert(plan.length>=1,'exact recorded plan required');
   await page.waitForFunction(()=>TowerboundSpeech.getLiraSpeechPose(document.querySelector('.tb-lira-pop')).speaking,{timeout:12000});
   if(!test.reduced){await page.waitForFunction(()=>TowerboundLiraLive.status().atlasReady&&TowerboundLiraLive.status().mood&&TowerboundLiraLive.status().mouthPaints>0,{timeout:12000});}
   if(test.mute){await page.waitForTimeout(1200);await page.locator('.tb-lira-pop [data-aaa-speech-controls] button').click();await page.waitForTimeout(300);const muted=await page.evaluate(()=>({playing:TowerboundSpeech.isPlaying(),pose:TowerboundSpeech.getLiraSpeechPose(document.querySelector('.tb-lira-pop')),status:TowerboundLiraLive.status()}));assert(!muted.playing&&!muted.pose.speaking&&!muted.status.speaking,'actual mute stops audio and mouth');await page.locator('.tb-lira-pop .tb-lira-close').click();await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>TowerboundLiraLive.status().mounted),false);}
   else{await page.waitForFunction(()=>!TowerboundSpeech.isPlaying(),{timeout:30000});await page.waitForTimeout(300);}
  }
  const trace=await page.evaluate(()=>{const q=window.__qaLip;q.active=false;return{lineStart:q.start,starts:q.starts.map(({ctx,...s})=>({...s,baseLatency:ctx?.baseLatency,outputLatency:ctx?.outputLatency})),mediaStarts:q.mediaStarts.map(({element,...s})=>({...s,duration:element.duration})),draws:q.draws,samples:q.samples,drawErrors:q.drawErrors,final:TowerboundLiraLive.status(),playing:TowerboundSpeech.isPlaying()};});
  const visible=trace.samples.filter(s=>s.p.speaking&&s.p.kind==='phonetic'),draws=trace.draws.map(d=>{const mid=d.path.includes('transitions'),sh=mid?transitions[Math.round(d.sx/d.sw)]:fullCols[Math.round(d.sx/d.sw)],p=d.pose,expected=p?.viseme,allowed=sh===expected||mid&&sh===[p?.previousViseme,expected].sort().join('')&&p?.visemeAgeMs<40;return {...d,sh,expected,allowed}}),badDraws=draws.filter(d=>d.pose?.kind==='phonetic'&&!d.allowed&&d.pose?.visemeAgeMs>18);
  const badHold=visible.filter(s=>s.canvasVisible&&s.p.visemeAgeMs>34&&s.r.mouthShape!==s.p.viseme&&s.r.mouthShape!==[s.p.previousViseme,s.p.viseme].sort().join(''));
  const longClosures=[];for(const s of visible){if(s.p.viseme==='A'&&s.p.visemeDurationMs>=40){const cueKey=Math.round((s.p.seconds-s.p.visemeAgeMs/1000)*100);let c=longClosures.find(x=>x.key===cueKey);if(!c){c={key:cueKey,duration:s.p.visemeDurationMs,frames:0,painted:false};longClosures.push(c);}c.frames++;if(s.r.mouthShape==='A')c.painted=true;}}
  const poseKinds=[...new Set(trace.samples.filter(s=>s.p.speaking).map(s=>s.p.source||s.p.kind))];
  const clockError=visible.filter(s=>Number.isFinite(s.mediaTime)).map(s=>Math.abs(s.p.seconds-s.mediaTime)*1000);
  const outputDelay=visible.filter(s=>Number.isFinite(s.outputTime)&&s.outputTime>0&&Number.isFinite(s.ctxTime)).map(s=>(s.ctxTime-s.outputTime)*1000);
  const metrics={name:test.name,line,mood:test.mood,plan,traceFrames:trace.samples.length,exactFrames:visible.length,activeFrames:trace.samples.filter(s=>s.p.speaking).length,canvasFrames:trace.samples.filter(s=>s.canvasVisible).length,poseKinds,draws:draws.length,badDraws:badDraws.length,badHolds:badHold.length,longClosures,outputDelayMs:outputDelay.length?{min:Math.min(...outputDelay),max:Math.max(...outputDelay),mean:outputDelay.reduce((a,b)=>a+b,0)/outputDelay.length}:null,mediaClockErrorMs:clockError.length?Math.max(...clockError):null,starts:trace.starts,mediaStarts:trace.mediaStarts,final:trace.final,playing:trace.playing,errors,missing,served};
  console.log('LIRA_AUDIT',JSON.stringify(metrics));
  console.log('LIRA_TIMELINE',JSON.stringify({draws:draws.map(d=>({t:Math.round(d.t-trace.lineStart),sh:d.sh,expected:d.expected,age:d.pose?.visemeAgeMs,seconds:d.pose?.seconds,allowed:d.allowed})),badHolds:badHold.map(s=>({t:Math.round(s.t-trace.lineStart),expected:s.p.viseme,shown:s.r.mouthShape,age:s.p.visemeAgeMs,duration:s.p.visemeDurationMs,seconds:s.p.seconds})).slice(0,100)}));
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);assert.deepEqual(trace.drawErrors,[]);
  if(test.english){assert.equal(trace.starts.length,0);assert.equal(trace.mediaStarts.length,0);assert.equal(metrics.activeFrames,0);}
  else{assert(metrics.activeFrames>0,'actual recorded voice pose');assert(visible.length>0,'actual exact forced alignment playback');assert(poseKinds.includes('mfa-ru-v2'));for(const p of plan){const asset=p.replace(/^\.\//,'').split('?')[0];assert(served.some(r=>r.path===asset&&r.hash.startsWith(p.match(/-([a-f0-9]{12})$/)[1])),'actual recording hash');}if(test.reduced){assert(!metrics.canvasFrames,'reduced motion no live portrait');assert.equal(draws.length,0);}else{assert(draws.length>0,'actual authored lip atlas painted');assert(metrics.canvasFrames>0);}if(!test.mute){assert(!trace.playing,'voice ended naturally');assert(!trace.final.speaking,'mouth stops at natural end');}}
  fs.writeFileSync(path.join(out,test.name+'.json'),JSON.stringify({metrics,trace,draws,badDraws,badHold},null,2));
  if(!test.mute&&await page.locator('.tb-lira-pop').count())await page.screenshot({path:path.join(out,test.name+'-neutral.jpg'),type:'jpeg',quality:80});
 }finally{await page.close();}
}
(async()=>{await new Promise((resolve,reject)=>server.listen(8123,'127.0.0.1',resolve).on('error',reject));const browser=await chromium.launch({headless:true,args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});try{for(const t of cases)await record(browser,t);}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1;});
