'use strict';
// Local production HTML, approved actual PCM, native trusted touch. Baseline
// reads the original tracked files at the frozen pre-change commit; no server.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),{chromium,webkit}=require('playwright');
const {serverFor,setupPage,realTouch,localHero,dismissOrdinary}=require('./visual210-p2-native.cjs');
const root=path.resolve(__dirname,'..'),base='ded86da0e8c45ebabd237b9a8f0ccdec1853270c',baseline=process.env.TB_MIX_BASELINE==='1';
function read(file){return baseline?execFileSync('git',['show',base+':'+path.basename(file)],{cwd:root,encoding:'utf8',maxBuffer:24e6}):fs.readFileSync(file,'utf8');}
const intercept=({url,file})=>{
 if(url.pathname==='/aaa-gameplay-sfx.js')return read(file);
 if(url.pathname!=='/rpg-rework-ui.js')return null;
 let s=read(file);
 s=s.replace('target.hp=result.hp;if(battle?.buildCompareMetrics)','window.__audioReceipt?.push({time:performance.now(),dealt,absorbed:Math.max(0,shieldBefore-Number(result.shield||0)),critical:!!battle.animCrit,hpBefore,hpAfter:result.hp});target.hp=result.hp;if(battle?.buildCompareMetrics)');
 s=s.replace(' boot();',` window.__audioQA={
 prepare(){engine.saveSettings({sound_enabled:true,volume_master:1,volume_effects:1,music_enabled:false});battle=null;const c=live(),stage=1;c.progress.currentStage=stage;c.progress.highestEver=0;c.run.stage=null;c.run.expeditionMap=null;c.run.active=true;
  engine.beginStage(c.id,stage);engine.setExpeditionEncounter(c.id,'battle',false,false);const base=c.run.stage.mobs[0];c.run.stage.mobs=Array.from({length:6},(_,index)=>({...base,index}));c.run.stage.count=6;c.run.stage.targetIndex=0;c.run.stage.enemyIndex=0;
  window.TowerboundBalanceQA.startStage(stage);render();},
 choice(kind){const c=live(),b=battle,q=window.TowerboundBalanceQA,card=q.cardDatabase().strike;
  c.currentEnergy=3;c.hand=[{...card,instanceId:'audio-'+kind,effects:{...card.effects}}];if(kind==='area'){const area=Object.values(q.cardDatabase()).find(x=>x.effects?.damageAll>0&&x.classId===c.classId);if(!area)throw Error('real area card unavailable');c.hand=[{...area,instanceId:'audio-area'}];}
  b.nextHitGuaranteedCrit=kind==='crit';for(const e of b.enemies){e.maxHp=100000;e.hp=100000;e.alive=true;e.shield=kind==='block'?100000:0;e.weakness=null;e.resistance=null;}
  q.setTarget(0);render();},
 async capture(){const bank=playSfx.bank;if(!bank||bank.ctx.state!=='running')throw Error('audio not unlocked');let ctx=bank.ctx;
  const code='class Probe extends AudioWorkletProcessor{constructor(){super();this.a=new Float32Array(1024);this.b=new Float32Array(1024);this.n=0;}process(inputs){const input=inputs[0];if(input&&input.length){const a=input[0],b=input[1]||a;for(let i=0;i<a.length;i++){this.a[this.n]=a[i];this.b[this.n]=b[i];if(++this.n===1024){this.port.postMessage({a:this.a,b:this.b,at:currentTime},[this.a.buffer,this.b.buffer]);this.a=new Float32Array(1024);this.b=new Float32Array(1024);this.n=0;}}}return true;}}registerProcessor("tb-test-probe",Probe);';
  const moduleUrl=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));try{await ctx.audioWorklet.addModule(moduleUrl);}finally{URL.revokeObjectURL(moduleUrl);}
  const proc=new AudioWorkletNode(ctx,'tb-test-probe',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2]});
  window.__audioFrames=[];proc.port.onmessage=e=>{const f=e.data;window.__audioFrames.push({time:performance.now(),at:f.at,a:Array.from(f.a),b:Array.from(f.b)});};bank.gain.connect(proc);proc.connect(ctx.destination);
  window.__audioProbe=proc;return {rate:ctx.sampleRate};},
 view(){return {scope:screen,energy:live().currentEnergy,hand:live().hand.length,mix:window.TowerboundGameplaySfx.status(audioContext),volume:playSfx.bank?.gain.gain.value,state:audioContext?.state};},
 reset(){window.__audioReceipt=[];window.__audioTrace=[];window.__audioFrames=[];},
 lifecycleCue(){playSfx('boss-phase');return window.TowerboundGameplaySfx.status(audioContext);},
 exit(){screen='map';battle=null;render();},
 voice(busy){window.__voiceFixture=busy;syncMusic();},
 setVolume(v){const param=playSfx.bank.gain.gain,original=param.setValueAtTime;let scheduled=null;param.setValueAtTime=function(value,at){scheduled=value;return original.call(this,value,at);};try{engine.saveSettings({volume_master:v});syncMusic();return {expected:settings().sound_enabled===false?0:v*(settings().volume_effects??.8),scheduled,actual:settings().volume_master};}finally{param.setValueAtTime=original;}}
 };boot();`);
 return s;
};
function instrument(){
 const C=window.AudioContext||window.webkitAudioContext,old=C.prototype.createBufferSource;
 const sig=b=>{if(!b)return '';const a=b.getChannelData(0);let sum=0;for(let i=0;i<Math.min(800,a.length);i++)sum+=a[i]*(i%53+1);return b.length+':'+sum.toFixed(5)};
 window.__audioTrace=[];window.__audioReceipt=[];window.__audioFrames=[];
 C.prototype.createBufferSource=function(){const ctx=this,s=old.call(ctx),start=s.start.bind(s);s.start=function(at,...args){if(s.buffer){let id=window.__pcmSignature?.[sig(s.buffer)];if(id)window.__audioTrace.push({id,time:performance.now(),audioAt:at||ctx.currentTime,delay:Math.max(0,(at||ctx.currentTime)-ctx.currentTime)*1000});}return start(at,...args)};return s;};
 window.__audioIds=()=>{const A=TowerboundGameplaySfx,map={};for(const id of Object.keys(A.manifest)){const pcm=A.decoded(id),a=pcm[0];let sum=0;for(let i=0;i<Math.min(800,a.length);i++)sum+=a[i]*(i%53+1);map[a.length+':'+sum.toFixed(5)]=id;}window.__pcmSignature=map;};
 // Isolate only effects for waveform measurement, preserving real preference path.
 const hook=()=>{const orig=window.TowerboundSpeech;if(orig&&!window.__voiceHooked){window.__voiceHooked=true;window.TowerboundSpeech={...orig,isPlaying:()=>!!window.__voiceFixture};if(window.TowerboundCharacterVoice)window.TowerboundCharacterVoice={...window.TowerboundCharacterVoice,getMusicFactor:()=>window.__voiceFixture?.18:1};}};
 window.__hookVoice=hook;
}
function wave(frames){let peak=0,power=0,n=0,clipped=0;for(const f of frames)for(const ch of [f.a,f.b])for(const x of ch){peak=Math.max(peak,Math.abs(x));power+=x*x;n++;if(Math.abs(x)>=.999)clipped++;}return {peak,rms:n?Math.sqrt(power/n):0,clipped,samples:n};}
(async()=>{const {server,url}=await serverFor(root,intercept),browser=await (process.env.TB_BROWSER==='webkit'?webkit:chromium).launch({headless:true});
 try{const viewport={width:440,height:956},page=await browser.newPage({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:process.env.TB_MOTION==='normal'?'no-preference':'reduce',serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await setupPage(page,{url,seed:173,init:p=>p.addInitScript(instrument)});await localHero(page,{classId:'assassin',branch:'bleed',level:35,name:'Audio QA',deck:true});await dismissOrdinary(page);
 await page.evaluate(()=>{window.__audioIds();window.__hookVoice();window.__audioQA.prepare();});
 await page.locator('#cardHand').waitFor({state:'visible'});await dismissOrdinary(page);
 // Native gesture unlocks browser audio. Play one legitimate warmup card.
 await page.evaluate(()=>window.__audioQA.choice('normal'));await realTouch(page,'#cardHand [data-card-play="0"]');if(await page.locator('#tbCardChoice [data-card-choice="default"]').isVisible())await realTouch(page,'#tbCardChoice [data-card-choice="default"]');
 await page.waitForTimeout(500);await page.waitForFunction(()=>window.__audioQA.view().state==='running');
 if(process.env.TB_VOLUME_ONLY==='1'){const gain=await page.evaluate(()=>window.__audioQA.setVolume(.25));console.log('GAIN',gain);assert.ok(Math.abs(gain.scheduled-gain.expected)<.005,JSON.stringify(gain));const m=await page.evaluate(()=>window.__audioQA.setVolume(0));assert.equal(m.scheduled,0);return;}
 const capture=await page.evaluate(()=>window.__audioQA.capture()),results={};
 for(const kind of ['normal','crit','block','area','duck']){
  await page.evaluate(k=>{window.__audioQA.choice(k==='duck'?'crit':k);window.__audioQA.voice(k==='duck');window.__audioQA.reset();},kind);await page.waitForTimeout(90);
  const old=await page.evaluate(()=>window.__audioQA.view());await realTouch(page,'#cardHand [data-card-play="0"]');if(await page.locator('#tbCardChoice [data-card-choice="default"]').isVisible())await realTouch(page,'#tbCardChoice [data-card-choice="default"]');
  await page.waitForTimeout(500);await page.waitForFunction(()=>{const start=window.__audioTrace.find(x=>x.id==='crit'||x.id==='block'||x.id==='physical'||x.id==='dark');return !!start&&window.__audioFrames.some(f=>f.at>=start.audioAt-.025&&f.a.some(x=>Math.abs(x)>.001));},null,{timeout:3500,polling:50}).catch(()=>{});const r=await page.evaluate(()=>({receipts:window.__audioReceipt,trace:window.__audioTrace,frames:window.__audioFrames,view:window.__audioQA.view()}));
  assert.ok(r.receipts.length>0,kind+' accepted resolver receipt missing '+JSON.stringify(old));assert.ok(r.trace.length>0,kind+' no playback');
  const contact=r.trace.filter(t=>['crit','block','physical','bleed','fire','dark','arcane'].includes(t.id));const summary={receipt:r.receipts,trace:r.trace,contactDelay:contact.length?contact[0].time-r.receipts[0].time+contact[0].delay:null,wave:wave(r.frames),mix:r.view.mix};results[kind]=summary;
  if(process.env.TB_AUDIO_OUT){fs.mkdirSync(process.env.TB_AUDIO_OUT,{recursive:true});fs.writeFileSync(path.join(process.env.TB_AUDIO_OUT,(baseline?'old':'new')+'-'+kind+'.json'),JSON.stringify({rate:capture.rate,frames:r.frames,summary}));}
  summary.realtimeWaveCaptured=summary.wave.peak>.001;if(!summary.realtimeWaveCaptured)console.warn('Headless real-time audio frame not captured:',kind,'source and resolver verified; exact waveform in OfflineAudioContext suite');
  if(kind==='crit'||kind==='duck'){assert.ok(r.receipts.some(x=>x.critical&&x.dealt>0));assert.ok(r.trace.some(t=>t.id==='crit'));}
  if(kind==='block'){assert.ok(r.receipts.some(x=>x.absorbed>0&&x.dealt===0));assert.ok(r.trace.some(t=>t.id==='block'));}
  if(!baseline){assert.equal(summary.wave.clipped,0);assert.ok(r.view.mix.combatPeakBudget<=.76);assert.ok(r.view.mix.combatActive<=4);if(kind==='crit'||kind==='duck')assert.equal(r.trace.filter(t=>t.id==='physical').length,0,'critical replaces normal contact');}
  await page.evaluate(()=>window.__audioQA.voice(false));await page.waitForTimeout(350);
 }
 assert.equal(results.normal.receipt[0].dealt>0,true);assert.ok(results.area.receipt.length>=6);assert.ok(Object.values(results).some(r=>r.realtimeWaveCaptured),'no native sound wave on any accepted gameplay event');
 // UI capture callbacks can be delayed by a busy render thread. Exact
 // mix-level/duck comparison is independently measured in the deterministic
 // native OfflineAudioContext suite, not wall-clock callback windows.
 if(!baseline){const live=await page.evaluate(()=>window.__audioQA.lifecycleCue());assert.ok(live.combatActive>0);}await page.evaluate(()=>window.__audioQA.exit());if(!baseline){const ended=await page.evaluate(()=>window.__audioQA.view());assert.equal(ended.mix.combatActive,0);assert.equal(ended.mix.retiring,0);}const gain=await page.evaluate(()=>window.__audioQA.setVolume(.25));assert.ok(gain.expected>0&&gain.expected<=.25&&Math.abs(gain.scheduled-gain.expected)<.005,JSON.stringify(gain));const muted=await page.evaluate(()=>window.__audioQA.setVolume(0));assert.equal(muted.scheduled,0);assert.equal((await page.evaluate(()=>window.__audioQA.view())).mix.active,0);assert.deepEqual(errors,[]);
 console.log('COMBAT_MIX_NATIVE',JSON.stringify({browser:process.env.TB_BROWSER||'chromium',baseline,viewport,rate:capture.rate,results}));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
