/* Explicit, local-device speech only. This is not recorded actor voiceover:
   if the device has no offline Russian voice, the dialogue remains readable. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.TowerboundSpeech=api;})(typeof window!=='undefined'?window:globalThis,function(w){
'use strict';
function clean(text){return String(text??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,1200);}
function speechLabels(language){return language==='en'?{play:'LISTEN',stop:'STOP',aria:'Listen using an offline device voice',idle:'Device voice · tap to listen',missing:'No suitable offline device voice',playing:'Playing locally'}:{play:'ПРОСЛУШАТЬ',stop:'ОСТАНОВИТЬ',aria:'Прослушать реплику голосом устройства',idle:'Голос устройства · по нажатию',missing:'На устройстве нет доступного русского офлайн-голоса',playing:'Воспроизводится локально'};}
function selectVoice(voices,language='ru'){const pattern=language==='en'?/^en(?:-|$)/i:/^ru(?:-|$)/i;return (Array.isArray(voices)?voices:[]).filter(v=>v?.localService===true&&pattern.test(String(v.lang))).sort((a,b)=>Number(!!b.default)-Number(!!a.default))[0]||null;}
function bossLine(name,phase){return clean(name)+'. Фаза '+Math.max(1,Math.min(4,Math.trunc(Number(phase)||1)))+'. Смотри на мои намерения, смертный.';}
let active=null,observer=null;
function cancel(){if(active){const previous=active;active=null;try{w.speechSynthesis?.cancel();}catch(_){}if(previous.button?.isConnected){previous.button.textContent=previous.labels.play;previous.status.textContent='';}}observer?.disconnect();observer=null;}
function mount(panel,text,style,language='ru'){
 const labels=speechLabels(language);const voiceLanguage=language==='en'&&!/[А-Яа-яЁё]/.test(clean(text))?'en':'ru';
 if(!panel?.ownerDocument||!clean(text))return false;
 panel.querySelector('[data-aaa-speech-controls]')?.remove();
 const doc=panel.ownerDocument,controls=doc.createElement('div'),button=doc.createElement('button'),status=doc.createElement('small');
 controls.dataset.aaaSpeechControls='';controls.className='tb-aaa-speech-controls';
 button.type='button';button.textContent=labels.play;button.setAttribute('aria-label',labels.aria);status.setAttribute('role','status');status.textContent=labels.idle;
 controls.append(button,status);panel.append(controls);
 button.addEventListener('click',ev=>{
  ev.stopPropagation();if(active?.button===button){cancel();return;}
  cancel();const synth=w.speechSynthesis,voice=selectVoice(synth?.getVoices?.()||[],voiceLanguage);
  if(!synth||!w.SpeechSynthesisUtterance||!voice){status.textContent=labels.missing;return;}
  const utterance=new w.SpeechSynthesisUtterance(clean(text));utterance.voice=voice;utterance.lang=voiceLanguage==='en'?'en-US':'ru-RU';utterance.rate=style==='boss'?.84:style==='laugh'?1.04:.93;utterance.pitch=style==='boss'?.72:1.04;utterance.volume=.82;
  active={button,status,utterance,panel,labels};button.textContent=labels.stop;status.textContent=labels.playing;
  const end=()=>{if(active?.utterance!==utterance)return;active=null;observer?.disconnect();observer=null;if(button.isConnected){button.textContent=labels.play;status.textContent=labels.idle;}};
  utterance.onend=end;utterance.onerror=end;synth.speak(utterance);
  if(w.MutationObserver){observer=new w.MutationObserver(()=>{if(!panel.isConnected||panel.getAttribute('aria-hidden')==='true'||!button.isConnected)cancel();});observer.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-hidden']});}
 });
 return true;
}
if(w.document){w.document.addEventListener('visibilitychange',()=>{if(w.document.hidden)cancel();});w.addEventListener?.('pagehide',cancel);}
return Object.freeze({clean,selectVoice,speechLabels,bossLine,mountLira:(panel,text,mood,id,language='ru')=>mount(panel,text,mood,language),mountBoss:(panel,name,phase)=>mount(panel,bossLine(name,phase),'boss',w.TowerboundLocale?.getLanguage?.()||'ru'),cancel});
});
