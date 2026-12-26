/* Explicit local-device speech or verified original AI voice recordings.
   No automatic playback, remote synthesis, save mutation or fallback to an unrelated clip. */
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
let active=null,observer=null;
function syncScore(){try{w.TowerboundGameAudio?.sync?.();}catch(_){}}
function resetControls(a){if(a?.button?.isConnected){a.button.textContent=a.labels.play;a.status.textContent=a.idle;}}
function finish(a){if(active!==a)return;active=null;observer?.disconnect();observer=null;resetControls(a);syncScore();}
function cancel(){if(active){const a=active;active=null;try{if(a.audio){a.audio.pause();a.audio.removeAttribute('src');a.audio.load();}else if(a.utterance)w.speechSynthesis?.cancel();}catch(_){}resetControls(a);syncScore();}observer?.disconnect();observer=null;}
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
if(w.document){w.document.addEventListener('visibilitychange',()=>{if(w.document.hidden)cancel();});w.addEventListener?.('pagehide',cancel);}
return Object.freeze({clean,selectVoice,speechLabels,bossLine,recordedEntry,mountLira:(panel,text,mood,id,language='ru')=>mount(panel,text,mood,language,id),mountBoss:(panel,name,phase)=>mount(panel,bossLine(name,phase),'boss',w.TowerboundLocale?.getLanguage?.()||'ru'),cancel,isPlaying:()=>!!active});
});
