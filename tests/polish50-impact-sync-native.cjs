'use strict';
// Run on isolated QA branch, using only checkout assets and synthetic state.
// npm install --no-save --ignore-scripts playwright@1.54.2 phaser@3.90.0
// npx playwright install --with-deps chromium
// node tests/polish50-perspective-native.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=process.cwd(),out=path.join(root,'artifacts','polish50-impact-sync'),base='http://127.0.0.1:8123/';
fs.mkdirSync(out,{recursive:true});
const cloud='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-visual-audit"}},getSeasonElection:async()=>({data:{source:"closed_season_poll",seasonId:Math.floor(Date.now()/2592000000),serverNow:new Date().toISOString(),selectedChoice:null}}),queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true,client:{auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}})},rpc:async()=>({data:[],error:null}),functions:{invoke:async()=>({data:{status:"none"},error:null})}}};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const original=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),key='window.TowerboundPlayerInsights?.bind(playerInsightContext);';assert.equal(original.split(key).length,2);
const hook=`if(window.__TB_BALANCE_TEST_MODE){window.__qaAttackState=()=>JSON.parse(JSON.stringify({battle,character:live(),account:engine.state.account}));window.__qaFootScene=(mode,stage,count)=>{const c=live(),q=TowerboundBalanceQA;q.startStage(stage);const source=battle.enemies.slice();battle.enemies=[{...JSON.parse(JSON.stringify(source[0])),index:0}];battle.targetIndex=0;selectBattleTarget(0,false);planEnemyIntents();const candidates=Object.values(CARD_DATABASE).filter(card=>card&&deckClassScope(c,card)&&(card.classId===c.classId||card.class_id===c.classId)&&Number(card.cost)>=0&&Number(card.cost)<=3&&Number(cardEffects(card).damage)>0&&!card.costX&&!card.isXCost&&cardChoiceOptions(card,c,battle.enemies[0],battle).length===1);candidates.sort((a,b)=>Math.abs(Number(a.cost)-1)-Math.abs(Number(b.cost)-1)||Number(cardEffects(b).damage)-Number(cardEffects(a).damage)||a.id.localeCompare(b.id));const card=candidates[0];if(!card)throw Error('Missing class-specific attack candidate '+c.classId);c.hand=[createCardInstance(card.id),createCardInstance('defend'),createCardInstance('dash')];c.currentEnergy=3;render();};const originalSfx=playSfx;playSfx=function(kind,options){const previous=window.__qaCueContext;window.__qaCueContext={kind,role:options?.role||null};if(window.__qaTrace)window.__qaTrace.calls.push({t:performance.now()-window.__qaTrace.start,kind,role:options?.role||null});try{return originalSfx.apply(this,arguments)}finally{window.__qaCueContext=previous;}};window.__qaAudioCtx=()=>playSfx.bank?.ctx||audioContext;window.__qaAudioBank=()=>playSfx.bank;window.__qaWarmSfx=()=>playSfx('click');}`;
const fixture=original.replace(key,key+hook);
// The progression module increments real elapsed-playtime once per 10 s.
// Freeze ONLY this independently scheduled accounting tick in synthetic
// QA, not engine/battle/animation timers; boot/auth tracking remains live.
const progressionSource=fs.readFileSync(path.join(root,'progression-24.js'),'utf8'),playTick='setInterval(playTick,10000);';
assert.equal(progressionSource.split(playTick).length,2,'expected exact independent playtime accounting interval');
const progressionFixture=progressionSource.replace(playTick,'if(!window.__TB_BALANCE_TEST_MODE)setInterval(playTick,10000);');

const cfg=(name,classId,stage=92,motion=true)=>({name,w:440,h:956,stage,count:1,mode:'normal',classId,gender:'male',motion});
const cases=[cfg('duelist-physical','duelist'),cfg('destroyer-boss','destroyer',250),cfg('dragonkin-dark','dragonkin'),cfg('bishop-light','bishop'),cfg('assassin-atlas','assassin'),cfg('elemental-reduced','elemental',92,false)];
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json; charset=utf-8','.woff2':'font/woff2','.woff':'font/woff'};
const media=(f)=>/\.(mp3|wav|ogg|mp4)$/i.test(f);
async function open(browser,test,variant){
 const page=await browser.newPage({viewport:{width:test.w,height:test.h},isMobile:test.w<900,hasTouch:test.w<900,deviceScaleFactor:1,locale:'ru-RU',timezoneId:'Europe/Moscow',serviceWorkers:'block',reducedMotion:test.motion?'no-preference':'reduce'});
 const errors=[],missing=[];
 page.on('pageerror',err=>errors.push(String(err)));
 const requests=[];
 page.on('request',r=>{if(/assets\/characters\/rear\//.test(r.url()))requests.push({type:'request',url:r.url(),t:Date.now()});});
 page.on('response',r=>{if(/assets\/characters\/rear\//.test(r.url()))requests.push({type:'response',url:r.url(),status:r.status(),t:Date.now()});});
 serverMissing=missing;
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;let seed=5192;window.__qaReset=()=>{seed=5192};Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1','ru');
 const proto=AudioBufferSourceNode.prototype,actual=proto.start;proto.start=function(when,...args){const result=actual.call(this,when,...args);const q=window.__qaTrace,cue=window.__qaCueContext;if(q&&cue&&this.buffer){const ctx=this.context,at=performance.now(),data=this.buffer.getChannelData(0);let peak=0,first=-1;for(let i=0;i<data.length;i++){const amplitude=Math.abs(data[i]);peak=Math.max(peak,amplitude);if(first<0&&amplitude>.002)first=i;}const timestamp=ctx.getOutputTimestamp?.(),scheduled=Number.isFinite(when)?Math.max(when,ctx.currentTime):ctx.currentTime;const onset=timestamp&&timestamp.performanceTime>0?timestamp.performanceTime+(scheduled-timestamp.contextTime)*1000:at+(scheduled-ctx.currentTime)*1000;q.sources.push({kind:cue.kind,role:cue.role,state:ctx.state,t:at-q.start,scheduledMs:onset-q.start,firstSignalMs:first<0?null:first/this.buffer.sampleRate*1000,pcmPeak:peak,seconds:this.buffer.duration,sampleRate:this.buffer.sampleRate,outputLatency:ctx.outputLatency||0});}return result;};
 });
 if(test.warm){await page.goto(base+'assets/characters/rear/male-'+test.classId+'.webp',{waitUntil:'load'});await page.locator('img').first().evaluate(img=>img.decode());}
 await page.goto(base+'?localQA=attack-audit',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.TowerboundBalanceQA?.engine()&&TowerboundCloud?.signedIn&&window.TowerboundOnline&&window.TBHearthLayouts&&window.TBHearthResidentActivity&&window.TowerboundProgression,{timeout:90000});
 await page.evaluate(test=>{window.dispatchEvent(new Event('towerbound-auth-change'));const q=TowerboundBalanceQA,e=q.engine();e.state.account.settings={...e.state.account.settings,sound_enabled:true,music_enabled:false,volume_master:1,volume_effects:.8,volume_music:0};q.createCharacter('QA анимация',test.classId);const c=e.state.characters[0];c.gender=test.gender;c.progress.highestEver=250;c.progress.currentStage=test.stage;c.level=55;c.cardDecks={active:'qa',equipped:'',list:[{id:'qa',name:'QA',icon:0,cards:[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')]}]};e.selectSavedDeck(c.id,'qa');TowerboundCloud.session={user:{id:'qa-local'}};localStorage.setItem('tb-lira-companion-v2-'+encodeURIComponent('qa-local::'+c.id),JSON.stringify({id:'qa-local::'+c.id,accountId:'qa-local',characterId:c.id,trust:4,seen:['welcome'],relationship:{warmth:0,respect:0,honesty:0,shared:0}}));TowerboundReworkUI.showMap();TowerboundLira?.close(true);TowerboundSpeech?.cancel();TowerboundCloud.client=null;document.querySelector('[data-aaa-intro-skip]')?.click();if(c.run.mapEvents)c.run.mapEvents[test.stage]=null;window.__qaReset();window.__qaFootScene(test.mode,test.stage,test.count)},test);
 return {page,errors,missing,requests};
}
async function record(browser,test){
 const {page,errors,missing}=await open(browser,test,'baseline');
 try{
  await page.waitForSelector('.new-battle-wrap .new-hero-stage-img',{state:'attached',timeout:30000});
  await page.evaluate(async()=>{for(const e of document.images){const r=e.getBoundingClientRect();if(r.width&&r.height&&r.bottom>0&&r.top<innerHeight)e.loading='eager'}await Promise.all([...document.images].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&r.bottom>0&&r.top<innerHeight}).map(e=>e.decode().catch(()=>{})))});
  await page.waitForFunction(()=>document.querySelector('.new-hero-stage-img')?.naturalWidth&&document.querySelector('.new-enemy-img')?.naturalWidth);
  // Genuine user gesture initializes the actual game WebAudio context. A
  // separate existing click cue warms the real SFX bank before recording.
  await page.touchscreen.tap(test.w/2,125);
  await page.evaluate(()=>window.__qaWarmSfx());await page.waitForFunction(()=>window.__qaAudioCtx()?.state==='running'&&window.__qaAudioBank()?.gain,null,{timeout:10000});
  await page.waitForTimeout(500);
  const card=page.locator('#cardHand [data-card-play="0"]').first();assert(await card.isVisible());
  const before=await page.evaluate(()=>window.__qaAttackState());const actualCard=before.character.hand[0],enemy=before.battle.enemies[0];
  assert(actualCard&&(actualCard.classId===test.classId||actualCard.class_id===test.classId));
  assert(enemy.hp>0);
  await page.evaluate(()=>{
   const bank=window.__qaAudioBank(),ctx=bank.ctx,analyser=ctx.createAnalyser();analyser.fftSize=512;bank.gain.connect(analyser);
   const stream=ctx.createMediaStreamDestination();bank.gain.connect(stream);const recorder=new MediaRecorder(stream.stream,{mimeType:'audio/webm;codecs=opus'}),chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   window.__qaTrace={start:performance.now(),calls:[],sources:[],events:[],samples:[],animations:[],firstVisible:{},done:false,analyser,stream,recorder,chunks};
   const q=window.__qaTrace;recorder.start();
   document.addEventListener('tb:combat-animation',e=>{const d=e.detail||{};q.events.push({time:performance.now()-q.start,className:d.className,duration:d.duration,eventId:d.eventId,impactId:d.impactId,impactHoldMs:d.impactHoldMs,elapsed:d.elapsed,target:e.target?.className});},true);
   document.addEventListener('animationstart',e=>{if(e.target?.dataset?.cineImpact)q.animations.push({t:performance.now()-q.start,id:e.target.dataset.cineImpact,kind:e.target.dataset.cineImpactKind,animation:e.animationName,pseudo:e.pseudoElement||'',text:e.target.textContent});},true);
   const soundData=new Float32Array(analyser.fftSize);
   const raf=()=>{if(q.done)return;const t=performance.now()-q.start;analyser.getFloatTimeDomainData(soundData);let peak=0,energy=0;for(const value of soundData){peak=Math.max(peak,Math.abs(value));energy+=value*value;}const rig=document.querySelector('.new-hero-stage .tb-aaa-motion-rig');
    const timeline=window.gsap?.globalTimeline?.getChildren(true,true,true)?.find(x=>x.data==='tb-attack-receipt');const timelineTime=timeline?.time?.(),contactLabel=timeline?.labels?.contact;
    for(const n of document.querySelectorAll('[data-cine-impact]')){const st=getComputedStyle(n),r=n.getBoundingClientRect(),key=n.dataset.cineImpact+':'+n.dataset.cineImpactKind;if(!q.firstVisible[key]&&Number(st.opacity)>.08&&st.visibility==='visible'&&st.display!=='none'&&r.width>0&&r.height>0)q.firstVisible[key]={t,tagAt:Number(n.dataset.cineImpactAt)-q.start,animation:st.animationName,text:n.textContent,opacity:st.opacity,x:r.x,y:r.y,w:r.width,h:r.height};}
    q.samples.push({t,peak,rms:Math.sqrt(energy/soundData.length),rig:rig?{pose:rig.dataset.rigPose,director:rig.dataset.rigDirector,event:rig.dataset.rigEvent,impact:rig.dataset.rigImpactReceipt,contactMs:Number(rig.dataset.rigContactMs)||null,atlasFrame:Number(rig.dataset.atlasFrame)||null}:null,timelineTime:Number.isFinite(timelineTime)?timelineTime:null,contactLabel:Number.isFinite(contactLabel)?contactLabel:null});requestAnimationFrame(raf);};requestAnimationFrame(raf);
  });
  const session=await page.context().newCDPSession(page);const frames=[];session.on('Page.screencastFrame',async e=>{frames.push({data:e.data,t:e.metadata.timestamp});try{await session.send('Page.screencastFrameAck',{sessionId:e.sessionId});}catch{}});
  await session.send('Page.startScreencast',{format:'jpeg',quality:67,maxWidth:test.w,maxHeight:test.h,everyNthFrame:1});
  await page.waitForTimeout(240);await card.tap();
  await page.waitForFunction(n=>window.__qaAttackState().battle.cardsPlayedThisTurn>n,before.battle.cardsPlayedThisTurn,{timeout:15000});
  await page.waitForTimeout(1850);await session.send('Page.stopScreencast');
  const observed=await page.evaluate(async()=>{const q=window.__qaTrace;q.done=true;const bank=window.__qaAudioBank();await new Promise(r=>{q.recorder.onstop=r;q.recorder.stop()});bank.gain.disconnect(q.analyser);bank.gain.disconnect(q.stream);const blob=new Blob(q.chunks,{type:'audio/webm;codecs=opus'}),bytes=new Uint8Array(await blob.arrayBuffer());let data='';for(let i=0;i<bytes.length;i+=0x8000)data+=String.fromCharCode(...bytes.slice(i,i+0x8000));return {start:q.start,calls:q.calls,sources:q.sources,events:q.events,samples:q.samples,animations:q.animations,firstVisible:q.firstVisible,audio:btoa(data),audioBytes:bytes.length};});
  const after=await page.evaluate(()=>window.__qaAttackState());
  assert.equal(after.battle.cardsPlayedThisTurn,before.battle.cardsPlayedThisTurn+1);
  assert(after.battle.enemies[0].hp<enemy.hp&&after.battle.enemies[0].hp>0,'nonfatal actual damage required '+JSON.stringify({before:enemy.hp,after:after.battle.enemies[0].hp}));
  assert(frames.length>=10&&frames.at(-1).t-frames[0].t>.8,'insufficient actual frame capture');
  const cue=observed.sources.find(x=>x.role==='impact');assert(cue&&cue.state==='running'&&cue.pcmPeak>.02&&cue.firstSignalMs!==null,'real original active impact PCM absent '+JSON.stringify(observed.sources));
  assert(observed.samples.some(f=>f.peak>.003),'real mixed SFX bus signal missing');
  assert(observed.audioBytes>1000,'actual SFX-only recording missing');
  const attack=observed.events.find(e=>e.className==='tb-attack-'+test.classId);
  let impactId=attack?.impactId;if(!impactId){const key=Object.keys(observed.firstVisible).find(x=>x.endsWith(':number'));impactId=Number(key?.split(':')[0]);}
  assert(Number.isSafeInteger(impactId)&&impactId>0,'actual accepted impact ID absent');
  const number=observed.firstVisible[impactId+':number'];assert(number,'actual rendered damage number missing '+JSON.stringify(observed.firstVisible));
  const contact=observed.firstVisible[impactId+':contact']||null;
  const rig=observed.samples.find(f=>f.rig?.event===String(attack?.eventId));
  const gsapContact=observed.samples.find(f=>f.rig?.event===String(attack?.eventId)&&f.timelineTime!==null&&f.contactLabel!==null&&f.timelineTime>=f.contactLabel);
  if(test.motion){assert(attack&&rig,'no actual motion receipt/rig');if(rig.rig.director==='gsap')assert(gsapContact,'native GSAP contact label not reached');}
  else assert(!attack&&!rig,'reduced motion unexpectedly animated');
  assert.deepEqual(errors,[]);assert.deepEqual([...new Set(missing)],[]);
  const dir=path.join(out,test.name);fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'sfx.webm'),Buffer.from(observed.audio,'base64'));
  for(let i=0;i<frames.length;i++)fs.writeFileSync(path.join(dir,'frame-'+String(i).padStart(4,'0')+'.jpg'),Buffer.from(frames[i].data,'base64'));
  const timeline=observed.samples.map(q=>({t:Math.round(q.t),peak:+q.peak.toFixed(5),rms:+q.rms.toFixed(5),rig:q.rig,tl:q.timelineTime===null?null:+q.timelineTime.toFixed(4),contact:q.contactLabel}));
  const metrics={name:test.name,classId:test.classId,card:actualCard.id,cardName:actualCard.name,enemyType:enemy.type,beforeHP:enemy.hp,afterHP:after.battle.enemies[0].hp,energy:[before.character.currentEnergy,after.character.currentEnergy],impactId,attack,rigFirst:rig||null,gsapContact:gsapContact||null,number,contact,cue,numberAnimation:observed.animations.find(x=>x.id===String(impactId)&&x.kind==='number')||null,contactAnimation:observed.animations.find(x=>x.id===String(impactId)&&x.kind==='contact')||null,firstAudioPeak:timeline.find(x=>x.peak>.003)||null,frames:frames.length,duration:frames.at(-1).t-frames[0].t,audioBytes:observed.audioBytes,jsErrors:errors,missingAssets:missing};
  fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify({metrics,timeline,...observed,audio:undefined,before,after},null,2));
  console.log('IMPACT_AUDIT '+JSON.stringify(metrics));
  console.log('IMPACT_TIMELINE '+test.name+' '+JSON.stringify({calls:observed.calls,sources:observed.sources,events:observed.events,animations:observed.animations,firstVisible:observed.firstVisible,samples:timeline}));
  if(process.env.QA_LOG_AUDIO==='1'){const data=observed.audio;for(let i=0;i<data.length;i+=16000)console.log('IMPACT_AUDIO '+test.name+' '+(i/16000)+' '+data.slice(i,i+16000));}
  return metrics;
 }finally{await page.close();}
}
// Actual loopback origin with normal HTTP caching, unlike Playwright routing
// which suppresses browser caching. No external traffic or actual account.
let serverMissing=[];
const server=http.createServer((req,res)=>{
 let f;try{f=decodeURIComponent(new URL(req.url,base).pathname.slice(1))||'index.html'}catch{res.writeHead(400);return res.end();}
 function body(type,value,cache='public, max-age=600'){res.writeHead(200,{'Content-Type':type,'Cache-Control':cache});res.end(value);}
 if(media(f)){res.writeHead(204);return res.end();}
 if(f==='qa-phaser.js')return body('application/javascript',fs.readFileSync(require.resolve('phaser/dist/phaser.min.js')));
 if(f==='towerbound-cloud.js')return body('application/javascript',cloud,'no-store');
 if(f==='progression-24.js')return body('application/javascript',progressionFixture,'no-store');
 if(f==='rpg-rework-ui.js')return body('application/javascript',fixture,'no-store');
 const local=path.resolve(root,f);assert(local.startsWith(root+path.sep));
 if(!fs.existsSync(local)||!fs.statSync(local).isFile()){if(!/favicon\.ico$/.test(f))serverMissing.push(f);res.writeHead(404);return res.end();}
 if(f==='index.html'){let html=fs.readFileSync(local,'utf8').replace('https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js','./qa-phaser.js').replace(/<link\b[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/gi,'');return body(mime['.html'],html,'no-store');}
 body(mime[path.extname(local)]||'application/octet-stream',fs.readFileSync(local));
});
(async()=>{await new Promise((resolve,reject)=>server.listen(8123,'127.0.0.1',resolve).on('error',reject));const browser=await chromium.launch({headless:true,args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});try{const results=[];for(const test of cases)results.push(await record(browser,test));fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(results,null,2));console.log('PASS_IMPACT_AUDIT '+results.length);}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1;});
