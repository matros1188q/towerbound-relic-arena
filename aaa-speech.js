/* Explicit local-device speech or verified original AI voice recordings.
   Lira: exact recorded lines, auto playback by default, persistent device-local mute. No synthetic device fallback for Lira. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.TowerboundSpeech=api;})(typeof window!=='undefined'?window:globalThis,function(w){
'use strict';
function clean(text){return String(text??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,1200);}
function speechLabels(language){return language==='en'?{play:'LISTEN',stop:'STOP',aria:'Listen using an offline device voice',idle:'Device voice · tap to listen',missing:'No suitable offline device voice',playing:'Playing locally'}:{play:'ПРОСЛУШАТЬ',stop:'ОСТАНОВИТЬ',aria:'Прослушать реплику голосом устройства',idle:'Голос устройства · по нажатию',missing:'На устройстве нет доступного русского офлайн-голоса',playing:'Воспроизводится локально'};}
function selectVoice(voices,language='ru'){const pattern=language==='en'?/^en(?:-|$)/i:/^ru(?:-|$)/i;return (Array.isArray(voices)?voices:[]).filter(v=>v?.localService===true&&pattern.test(String(v.lang))).sort((a,b)=>Number(!!b.default)-Number(!!a.default))[0]||null;}
function bossLine(name,phase){return clean(name)+'. Фаза '+Math.max(1,Math.min(4,Math.trunc(Number(phase)||1)))+'. Смотри на мои намерения, смертный.';}
function recordedEntry(id,text,language,manifest=w.TowerboundVoiceManifest){
 if(language!=='ru'||typeof id!=='string'||!/^[a-z0-9_-]+$/i.test(id)||!manifest?.lines||!Object.hasOwn(manifest.lines,id)||typeof manifest.version!=='string'||!/^[a-z0-9_-]+$/i.test(manifest.version))return null;
 const entry=manifest.lines[id];if(!entry||typeof entry.text!=='string'||typeof text!=='string'||entry.text.trim()!==text.trim()||!clean(text)||entry.file!==id+'.mp3')return null;
 const tag=/^[a-f0-9]{64}$/.test(String(entry.sha256||''))?manifest.version+'-'+entry.sha256.slice(0,12):manifest.version;
 return './assets/voice/lira/'+entry.file+'?v='+encodeURIComponent(tag);
}
// Ordinary authored conversations reuse immutable lines with generated IDs.
 // Resolve only exact text; never guess a recording for a personalized sentence.
function recordedPlan(id,text,language,canon=w.TowerboundVoiceManifest,chat=w.TowerboundLiraChatVoiceManifest){
 const original=recordedEntry(id,text,language,canon);if(original)return [original];
 if(language!=='ru'||typeof text!=='string')return [];
 if(typeof id==='string'&&canon?.lines&&Object.hasOwn(canon.lines,id))return [];
 const sentence=text.trim();if(!sentence||sentence.length>1200)return [];
 // Some older branch IDs differ even though the entire authored text is identical.
 for(const [key,e] of Object.entries(canon?.lines||{})){if(typeof e?.text==='string'&&e.text.trim()===sentence){const exact=recordedEntry(key,text,language,canon);if(exact)return [exact];}}
 if(!chat?.lines||typeof chat.version!=='string'||!/^[a-z0-9_-]+$/i.test(chat.version))return [];
 const items=[];
 for(const [key,e] of Object.entries(chat.lines)){
  if(!/^[a-z0-9_-]+$/i.test(key)||e?.file!==key+'.mp3'||typeof e.text!=='string'||!e.text.trim())continue;
  const tag=/^[a-f0-9]{64}$/.test(String(e.sha256||''))?chat.version+'-'+e.sha256.slice(0,12):chat.version;
  items.push({text:e.text.trim(),path:'./assets/voice/lira/'+e.file+'?v='+encodeURIComponent(tag)});
 }
 const whole=items.find(e=>e.text===sentence);if(whole)return [whole.path];
 // Only allow a complete exact concatenation (including the original punctuation).
 // Choose the fewest pieces, not fuzzy matches or an incomplete prefix.
 const memo=new Map();function resolve(offset){
  if(offset===sentence.length)return [];if(memo.has(offset))return memo.get(offset);
  let best=null;for(const e of items){if(!sentence.startsWith(e.text,offset))continue;const end=offset+e.text.length;if(end!==sentence.length&&sentence[end]!==' ')continue;
   const tail=resolve(end===sentence.length?end:end+1);if(tail&&tail.length<10&&(!best||tail.length+1<best.length))best=[e.path,...tail];}
  memo.set(offset,best);return best;
 }
 return resolve(0)||[];
}
let active=null,observer=null,liraSession=null,liraEnabled=true,liraPreferenceVolatile=false,preferences=()=>({}),audioContext=()=>null;
// Pure, bounded lip-pose sampling. Use the exact buffers already decoded for
// playback; there is no new voice synthesis, download or audio connection.
const SILENT_POSE=Object.freeze({speaking:false,level:0,spread:0,kind:'silent'});
function poseFromBuffer(buffer,seconds){
 if(!buffer||!Number.isFinite(seconds)||seconds<0||seconds>=buffer.duration)return SILENT_POSE;
 try{
  const data=buffer.getChannelData(0),rate=buffer.sampleRate;
  if(!data?.length||!Number.isFinite(rate)||rate<=0)return SILENT_POSE;
  const start=Math.max(0,Math.floor((seconds-.012)*rate)),end=Math.min(data.length,Math.ceil((seconds+.023)*rate)),step=Math.max(1,Math.floor(rate/3200));
  let energy=0,n=0,changes=0,last=0;
  for(let i=start;i<end;i+=step){
   const a=data[i];energy+=a*a;
   if(n&&Math.abs(a)>.009&&Math.abs(last)>.009&&(a>0)!==(last>0))changes++;
   last=a;n++;
  }
  const rms=n?Math.sqrt(energy/n):0,level=Math.min(1,Math.max(0,(rms-.011)/(rms+.065)*1.24));
  return {speaking:true,level,spread:level?Math.max(-1,Math.min(1,changes/(n||1)*12-.35)):0,kind:'pcm'};
 }catch(_){return SILENT_POSE;}
}
function poseFromMedia(audio){
 // Some devices have no available WebAudio decoder and the existing
 // HTMLAudio fallback remains authoritative. Never interfere with its sound.
 // Approximate articulation only while media is actually advancing.
 if(!audio||audio.paused||audio.ended||audio.seeking||audio.readyState<3||!Number.isFinite(audio.currentTime)||audio.currentTime<=0||(Number.isFinite(audio.duration)&&audio.currentTime>=audio.duration))return SILENT_POSE;
 return {speaking:true,level:0,spread:0,kind:'media-clock'};
}
// Original recording hash + media clock choose offline phonetic cues.
const VISEMES=Object.freeze({X:[0,0],A:[0,0],B:[.20,.36],C:[.52,.35],D:[1,.10],E:[.61,-.47],F:[.32,-.90],G:[.14,.35],H:[.43,.25],I:[.27,.78]});
const VISEME_FILE=/assets\/voice\/lira\/([a-z0-9_-]+)\.mp3\?v=[a-z0-9_-]+-([a-f0-9]{12})$/i;
const cueBuckets=new Map(),cuePending=new Map(),cueRetry=new Map();
// Only fetch the small hash bucket(s) for the active original recording(s).
// They load in parallel with speech, never during app startup or while muted.
function warmVisemes(paths){
 if(typeof w.fetch!=='function')return Promise.resolve();
 const jobs=[];for(const path of paths||[]){
  const m=String(path).match(VISEME_FILE);if(!m)continue;
  const key=m[2][0].toLowerCase();if(cueBuckets.has(key)||(cueRetry.get(key)||0)>Date.now())continue;if(cuePending.has(key)){jobs.push(cuePending.get(key));continue;}
  const load=w.fetch('./assets/voice/lira/visemes-'+key+'.json?v=2',{credentials:'same-origin'})
   .then(r=>{if(!r.ok)throw new Error('Viseme HTTP');return r.json();})
   .then(data=>{if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('Invalid visemes');cueBuckets.set(key,data);cueRetry.delete(key);})
   .catch(()=>cueRetry.set(key,Date.now()+10000))
   .finally(()=>cuePending.delete(key));
  cuePending.set(key,load);jobs.push(load);
 }
 return Promise.all(jobs);
}
function poseFromViseme(path,seconds,fallback){
 const m=String(path||'').match(VISEME_FILE);
 if(!m||!Number.isFinite(seconds)||seconds<0)return fallback;
 const entry=cueBuckets.get(m[2][0].toLowerCase())?.[m[1]]||w.TowerboundLiraVisemes?.[m[1]];
 if(!Array.isArray(entry)||entry[0]!==m[2]||entry[3]!=='mfa-ru-v2'||!Array.isArray(entry[1])||!entry[1].length||!Number.isFinite(entry[2])||seconds*100>=entry[2])return fallback;
 const cues=entry[1],t=seconds*100;
 let lo=0,hi=cues.length-1;while(lo<hi){const mid=(lo+hi+1)>>1;if(cues[mid][0]<=t)lo=mid;else hi=mid-1;}
 const current=cues[lo],next=cues[lo+1],shape=VISEMES[current?.[1]];
 if(!shape)return fallback;
 // Do not blend through a required bilabial closure: it must be visible
 // at its true audio time. Atlas shapes are pre-calibrated and compact.
 return {speaking:!!fallback.speaking,level:shape[0],spread:shape[1],kind:'phonetic',viseme:current[1],source:entry[3]||'legacy',seconds,previousViseme:lo?cues[lo-1][1]:null,visemeAgeMs:(t-current[0])*10,visemeDurationMs:((next?.[0]??entry[2])-current[0])*10,intensity:fallback.kind==='pcm'?fallback.level:null};
}
// Local approximate acoustic fallback trained only on original Russian Lira
// recordings; the exact MFA cue always wins. No guessed bilabial closure.
const LIRA_ACOUSTIC={"freq":[250,500,750,1000,1250,1500,1750,2000,2500,3000,3500],"labels":["A","B","C","D","E","F","G","H","I","X"],"weights":[[-2.51291,-5.90998,0.24408,0.00114,-0.1759,0.08546,-0.11802,0.25259,-0.02735,-0.03345,-0.00894,-0.01709,-0.09964],[-1.42914,2.71806,-0.01768,-0.0717,-0.24307,-0.10873,0.03233,0.06539,0.03948,0.05108,0.10402,-0.15739,0.2302],[0.87061,2.16257,-0.06707,-0.00033,0.10323,0.03474,-0.11809,-0.14307,0.05121,-0.00381,-0.01816,-0.04237,0.11795],[4.31963,2.95367,-0.36686,-0.18736,0.16264,0.14865,-0.10799,0.00641,0.12626,0.20162,0.05898,0.08993,-0.17192],[2.71091,-0.04482,-0.25783,0.04286,0.27281,0.00258,0.20333,-0.02588,0.12012,-0.44133,-0.35436,-0.0824,-0.11686],[2.15488,-4.87753,-0.0075,0.00201,0.19946,-0.07847,0.11943,-0.07159,0.15365,-0.21274,-0.22246,-0.0691,-0.06374],[-0.81,-1.14447,-0.03018,-0.15005,-0.12575,0.0367,0.18942,-0.23867,0.10797,0.15155,0.23055,0.05495,-0.19468],[-0.74033,0.96168,0.37879,0.13139,-0.18075,0.02712,-0.0473,0.0751,-0.4692,0.22821,-0.12019,0.02037,0.23128],[0.95709,0.56757,0.0483,0.03639,0.02246,-0.1009,-0.16879,-0.13092,-0.17948,-0.09425,0.10996,0.28719,0.00216],[-5.52073,2.61326,0.07595,0.19566,-0.03514,-0.04716,0.01567,0.21064,0.07734,0.15311,0.22059,-0.0841,0.06525]],"bias":[2.63422,2.04617,-0.08074,-1.54946,-7.49495,-3.29157,2.4848,1.17514,-1.50054,5.57694]};
let liraSpectrum=null;
function poseFromBufferFallback(buffer,seconds,base=poseFromBuffer(buffer,seconds)){
 if(base.kind!=='pcm'||!base.speaking)return base;
 if(base.level<.04)return {...base,viseme:'X',source:'acoustic-fallback-v1'};
 try{
  const data=buffer.getChannelData(0),rate=buffer.sampleRate,N=320,ratio=rate/8000,center=Math.round(seconds*rate);
  if(!liraSpectrum){const window0=new Float32Array(N),cosines=[],sines=[];for(let i=0;i<N;i++)window0[i]=.5-.5*Math.cos(2*Math.PI*i/(N-1));for(const f of LIRA_ACOUSTIC.freq){cosines.push(Float32Array.from(window0,(_,i)=>Math.cos(2*Math.PI*f*i/8000)));sines.push(Float32Array.from(window0,(_,i)=>Math.sin(2*Math.PI*f*i/8000)));}liraSpectrum={window0,cosines,sines};}
  const x=new Float32Array(N),q=liraSpectrum;let sum=0,switches=0,last=0;
  for(let i=0;i<N;i++){const pos=center+(i-160)*ratio,a=Math.floor(pos),b=Math.max(a+1,Math.floor(pos+ratio));let v=0,n=0;for(let k=a;k<b;k++)if(k>=0&&k<data.length){v+=data[k];n++}v=n?v/n:0;sum+=v*v;if(i&&(v<0)!==(last<0))switches++;last=v;x[i]=v*q.window0[i];}
  const rms=Math.sqrt(sum/N),level=Math.min(1,Math.max(0,(rms-.011)/(rms+.065)*1.24));
  const powers=[];let total=0;for(let f=0;f<q.cosines.length;f++){let re=0,im=0;for(let i=0;i<N;i++){re+=x[i]*q.cosines[f][i];im+=x[i]*q.sines[f][i];}const p=re*re+im*im;powers.push(p);total+=p;}
  const features=[level,switches/(N-1),...powers.map(p=>Math.log((p+1e-5)/(total+1e-4)))];let best=-Infinity,shape='B';
  for(let j=0;j<LIRA_ACOUSTIC.labels.length;j++){const label=LIRA_ACOUSTIC.labels[j];if(label==='A'||(label==='X'&&level>.12))continue;let score=LIRA_ACOUSTIC.bias[j];for(let i=0;i<features.length;i++)score+=LIRA_ACOUSTIC.weights[j][i]*features[i];if(score>best){best=score;shape=label;}}
  return {...base,viseme:level<.04?'X':shape,source:'acoustic-fallback-v1'};
 }catch(_){return base;}
}
function poseForBuffer(path,seconds,buffer){const base=poseFromBuffer(buffer,seconds),exact=poseFromViseme(path,seconds,base);return exact===base?poseFromBufferFallback(buffer,seconds,base):exact;}
// AudioContext.currentTime is the rendering cursor, which can be ahead of
// the sample reaching the output device. Use the browser's own monotonic
// output timestamp for visual-only articulation; never alter audio playback.
function liraOutputTime(ctx){
 const renderTime=ctx?.currentTime;
 if(!Number.isFinite(renderTime)||typeof ctx?.getOutputTimestamp!=='function'||typeof w.performance?.now!=='function')return renderTime;
 try{
  const stamp=ctx.getOutputTimestamp(),now=w.performance.now(),age=now-stamp?.performanceTime;
  if(!Number.isFinite(stamp?.contextTime)||stamp.contextTime<0||!Number.isFinite(stamp?.performanceTime)||stamp.performanceTime<=0||!Number.isFinite(age)||age< -20||age>250)return renderTime;
  const estimate=stamp.contextTime+age/1000,lag=renderTime-estimate;
  if(!Number.isFinite(estimate)||estimate< -0.01||lag< -.005||lag>.5)return renderTime;
  return Math.max(0,Math.min(renderTime,estimate));
 }catch(_){return renderTime;}
}
function getLiraSpeechPose(panel){
 const a=active;if(!a?.lira||a.panel!==panel||!validLira(a)||!liraEnabled||liraVolume()<=0)return SILENT_POSE;
 if(a.voiceCtx?.state==='running'){
  const t=liraOutputTime(a.voiceCtx);
  for(const segment of a.timeline||[])if(t>=segment.start&&t<segment.start+segment.buffer.duration)return poseForBuffer(segment.path,t-segment.start,segment.buffer);
  return SILENT_POSE;
 }
 if(a.audio){
  const clock=poseFromMedia(a.audio);if(!clock.speaking)return clock;
  const marker=a.mediaAnalysis,stamp=w.performance?.now?.()||Date.now(),seconds=a.audio.currentTime;
  if(marker){if(!marker.clock||marker.clock.seconds!==seconds)marker.clock={seconds,stamp};else if(stamp-marker.clock.stamp>170)return SILENT_POSE;}
  const decoded=a.mediaAnalysis?.buffers?.[a.mediaAnalysis.index];
  return decoded?poseForBuffer(a.paths[a.mediaAnalysis?.index||0],seconds,decoded):poseFromViseme(a.paths[a.mediaAnalysis?.index||0],seconds,clock);
 }
 return SILENT_POSE;
}

function liraVolume(){try{const p=preferences()||{};return p.sound_enabled===false?0:Math.max(0,Math.min(1,(p.volume_master??1)*(p.volume_effects??.8)))*.82;}catch(_){return .0;}}
function sync(){if(active?.lira){const v=liraVolume();if(v<=0){cancel();return;}try{if(active.gain)active.gain.gain.value=v;else if(active.audio)active.audio.volume=v;}catch(_){}}}
const LIRA_PREF='tb_lira_voice_enabled';
try{liraEnabled=w.localStorage?.getItem(LIRA_PREF)!=='0';}catch(_){}
function isLiraVoiceEnabled(){if(liraPreferenceVolatile)return liraEnabled;try{const stored=w.localStorage?.getItem(LIRA_PREF);if(stored==='0'||stored==='1')return stored==='1';}catch(_){}return liraEnabled;}
function clearLiraRetry(a=liraSession){if(a?.retry){a.panel.ownerDocument.removeEventListener?.('click',a.retry);a.panel.ownerDocument.removeEventListener?.('touchend',a.retry);a.retry=null;}}
function validLira(a){const p=a?.panel;return liraSession===a&&p?.isConnected&&!p.hidden&&p.getAttribute('aria-hidden')!=='true'&&!p.classList?.contains('tb-aaa-campaign-open')&&!p.classList?.contains('is-hidden')&&a.button.isConnected&&!w.document?.hidden;}
function liraLabel(a){a.button.textContent=a.language==='en'?(liraEnabled?'MUTE VOICE':'ENABLE VOICE'):(liraEnabled?'ОТКЛЮЧИТЬ ГОЛОС':'ВКЛЮЧИТЬ ГОЛОС');a.button.setAttribute('aria-pressed',String(!liraEnabled));}
function liraIdle(a){return a.language==='en'?(liraEnabled?(a.path?'Lira · recorded AI voice':'Recording not available yet'):'Voice off'):(liraEnabled?(a.path?'Лира · ИИ-озвучка':'Записи пока ещё нет'):'Голос отключён');}

function syncScore(){try{w.TowerboundGameAudio?.sync?.();}catch(_){}}
function resetControls(a){if(a?.button?.isConnected){if(a.lira){liraLabel(a);a.status.textContent=liraIdle(a);}else{a.button.textContent=a.labels.play;a.status.textContent=a.idle;}}}
function disposeLira(a,stop){
 if(a.outputTailTimer!=null){(w.clearTimeout||clearTimeout)(a.outputTailTimer);a.outputTailTimer=null;}
 try{a.abort?.abort();}catch(_){}
 for(const source of a.sources||[]){try{source.onended=null;if(stop)source.stop();}catch(_){}try{source.disconnect();}catch(_){}}
 a.sources=[];a.timeline=[];a.voiceCtx=null;a.mediaAnalysis=null;try{a.gain?.disconnect();}catch(_){}a.gain=null;
}
function finish(a){if(active!==a)return;active=null;disposeLira(a,false);observer?.disconnect();observer=null;resetControls(a);syncScore();}
function cancel(){clearLiraRetry();if(active){const a=active;active=null;disposeLira(a,true);try{if(a.audio){a.audio.pause();a.audio.removeAttribute('src');a.audio.load();}else if(a.utterance)w.speechSynthesis?.cancel();}catch(_){}resetControls(a);syncScore();}observer?.disconnect();observer=null;}
function watch(a){if(!w.MutationObserver)return;observer=new w.MutationObserver(()=>{if(active!==a)return;const p=a.panel;if(!p.isConnected||p.hidden||p.getAttribute('aria-hidden')==='true'||p.classList?.contains('tb-aaa-campaign-open')||p.classList?.contains('is-hidden')||!a.button.isConnected)cancel();});observer.observe(a.panel.ownerDocument.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-hidden','class','hidden']});}
function mount(panel,text,style,language='ru',id=null){
 const labels=speechLabels(language);const voiceLanguage=language==='en'&&!/[А-Яа-яЁё]/.test(clean(text))?'en':'ru';
 if(!panel?.ownerDocument||!clean(text))return false;
 if(w.TowerboundLiraName?.conceal&&w.TowerboundLiraName.conceal(text)!==text){cancel();clearLiraRetry();panel.querySelector('[data-aaa-speech-controls]')?.remove();return false;}
 let path=recordedEntry(id,text,language),idle=path?'Лира · ИИ-озвучка · по нажатию':labels.idle;
 panel.querySelector('[data-aaa-speech-controls]')?.remove();
 const doc=panel.ownerDocument,controls=doc.createElement('div'),button=doc.createElement('button'),status=doc.createElement('small');
 controls.dataset.aaaSpeechControls='';controls.className='tb-aaa-speech-controls';
 button.type='button';button.textContent=labels.play;button.setAttribute('aria-label',path?'Прослушать записанную ИИ-озвучку Лиры':labels.aria);status.setAttribute('role','status');status.textContent=idle;
 controls.append(button,status);panel.append(controls);
 button.addEventListener('click',ev=>{
  ev.stopPropagation();if(active?.button===button){cancel();return;}
  cancel();try{w.TowerboundCharacterVoice?.cancel?.();}catch(_){}
  if(path&&typeof w.Audio==='function'){
   const audio=new w.Audio(path);audio.preload='none';audio.volume=.82;
   const a={button,status,audio,panel,labels,idle};active=a;button.textContent=labels.stop;status.textContent='Лира · воспроизводится';watch(a);syncScore();
   audio.onended=()=>finish(a);
   const failed=()=>{if(active!==a)return;cancel();path=null;idle=labels.idle;button.textContent=labels.play;button.setAttribute('aria-label',labels.aria);status.textContent='Запись недоступна. Нажми ещё раз для голоса устройства.';};
   audio.onerror=failed;try{const p=audio.play();if(p&&typeof p.catch==='function')p.catch(failed);}catch(_){failed();}return;
  }
  const synth=w.speechSynthesis,voice=selectVoice(synth?.getVoices?.()||[],voiceLanguage);
  if(!synth||!w.SpeechSynthesisUtterance||!voice){status.textContent=labels.missing;return;}
  const utterance=new w.SpeechSynthesisUtterance(clean(text));utterance.voice=voice;utterance.lang=voiceLanguage==='en'?'en-US':'ru-RU';utterance.rate=style==='boss'?.84:style==='laugh'?1.04:.93;utterance.pitch=style==='boss'?.72:1.04;utterance.volume=.82;
  const a={button,status,utterance,panel,labels,idle:labels.idle};active=a;button.textContent=labels.stop;status.textContent=labels.playing;syncScore();
  utterance.onend=()=>finish(a);utterance.onerror=()=>finish(a);watch(a);try{synth.speak(utterance);}catch(_){finish(a);}
 });
 return true;
}
function mountLira(panel,text,mood,id,language='ru'){
 liraEnabled=isLiraVoiceEnabled();
 if(!panel?.ownerDocument||!clean(text))return false;
 if(w.TowerboundLiraName?.conceal&&w.TowerboundLiraName.conceal(text)!==text){cancel();clearLiraRetry();panel.querySelector('[data-aaa-speech-controls]')?.remove();return false;}
 cancel();clearLiraRetry();panel.querySelector('[data-aaa-speech-controls]')?.remove();
 const doc=panel.ownerDocument,controls=doc.createElement('div'),button=doc.createElement('button'),status=doc.createElement('small');
 controls.dataset.aaaSpeechControls='';controls.className='tb-aaa-speech-controls';button.type='button';status.setAttribute('role','status');
 const paths=recordedPlan(id,text,language);const a={lira:true,language,path:paths[0],paths,panel,button,status,retry:null,audio:null,sources:[],gain:null,abort:null};liraSession=a;liraLabel(a);status.textContent=liraIdle(a);
 controls.append(button,status);panel.append(controls);
 function start(){
  clearLiraRetry(a);if(!liraEnabled||!validLira(a)||!a.path||typeof w.Audio!=='function')return;if(liraVolume()<=0){status.textContent=language==='en'?'Game sound is off':'Звук игры отключён';return;}
  cancel();try{w.TowerboundCharacterVoice?.cancel?.();}catch(_){}
  const run={};a.run=run;active=a;const cueReady=warmVisemes(a.paths);const artReady=w.TowerboundLiraLive?.ready?.();const prepared=Promise.race([Promise.all([cueReady,artReady]).catch(()=>{}),new Promise(resolve=>(w.setTimeout||setTimeout)(resolve,450))]);a.audio=null;a.sources=[];a.gain=null;a.abort=null;status.textContent=language==='en'?'Lira · speaking':'Лира · говорит';watch(a);syncScore();
  const current=()=>active===a&&a.run===run&&validLira(a)&&liraEnabled&&liraVolume()>0;
  const failed=(err)=>{if(active!==a||a.run!==run)return;cancel();if(err?.name==='NotAllowedError'&&validLira(a)&&liraEnabled){status.textContent=language==='en'?'Voice will start after a tap':'Голос начнётся после касания';a.retry=ev=>{if(ev.isTrusted===false||ev.target===button||!validLira(a))return;clearLiraRetry(a);start();};doc.addEventListener?.('click',a.retry);doc.addEventListener?.('touchend',a.retry);}else status.textContent=language==='en'?'Recording unavailable':'Запись недоступна';};
  function media(buffers=[]){
   if(!current())return;disposeLira(a,true);a.mediaAnalysis={buffers,index:0,clock:null};
   const audio=new w.Audio(a.paths[0]);a.audio=audio;audio.preload='auto';audio.volume=liraVolume();let index=0;
   function next(){if(!current())return;if(++index>=a.paths.length){finish(a);return;}a.mediaAnalysis.index=index;a.mediaAnalysis.clock=null;audio.src=a.paths[index];play();}
   function play(){try{const p=audio.play();if(p?.catch)p.catch(failed);}catch(err){failed(err);}}
   audio.onended=next;audio.onerror=failed;play();
  }
  let ctx;try{ctx=audioContext();}catch(_){}
  if(ctx&&typeof ctx.decodeAudioData==='function'&&typeof ctx.createBufferSource==='function'&&typeof w.fetch==='function'){
   try{
    if(typeof w.AbortController==='function')a.abort=new w.AbortController();
    const resume=ctx.state==='running'?Promise.resolve():Promise.resolve(ctx.resume());
    Promise.all([resume,prepared,...a.paths.map(path=>w.fetch(path,{credentials:'same-origin',...(a.abort?{signal:a.abort.signal}:{})}).then(r=>{if(!r.ok)throw new Error('Voice HTTP');return r.arrayBuffer();}).then(data=>ctx.decodeAudioData(data)))])
     .then(([, , ...buffers])=>{if(!current())return;if(ctx.state!=='running'){media(buffers);return;}
      a.gain=ctx.createGain();a.gain.gain.value=liraVolume();a.gain.connect(ctx.destination);a.voiceCtx=ctx;a.timeline=[];let start=ctx.currentTime+.025;
      for(let i=0;i<buffers.length;i++){const source=ctx.createBufferSource();source.buffer=buffers[i];source.connect(a.gain);a.sources.push(source);a.timeline.push({start,buffer:buffers[i],path:a.paths[i]});if(i===buffers.length-1){const endAt=start+buffers[i].duration;source.onended=()=>{if(!current())return;const deadline=Date.now()+550;const finishAtOutput=()=>{if(!current())return;const remaining=endAt-liraOutputTime(ctx);if(ctx.state==='running'&&remaining>.004&&Date.now()<deadline){a.outputTailTimer=(w.setTimeout||setTimeout)(finishAtOutput,Math.max(8,Math.min(80,remaining*1000)));return;}finish(a);};finishAtOutput();};}source.start(start);start+=buffers[i].duration+.07;}
     }).catch(()=>{if(current())media();});return;
   }catch(_){}
  }
  media();
 }
 button.addEventListener('click',ev=>{ev.stopPropagation();liraEnabled=!isLiraVoiceEnabled();try{w.localStorage?.setItem(LIRA_PREF,liraEnabled?'1':'0');liraPreferenceVolatile=false;}catch(_){liraPreferenceVolatile=true;}liraLabel(a);status.textContent=liraIdle(a);if(!liraEnabled){cancel();try{w.TowerboundCharacterVoice?.sync?.();}catch(_){}}else start();});
 if(liraEnabled)start();return true;
}
if(w.document){w.document.addEventListener('visibilitychange',()=>{if(w.document.hidden)cancel();});w.addEventListener?.('pagehide',cancel);}
return Object.freeze({clean,selectVoice,speechLabels,bossLine,recordedEntry,recordedPlan,mountLira,isLiraVoiceEnabled,getLiraSpeechPose,poseFromViseme,poseFromBuffer,poseFromBufferFallback,poseFromMedia,configure:({prefs,context}={})=>{if(typeof prefs==='function')preferences=prefs;if(typeof context==='function')audioContext=context;},sync,mountBoss:(panel,name,phase)=>mount(panel,bossLine(name,phase),'boss',w.TowerboundLocale?.getLanguage?.()||'ru'),cancel,isPlaying:()=>!!active});
});
