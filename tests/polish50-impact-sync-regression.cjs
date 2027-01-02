'use strict';
// Run on isolated QA branch, using only checkout assets and synthetic state.
// npm install --no-save --ignore-scripts playwright@1.54.2 phaser@3.90.0
// npx playwright install --with-deps chromium
// node tests/polish50-perspective-native.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=process.cwd(),out=path.join(root,'artifacts','polish50-impact-sync-regression'),base='http://127.0.0.1:8123/';
const ref=process.env.QA_BASE_REF;assert(ref,'Set exact baseline ref');const runtimeFiles=['rpg-rework-ui.js','pve-cinema.js','aaa-perspective-motion.js'];const baseline=Object.fromEntries(runtimeFiles.map(f=>[f,execFileSync('git',['show',ref+':'+f],{encoding:'utf8',maxBuffer:10*1024*1024})]));
fs.mkdirSync(out,{recursive:true});
const cloud='window.__TB_AUDIT_LOCAL_CLOUD=true;window.TowerboundCloud={signedIn:true,savesReady:true,configured:false,session:{user:{id:"local-visual-audit"}},getSeasonElection:async()=>({data:{source:"closed_season_poll",seasonId:Math.floor(Date.now()/2592000000),serverNow:new Date().toISOString(),selectedChoice:null}}),queueSave:()=>{},flushSave:async()=>true,status:()=>({}),refreshFromServer:async()=>true,client:{auth:{onAuthStateChange:()=>({data:{subscription:{unsubscribe:()=>{}}}})},rpc:async()=>({data:[],error:null}),functions:{invoke:async()=>({data:{status:"none"},error:null})}}};window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);';
const original=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),key='window.TowerboundPlayerInsights?.bind(playerInsightContext);';assert.equal(original.split(key).length,2);
const hook=`if(window.__TB_BALANCE_TEST_MODE){window.__qaAttackState=()=>JSON.parse(JSON.stringify({battle,character:live(),account:engine.state.account}));window.__qaStableState=()=>{save();return window.__qaAttackState();};window.__qaFootScene=(mode,stage,count)=>{const c=live(),q=TowerboundBalanceQA,canonical=mode==='canonical-aoe'||mode==='dense';if(canonical){c.run.offeredModifierIds=['glass_cannon','iron_skin','last_stand'];engine.setRunModifier(c.id,'glass_cannon');}q.startStage(stage);const source=battle.enemies.slice();if(canonical){if(source.length!==count)throw Error('Canonical encounter count '+source.length+' expected '+count);for(const enemy of battle.enemies)enemy.shield=0;window.__qaReset(false);}else battle.enemies=Array.from({length:count||1},(_,i)=>({...JSON.parse(JSON.stringify(source[i%source.length])),index:i}));battle.targetIndex=battle.enemies[0].index;selectBattleTarget(battle.targetIndex,false);planEnemyIntents();const candidates=Object.values(CARD_DATABASE).filter(card=>card&&deckClassScope(c,card)&&(card.classId===c.classId||card.class_id===c.classId)&&Number(card.cost)>=0&&Number(card.cost)<=3&&(['aoe','canonical-aoe','dense'].includes(mode)?Number(cardEffects(card).damageAll)>0:Number(cardEffects(card).damage)>0)&&!card.costX&&!card.isXCost&&cardChoiceOptions(card,c,battle.enemies[0],battle).length===1);candidates.sort((a,b)=>Math.abs(Number(a.cost)-1)-Math.abs(Number(b.cost)-1)||Number(cardEffects(b).damage)-Number(cardEffects(a).damage)||a.id.localeCompare(b.id));const card=candidates[0];if(!card)throw Error('Missing class-specific attack candidate '+c.classId);c.hand=[createCardInstance(card.id),createCardInstance(mode==='rapid'?card.id:'defend'),createCardInstance('dash')];c.currentEnergy=3;if(mode==='fast'){engine.state.account.settings.fast_battle=true;battle.fastBattle=true;}render();};const originalSfx=playSfx;playSfx=function(kind,options){const previous=window.__qaCueContext;window.__qaCueContext={kind,role:options?.role||null};if(window.__qaTrace)window.__qaTrace.calls.push({t:performance.now()-window.__qaTrace.start,kind,role:options?.role||null});try{return originalSfx.apply(this,arguments)}finally{window.__qaCueContext=previous;}};window.__qaAudioCtx=()=>playSfx.bank?.ctx||audioContext;window.__qaAudioBank=()=>playSfx.bank;window.__qaWarmSfx=()=>playSfx('click');window.__qaContactPending=()=>typeof swingContactBatches==='undefined'?0:swingContactBatches.size;window.__qaCanonicalize=()=>{const c=live();c.id='qa-hit-canonical';selectedId=c.id;engine.state.activeCharacterId=c.id;};}`;
const fixtures={before:baseline['rpg-rework-ui.js'].replace(key,key+hook),after:original.replace(key,key+hook)};assert.equal(baseline['rpg-rework-ui.js'].split(key).length,2);
// The progression module increments real elapsed-playtime once per 10 s.
// Freeze ONLY this independently scheduled accounting tick in synthetic
// QA, not engine/battle/animation timers; boot/auth tracking remains live.
const progressionSource=fs.readFileSync(path.join(root,'progression-24.js'),'utf8'),playTick='setInterval(playTick,10000);';
assert.equal(progressionSource.split(playTick).length,2,'expected exact independent playtime accounting interval');
const progressionFixture=progressionSource.replace(playTick,'if(!window.__TB_BALANCE_TEST_MODE)setInterval(playTick,10000);');

const cfg=(name,classId,stage=92,motion=true,mode='normal',count=1)=>({name,w:440,h:956,stage,count,mode,classId,gender:'male',motion});
const cases=[cfg('duelist-physical','duelist'),cfg('destroyer-boss','destroyer',250),cfg('dragonkin-dark','dragonkin'),cfg('bishop-light','bishop'),cfg('assassin-atlas','assassin'),cfg('elemental-reduced','elemental',92,false),{...cfg('aoe-three','elemental',92,true,'canonical-aoe',3),branch:'water'},{...cfg('aoe-dense7','elemental',247,true,'dense',7),branch:'water'},cfg('fast-control','duelist',92,true,'fast'),cfg('fatal-nonfinal','destroyer',2,true,'normal',2),cfg('rapid-two','duelist',92,true,'rapid'),cfg('switch-reduced','dragonkin',92,true,'normal'),cfg('cancel-map','duelist')];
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
 await page.addInitScript(()=>{window.__TB_BALANCE_TEST_MODE=true;let seed=5192;const realDate=Date.now.bind(Date);Date.now=()=>window.__qaFixtureDate??realDate();window.__qaFixtureDate=1798600000000;let forced=0;window.__qaReset=(dense=false)=>{seed=5192;forced=dense?40:0};Math.random=()=>{const r=(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;return forced>0?(forced--,.94+r*.05):r};localStorage.setItem('tb-new-player-guide-v1','1');localStorage.setItem('tb-language-v1','ru');
 const proto=AudioBufferSourceNode.prototype,actual=proto.start;proto.start=function(when,...args){const result=actual.call(this,when,...args);const q=window.__qaTrace,cue=window.__qaCueContext;if(q&&cue&&this.buffer){const ctx=this.context,at=performance.now(),data=this.buffer.getChannelData(0);let peak=0,first=-1;for(let i=0;i<data.length;i++){const amplitude=Math.abs(data[i]);peak=Math.max(peak,amplitude);if(first<0&&amplitude>.002)first=i;}const timestamp=ctx.getOutputTimestamp?.(),scheduled=Number.isFinite(when)?Math.max(when,ctx.currentTime):ctx.currentTime;const onset=timestamp&&timestamp.performanceTime>0?timestamp.performanceTime+(scheduled-timestamp.contextTime)*1000:at+(scheduled-ctx.currentTime)*1000;q.sources.push({kind:cue.kind,role:cue.role,state:ctx.state,t:at-q.start,scheduledMs:onset-q.start,scheduledContextTime:scheduled,firstSignalMs:first<0?null:first/this.buffer.sampleRate*1000,pcmPeak:peak,seconds:this.buffer.duration,sampleRate:this.buffer.sampleRate,outputLatency:ctx.outputLatency||0});}return result;};
 });
 if(test.warm){await page.goto(base+'assets/characters/rear/male-'+test.classId+'.webp',{waitUntil:'load'});await page.locator('img').first().evaluate(img=>img.decode());}
 await page.goto(base+'?localQA=attack-audit',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>window.TowerboundBalanceQA?.engine()&&TowerboundCloud?.signedIn&&window.TowerboundOnline&&window.TBHearthLayouts&&window.TBHearthResidentActivity&&window.TowerboundProgression,{timeout:90000});
 await page.evaluate(test=>{window.dispatchEvent(new Event('towerbound-auth-change'));const q=TowerboundBalanceQA,e=q.engine();e.state.account.settings={...e.state.account.settings,sound_enabled:true,music_enabled:false,volume_master:1,volume_effects:.8,volume_music:0};q.createCharacter('QA анимация',test.classId);if(test.mode==='dense'||test.mode==='canonical-aoe')window.__qaCanonicalize();if(test.branch)q.prepareSpecialization(test.branch,55);const c=e.state.characters[0];c.gender=test.gender;c.progress.highestEver=250;c.progress.currentStage=test.stage;c.level=55;c.cardDecks={active:'qa',equipped:'',list:[{id:'qa',name:'QA',icon:0,cards:[...Array(5).fill('strike'),...Array(5).fill('defend'),...Array(5).fill('dash')]}]};e.selectSavedDeck(c.id,'qa');TowerboundCloud.session={user:{id:'qa-local'}};localStorage.setItem('tb-lira-companion-v2-'+encodeURIComponent('qa-local::'+c.id),JSON.stringify({id:'qa-local::'+c.id,accountId:'qa-local',characterId:c.id,trust:4,seen:['welcome'],relationship:{warmth:0,respect:0,honesty:0,shared:0}}));TowerboundReworkUI.showMap();TowerboundLira?.close(true);TowerboundSpeech?.cancel();TowerboundCloud.client=null;document.querySelector('[data-aaa-intro-skip]')?.click();if(c.run.mapEvents)c.run.mapEvents[test.stage]=null;window.__qaReset(test.mode==='dense');window.__qaFootScene(test.mode,test.stage,test.count)},test);
 return {page,errors,missing,requests};
}
async function record(browser,test,variant){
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
  // Fixture inserts a custom legal hand after actual stage generation. Bring
  // the existing local checkpoint/UI snapshot current in both contexts
  // before the real card gesture; test-mode save has no external writes.
  const before=await page.evaluate(()=>{const snapshot=window.__qaStableState();window.__qaFixtureDate=null;return snapshot;});const actualCard=before.character.hand[0],enemy=before.battle.enemies[0];
  assert(actualCard&&(actualCard.classId===test.classId||actualCard.class_id===test.classId));if(test.mode==='fast')assert.equal(before.battle.fastBattle,true,'real fast setting must operate');
  assert(enemy.hp>0);
  await page.evaluate(async()=>{
   const bank=window.__qaAudioBank(),ctx=bank.ctx,analyser=ctx.createAnalyser();analyser.fftSize=512;bank.gain.connect(analyser);
   const stream=ctx.createMediaStreamDestination();bank.gain.connect(stream);const recorder=new MediaRecorder(stream.stream,{mimeType:'audio/webm;codecs=opus'}),chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   window.__qaTrace={start:performance.now(),epoch:performance.timeOrigin+performance.now(),calls:[],sources:[],events:[],contacts:[],samples:[],animations:[],tagged:[],firstVisible:{},done:false,analyser,stream,recorder,chunks};
   const q=window.__qaTrace;q.mixedBlocks=[];
   // Probe the real effects-only bus continuously on the audio thread, not
   // just instantaneous RAF samples (fast mode can play between visual frames).
   // Output is silent; this monitor never changes the original destination mix.
   const probeCode=`class ImpactBusProbe extends AudioWorkletProcessor {process(inputs){let peak=0;for(const channel of inputs[0]||[])for(const sample of channel)peak=Math.max(peak,Math.abs(sample));if(peak>.003)this.port.postMessage({peak,time:currentTime});return true;}} registerProcessor('impact-bus-probe',ImpactBusProbe);`;
   const probeUrl=URL.createObjectURL(new Blob([probeCode],{type:'application/javascript'}));try{await ctx.audioWorklet.addModule(probeUrl)}finally{URL.revokeObjectURL(probeUrl);}
   const probe=new AudioWorkletNode(ctx,'impact-bus-probe'),silent=ctx.createGain();silent.gain.value=0;probe.connect(silent);silent.connect(ctx.destination);bank.gain.connect(probe);probe.port.onmessage=e=>q.mixedBlocks.push(e.data);q.probe=probe;q.silent=silent;
   recorder.start();
   const seen=new WeakSet(),note=node=>{if(node?.nodeType!==1||seen.has(node)||!node.dataset?.cineImpact)return;seen.add(node);q.tagged.push({t:performance.now()-q.start,id:Number(node.dataset.cineImpact),kind:node.dataset.cineImpactKind,text:node.textContent});};
   q.observer=new MutationObserver(records=>{for(const r of records){if(r.type==='attributes')note(r.target);else for(const n of r.addedNodes){note(n);n.querySelectorAll?.('[data-cine-impact]').forEach(note);}}});
   q.observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-cine-impact','data-cine-impact-kind']});
   document.addEventListener('tb:combat-animation',e=>{const d=e.detail||{};q.events.push({time:performance.now()-q.start,className:d.className,duration:d.duration,eventId:d.eventId,impactId:d.impactId,impactHoldMs:d.impactHoldMs,elapsed:d.elapsed,target:e.target?.className});},true);
   window.addEventListener('tb:combat-contact',e=>{const tl=window.gsap?.globalTimeline?.getChildren(true,true,true)?.find(x=>x.data==='tb-attack-receipt');q.contacts.push({t:Number(e.detail?.at)-q.start,observedAt:performance.now()-q.start,...e.detail,sourceEvent:e.target?.dataset?.rigEvent,callbackTimelineTime:tl?.time?.()??null,callbackLabel:tl?.labels?.contact??null});},true);document.addEventListener('tb:combat-contact',e=>{const rec=q.contacts.at(-1);if(rec?.eventId===e.detail?.eventId)rec.afterDispatchMs=performance.now()-q.start;},true);
   document.addEventListener('animationstart',e=>{if(e.target?.dataset?.cineImpact)q.animations.push({t:performance.now()-q.start,id:e.target.dataset.cineImpact,kind:e.target.dataset.cineImpactKind,animation:e.animationName,pseudo:e.pseudoElement||'',text:e.target.textContent});},true);
   const soundData=new Float32Array(analyser.fftSize);
   const raf=()=>{if(q.done)return;const t=performance.now()-q.start;analyser.getFloatTimeDomainData(soundData);let peak=0,energy=0;for(const value of soundData){peak=Math.max(peak,Math.abs(value));energy+=value*value;}const rig=document.querySelector('.new-hero-stage .tb-aaa-motion-rig');
    const timeline=window.gsap?.globalTimeline?.getChildren(true,true,true)?.find(x=>x.data==='tb-attack-receipt');const timelineTime=timeline?.time?.(),contactLabel=timeline?.labels?.contact;
    for(const n of document.querySelectorAll('[data-cine-impact]')){const st=getComputedStyle(n),r=n.getBoundingClientRect(),key=n.dataset.cineImpact+':'+n.dataset.cineImpactKind;if(!q.firstVisible[key]&&Number(st.opacity)>.08&&st.visibility==='visible'&&st.display!=='none'&&r.width>0&&r.height>0)q.firstVisible[key]={t,tagAt:Number(n.dataset.cineImpactAt)-q.start,animation:st.animationName,text:n.textContent,opacity:st.opacity,x:r.x,y:r.y,w:r.width,h:r.height};}
    q.samples.push({t,peak,rms:Math.sqrt(energy/soundData.length),rig:rig?{pose:rig.dataset.rigPose,director:rig.dataset.rigDirector,event:rig.dataset.rigEvent,impact:rig.dataset.rigImpactReceipt,contactMs:Number(rig.dataset.rigContactMs)||null,atlasFrame:Number(rig.dataset.atlasFrame)||null}:null,timelineTime:Number.isFinite(timelineTime)?timelineTime:null,contactLabel:Number.isFinite(contactLabel)?contactLabel:null});requestAnimationFrame(raf);};requestAnimationFrame(raf);
  });
  const session=await page.context().newCDPSession(page);const frames=[];session.on('Page.screencastFrame',async e=>{frames.push({data:e.data,t:e.metadata.timestamp});try{await session.send('Page.screencastFrameAck',{sessionId:e.sessionId});}catch{}});
  await session.send('Page.startScreencast',{format:'jpeg',quality:67,maxWidth:test.w,maxHeight:test.h,everyNthFrame:1});
  const mapRect=test.name==='cancel-map'?await page.locator('.tb-battle-map-btn').boundingBox():null;
  await page.waitForTimeout(240);
  if(test.mode==='rapid'){const second=page.locator('#cardHand [data-card-play="1"]').first(),rect=await second.boundingBox();assert(rect);await card.tap();await page.waitForTimeout(70);await page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2);}
  else await card.tap();
  await page.waitForFunction(n=>window.__qaAttackState().battle.cardsPlayedThisTurn>n,before.battle.cardsPlayedThisTurn,{timeout:15000});
  if(test.name==='switch-reduced'){await page.emulateMedia({reducedMotion:'reduce'});}
  if(test.name==='cancel-map'){assert(mapRect);await page.touchscreen.tap(mapRect.x+mapRect.width/2,mapRect.y+mapRect.height/2);await page.waitForFunction(()=>document.querySelector('#tbRpg .tb-v2')?.dataset.screen==='map');await page.evaluate(()=>window.__qaTrace.exitAt=performance.now()-window.__qaTrace.start);}

  if(test.mode==='rapid')await page.waitForFunction(n=>window.__qaAttackState().battle.cardsPlayedThisTurn>=n+2,before.battle.cardsPlayedThisTurn,{timeout:15000});
  await page.waitForTimeout(1850);await session.send('Page.stopScreencast');
  const observed=await page.evaluate(async()=>{const q=window.__qaTrace;q.done=true;q.observer.disconnect();const bank=window.__qaAudioBank();await new Promise(r=>{q.recorder.onstop=r;q.recorder.stop()});bank.gain.disconnect(q.analyser);bank.gain.disconnect(q.stream);bank.gain.disconnect(q.probe);q.probe.disconnect();q.silent.disconnect();const blob=new Blob(q.chunks,{type:'audio/webm;codecs=opus'}),bytes=new Uint8Array(await blob.arrayBuffer());let data='';for(let i=0;i<bytes.length;i+=0x8000)data+=String.fromCharCode(...bytes.slice(i,i+0x8000));return {start:q.start,epoch:q.epoch,exitAt:q.exitAt??null,pending:window.__qaContactPending(),calls:q.calls,sources:q.sources,events:q.events,contacts:q.contacts,samples:q.samples,animations:q.animations,tagged:q.tagged,firstVisible:q.firstVisible,mixedBlocks:q.mixedBlocks,audio:btoa(data),audioBytes:bytes.length};});
  const after=await page.evaluate(()=>window.__qaStableState());
  const expectedCards=test.mode==='rapid'?2:1;
  assert.equal(after.battle.cardsPlayedThisTurn,before.battle.cardsPlayedThisTurn+expectedCards);
  const targetAfter=after.battle.enemies.find(x=>x.index===enemy.index);
  assert(targetAfter&&targetAfter.hp<enemy.hp,'real card damage required');
  if(test.name==='fatal-nonfinal'){assert.equal(targetAfter.hp,0);assert(after.battle.enemies.some(e=>e.index!==enemy.index&&e.hp>0),'nonfinal lethal control');}
  else assert(targetAfter.hp>0,'nonfatal baseline required');
  assert(frames.length>=10&&frames.at(-1).t-frames[0].t>.8,'insufficient actual frame capture');
  const canceled=test.name==='cancel-map'&&variant==='after',cancelControl=test.name==='cancel-map';
  assert.equal(observed.pending,0,'stale pending presentation after test');
  const cue=observed.sources.find(x=>x.role==='impact');
  if(canceled){assert.equal(observed.calls.filter(x=>x.role==='impact').length,0,'stale impact cue after cancel before actual contact');assert.equal(observed.contacts.length,0,'cancel-map must occur before authored contact');assert(observed.exitAt!==null&&after.battle.paused,'actual map exit must retain paused accepted battle');}
  else assert(cue&&cue.state==='running'&&cue.pcmPeak>.02&&cue.firstSignalMs!==null,'real original active impact PCM absent '+JSON.stringify(observed.sources));

  assert(observed.mixedBlocks.some(f=>f.peak>.003&&Number.isFinite(f.time)&&(canceled||f.time>=cue.scheduledContextTime-.02&&f.time<cue.scheduledContextTime+cue.seconds+.02)),'continuous actual mixed SFX bus signal missing '+JSON.stringify({name:test.name,variant,cue,sourceCount:observed.sources.length,mixedBlocks:observed.mixedBlocks.length,audioBytes:observed.audioBytes}));assert(observed.audioBytes>1000,'actual SFX-only recording missing');
  const attacks=observed.events.filter(e=>e.className==='tb-attack-'+test.classId),attack=attacks[0];
  const impactIds=Object.keys(observed.firstVisible).filter(x=>x.endsWith(':number')).map(x=>Number(x.split(':')[0]));
  const expectedImpactCount=canceled?0:['aoe','canonical-aoe','dense'].includes(test.mode)?test.count:test.mode==='rapid'?2:1;
  const impactCalls=observed.calls.filter(x=>x.role==='impact'),windupCalls=observed.calls.filter(x=>x.kind==='attack-'+test.classId);assert.equal(impactCalls.length,expectedImpactCount,'accepted role-impact call exactly once per real damage receipt');assert.equal(windupCalls.length,expectedCards,'one existing wind-up cue per accepted attack');
  if(!cancelControl||canceled)assert.equal(new Set(impactIds).size,expectedImpactCount,'all genuine damage labels visible exactly once '+JSON.stringify({name:test.name,variant,observed:observed.firstVisible}));
  const numberTags=observed.tagged.filter(x=>x.kind==='number');assert.equal(numberTags.length,expectedImpactCount,'one actual numeric DOM node per genuine damage receipt');if(!cancelControl||canceled)assert.deepEqual(numberTags.map(x=>x.id).sort((a,b)=>a-b),impactIds.slice().sort((a,b)=>a-b));
  const impactId=attack?.impactId||impactIds[0],number=observed.firstVisible[impactId+':number'],contact=observed.firstVisible[impactId+':contact']||null;
  if(!cancelControl)assert(number,'actual rendered damage number missing');
  const rig=observed.samples.find(f=>f.rig?.event===String(attack?.eventId));
  const gsapContact=observed.samples.find(f=>f.rig?.event===String(attack?.eventId)&&f.timelineTime!==null&&f.contactLabel!==null&&f.timelineTime>=f.contactLabel);
  const contactEvent=observed.contacts.find(e=>e.eventId===attack?.eventId);
  const shouldSync=test.motion&&!['fast-control','fatal-nonfinal','switch-reduced','rapid-two','cancel-map'].includes(test.name);
  if(test.motion&&!['switch-reduced','cancel-map'].includes(test.name)){assert(attack&&rig,'no actual motion receipt/rig');if(rig.rig.director==='gsap'&&test.mode!=='rapid')assert(gsapContact,'native GSAP contact label not reached');}
  else if(!test.motion)assert(!attack&&!rig,'reduced motion unexpectedly animated');
  if(variant==='after'&&shouldSync){
   assert(contactEvent&&contactEvent.sourceEvent===String(attack.eventId),'actual authored contact event missing');assert.equal(observed.contacts.filter(e=>e.eventId===attack.eventId).length,1,'contact receipt emitted twice');
   if(rig.rig.director==='gsap'){console.log('CONTACT_CALLBACK_DIAGNOSTIC '+JSON.stringify({name:test.name,variant,contactEvent,gsapContact,firstVisible:observed.firstVisible,calls:observed.calls,sources:observed.sources.filter(x=>x.role==='impact')}));assert(Math.abs(gsapContact.t-contactEvent.t)<120,'contact event not actual authored GSAP label');}
   else assert(contactEvent.atlasFrame>=34&&contactEvent.atlasFrame<=40,'actual atlas contact frame outside verified first forward dagger strike');
   let contactCount=0;for(const id of impactIds){const n=observed.firstVisible[id+':number'],c=observed.firstVisible[id+':contact'];assert(n&&n.t>=contactEvent.t-35&&n.t-contactEvent.t<120,'damage number not aligned '+JSON.stringify({name:test.name,id,n,contactEvent}));if(test.count<=5)assert(c,'genuine visible contact burst missing');if(c){contactCount++;assert(c.t>=contactEvent.t-35&&c.t-contactEvent.t<120,'contact burst not aligned');}}
   if(test.count>5)assert.equal(contactCount,5,'dense canonical AoE must retain all seven numbers and exactly existing five expensive contact bursts');
   assert(windupCalls.every(call=>call.t<contactEvent.t),'anticipatory wind-up cue no longer precedes contact');
   for(const call of impactCalls)assert(call.t>=contactEvent.t-35&&call.t-contactEvent.t<120,'impact SFX call not aligned');
   const onset=cue.scheduledMs+(cue.firstSignalMs||0);assert(onset>=contactEvent.t-35&&onset-contactEvent.t<150,'actual PCM onset not aligned '+JSON.stringify({onset,contactEvent,cue}));
   assert(observed.samples.some(f=>f.t>=contactEvent.t-35&&f.t<contactEvent.t+180&&f.peak>.003),'actual mixed audible signal absent near visual contact');
  }
  if(variant==='after'&&!test.motion){assert.equal(observed.contacts.length,0);assert(number.t-cue.t<350,'reduced motion static impact delayed');}
  if(variant==='after'&&['fast-control','fatal-nonfinal'].includes(test.name)){assert(number.t-cue.t<350,'legacy immediate fallback delayed');if(contactEvent)assert(cue.t<contactEvent.t,'legacy impact unexpectedly waits for authored contact');}
  assert.deepEqual(errors,[]);assert.deepEqual([...new Set(missing)],[]);
  const label=test.name+'-'+variant,dir=path.join(out,label);fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'sfx.webm'),Buffer.from(observed.audio,'base64'));
  for(let i=0;i<frames.length;i++)fs.writeFileSync(path.join(dir,'frame-'+String(i).padStart(4,'0')+'.jpg'),Buffer.from(frames[i].data,'base64'));
  const timeline=observed.samples.map(q=>({t:Math.round(q.t),peak:+q.peak.toFixed(5),rms:+q.rms.toFixed(5),rig:q.rig,tl:q.timelineTime===null?null:+q.timelineTime.toFixed(4),contact:q.contactLabel}));
  const metrics={name:test.name,variant,classId:test.classId,card:actualCard.id,cardName:actualCard.name,enemyType:enemy.type,beforeHP:enemy.hp,afterHP:after.battle.enemies[0].hp,energy:[before.character.currentEnergy,after.character.currentEnergy],impactId,impactIds,attack,contactEvent,allContactEvents:observed.contacts,numberTags,rigFirst:rig||null,gsapContact:gsapContact||null,number:number||null,contact,cue:cue||null,exitAt:observed.exitAt,pending:observed.pending,windupCalls,impactCalls,numberAnimation:observed.animations.find(x=>x.id===String(impactId)&&x.kind==='number')||null,contactAnimation:observed.animations.find(x=>x.id===String(impactId)&&x.kind==='contact')||null,firstAudioPeak:timeline.find(x=>x.peak>.003)||null,frames:frames.length,duration:frames.at(-1).t-frames[0].t,audioBytes:observed.audioBytes,mixedBlocks:observed.mixedBlocks.length,mixedPeak:Math.max(...observed.mixedBlocks.map(f=>f.peak)),jsErrors:errors,missingAssets:missing};
  fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify({metrics,timeline,...observed,audio:undefined,before,after},null,2));
  console.log('IMPACT_AUDIT '+JSON.stringify(metrics));
  console.log('IMPACT_TIMELINE '+label+' '+JSON.stringify({calls:observed.calls,sources:observed.sources,events:observed.events,contacts:observed.contacts,animations:observed.animations,firstVisible:observed.firstVisible,samples:timeline}));
  if(process.env.QA_LOG_AUDIO==='1'&&test.name==='duelist-physical'){const data=observed.audio;for(let i=0;i<data.length;i+=16000)console.log('IMPACT_AUDIO '+label+' '+(i/16000)+' '+data.slice(i,i+16000));}
  if(process.env.QA_LOG_EVIDENCE==='1'&&test.name==='duelist-physical'){
   // Two exact native screen frames per variant, at the real visible number
   // and the actual authored contact. No reconstructed/mocked animation.
   const picks=[['number',number.t],['contact',gsapContact?.t??contactEvent?.t??number.t]];
   for(const [purpose,t] of picks){const f=frames.reduce((best,row)=>Math.abs(row.t*1000-observed.epoch-(t+20))<Math.abs(best.t*1000-observed.epoch-(t+20))?row:best,frames[0]);const offset=f.t*1000-observed.epoch;assert(Math.abs(offset-t)<130,'native evidence timestamp not near target');console.log('IMPACT_FRAME_TIME '+label+' '+purpose+' '+offset.toFixed(3));for(let i=0;i<f.data.length;i+=16000)console.log('IMPACT_FRAME '+label+' '+purpose+' '+(i/16000)+' '+f.data.slice(i,i+16000));}}

  const log=(entries,key)=>{if(entries===undefined)return entries;let last=-Infinity;assert(Array.isArray(entries));return entries.map(entry=>{assert(Number.isFinite(entry[key])&&entry[key]>=last);last=entry[key];const {[key]:timestamp,...rest}=entry;return rest;});};
  const state=s=>{const copy=JSON.parse(JSON.stringify(s));copy.battle.combatLog=log(copy.battle.combatLog,'time');copy.character.combatLog=log(copy.character.combatLog,'at');copy.character.run.expeditionLog=log(copy.character.run.expeditionLog,'time');return copy;};
  return {metrics,before:state(before),after:state(after)};
 }finally{await page.close();}
}
// Actual loopback origin with normal HTTP caching, unlike Playwright routing
// which suppresses browser caching. No external traffic or actual account.
let serverMissing=[],serverVariant='before';
const server=http.createServer((req,res)=>{
 let f;try{f=decodeURIComponent(new URL(req.url,base).pathname.slice(1))||'index.html'}catch{res.writeHead(400);return res.end();}
 function body(type,value,cache='public, max-age=600'){res.writeHead(200,{'Content-Type':type,'Cache-Control':cache});res.end(value);}
 if(media(f)){res.writeHead(204);return res.end();}
 if(f==='qa-phaser.js')return body('application/javascript',fs.readFileSync(require.resolve('phaser/dist/phaser.min.js')));
 if(f==='towerbound-cloud.js')return body('application/javascript',cloud,'no-store');
 if(f==='progression-24.js')return body('application/javascript',progressionFixture,'no-store');
 if(f==='rpg-rework-ui.js')return body('application/javascript',fixtures[serverVariant],'no-store');
 if(runtimeFiles.includes(f)&&serverVariant==='before')return body('application/javascript',baseline[f],'no-store');
 const local=path.resolve(root,f);assert(local.startsWith(root+path.sep));
 if(!fs.existsSync(local)||!fs.statSync(local).isFile()){if(!/favicon\.ico$/.test(f))serverMissing.push(f);res.writeHead(404);return res.end();}
 if(f==='index.html'){let html=fs.readFileSync(local,'utf8').replace('https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js','./qa-phaser.js').replace(/<link\b[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>/gi,'');return body(mime['.html'],html,'no-store');}
 body(mime[path.extname(local)]||'application/octet-stream',fs.readFileSync(local));
});
(async()=>{await new Promise((resolve,reject)=>server.listen(8123,'127.0.0.1',resolve).on('error',reject));const browser=await chromium.launch({headless:true,args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});try{const results=[];for(const test of cases.filter(x=>['fast-control','fatal-nonfinal','rapid-two','switch-reduced','cancel-map'].includes(x.name))){serverVariant='before';const before=await record(browser,test,'before');serverVariant='after';const after=await record(browser,test,'after');assert.deepEqual(after.before,before.before,'exact engine input differs '+test.name);assert.deepEqual(after.after,before.after,'exact engine output differs '+test.name);results.push({name:test.name,before:before.metrics,after:after.metrics});console.log('EXACT_IMPACT_STATE_PASS '+test.name);}fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(results,null,2));console.log('PASS_IMPACT_AUDIT '+results.length);}finally{await browser.close();await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1;});
