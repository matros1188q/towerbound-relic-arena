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
let active=null,observer=null,liraSession=null,liraEnabled=true,preferences=()=>({});
function liraVolume(){try{const p=preferences()||{};return p.sound_enabled===false?0:Math.max(0,Math.min(1,(p.volume_master??1)*(p.volume_effects??.8)))*.82;}catch(_){return .0;}}
function sync(){if(active?.lira){const v=liraVolume();if(v<=0){cancel();return;}try{active.audio.volume=v;}catch(_){}}}
const LIRA_PREF='tb_lira_voice_enabled';
try{liraEnabled=w.localStorage?.getItem(LIRA_PREF)!=='0';}catch(_){}
function clearLiraRetry(a=liraSession){if(a?.retry){a.panel.ownerDocument.removeEventListener?.('click',a.retry);a.panel.ownerDocument.removeEventListener?.('touchend',a.retry);a.retry=null;}}
function validLira(a){const p=a?.panel;return liraSession===a&&p?.isConnected&&!p.hidden&&p.getAttribute('aria-hidden')!=='true'&&!p.classList?.contains('tb-aaa-campaign-open')&&!p.classList?.contains('is-hidden')&&a.button.isConnected&&!w.document?.hidden;}
function liraLabel(a){a.button.textContent=a.language==='en'?(liraEnabled?'MUTE VOICE':'ENABLE VOICE'):(liraEnabled?'ОТКЛЮЧИТЬ ГОЛОС':'ВКЛЮЧИТЬ ГОЛОС');a.button.setAttribute('aria-pressed',String(!liraEnabled));}
function liraIdle(a){return a.language==='en'?(liraEnabled?(a.path?'Lira · recorded AI voice':'Recording not available yet'):'Voice off'):(liraEnabled?(a.path?'Лира · ИИ-озвучка':'Записи пока ещё нет'):'Голос отключён');}

function syncScore(){try{w.TowerboundGameAudio?.sync?.();}catch(_){}}
function resetControls(a){if(a?.button?.isConnected){if(a.lira){liraLabel(a);a.status.textContent=liraIdle(a);}else{a.button.textContent=a.labels.play;a.status.textContent=a.idle;}}}
function finish(a){if(active!==a)return;active=null;observer?.disconnect();observer=null;resetControls(a);syncScore();}
function cancel(){clearLiraRetry();if(active){const a=active;active=null;try{if(a.audio){a.audio.pause();a.audio.removeAttribute('src');a.audio.load();}else if(a.utterance)w.speechSynthesis?.cancel();}catch(_){}resetControls(a);syncScore();}observer?.disconnect();observer=null;}
function watch(a){if(!w.MutationObserver)return;observer=new w.MutationObserver(()=>{if(active!==a)return;const p=a.panel;if(!p.isConnected||p.hidden||p.getAttribute('aria-hidden')==='true'||p.classList?.contains('tb-aaa-campaign-open')||p.classList?.contains('is-hidden')||!a.button.isConnected)cancel();});observer.observe(a.panel.ownerDocument.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-hidden','class','hidden']});}
function mount(panel,text,style,language='ru',id=null){
 const labels=speechLabels(language);const voiceLanguage=language==='en'&&!/[А-Яа-яЁё]/.test(clean(text))?'en':'ru';
 if(!panel?.ownerDocument||!clean(text))return false;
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
 if(!panel?.ownerDocument||!clean(text))return false;
 cancel();clearLiraRetry();panel.querySelector('[data-aaa-speech-controls]')?.remove();
 const doc=panel.ownerDocument,controls=doc.createElement('div'),button=doc.createElement('button'),status=doc.createElement('small');
 controls.dataset.aaaSpeechControls='';controls.className='tb-aaa-speech-controls';button.type='button';status.setAttribute('role','status');
 const a={lira:true,language,path:recordedEntry(id,text,language),panel,button,status,retry:null,audio:null};liraSession=a;liraLabel(a);status.textContent=liraIdle(a);
 controls.append(button,status);panel.append(controls);
 function start(){
  clearLiraRetry(a);if(!liraEnabled||!validLira(a)||!a.path||typeof w.Audio!=='function')return;if(liraVolume()<=0){status.textContent=language==='en'?'Game sound is off':'Звук игры отключён';return;}
  cancel();try{w.TowerboundCharacterVoice?.cancel?.();}catch(_){}
  const audio=new w.Audio(a.path);a.audio=audio;audio.preload='none';audio.volume=liraVolume();active=a;status.textContent=language==='en'?'Lira · speaking':'Лира · говорит';watch(a);syncScore();
  audio.onended=()=>{if(a.audio===audio)finish(a);};
  const failed=(err)=>{if(active!==a||a.audio!==audio)return;cancel();if(err?.name==='NotAllowedError'&&validLira(a)&&liraEnabled){status.textContent=language==='en'?'Voice will start after a tap':'Голос начнётся после касания';a.retry=ev=>{if(ev.isTrusted===false||ev.target===button||!validLira(a))return;clearLiraRetry(a);start();};doc.addEventListener?.('click',a.retry);doc.addEventListener?.('touchend',a.retry);}else status.textContent=language==='en'?'Recording unavailable':'Запись недоступна';};
  audio.onerror=failed;try{const p=audio.play();if(p&&typeof p.catch==='function')p.catch(failed);}catch(err){failed(err);}
 }
 button.addEventListener('click',ev=>{ev.stopPropagation();liraEnabled=!liraEnabled;try{w.localStorage?.setItem(LIRA_PREF,liraEnabled?'1':'0');}catch(_){}liraLabel(a);status.textContent=liraIdle(a);if(!liraEnabled)cancel();else start();});
 if(liraEnabled)start();return true;
}
if(w.document){w.document.addEventListener('visibilitychange',()=>{if(w.document.hidden)cancel();});w.addEventListener?.('pagehide',cancel);}
return Object.freeze({clean,selectVoice,speechLabels,bossLine,recordedEntry,mountLira,configure:({prefs}={})=>{if(typeof prefs==='function')preferences=prefs;},sync,mountBoss:(panel,name,phase)=>mount(panel,bossLine(name,phase),'boss',w.TowerboundLocale?.getLanguage?.()||'ru'),cancel,isPlaying:()=>!!active});
});
