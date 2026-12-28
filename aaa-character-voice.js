/* Approved, local prerecorded voice stingers. Presentation only; no saves or synthesis. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.TowerboundCharacterVoice=api;})(typeof window!=='undefined'?window:globalThis,function(w){
'use strict';
const CLASSES=new Set(['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman']);
const SELECTION_BRANCHES=Object.freeze({
 assassin:['base','bleed','execution','poison'],bishop:['base','buffs','exorcism','healing'],dragonkin:['base','black_dragon','fire_dragon','ice_dragon'],
 destroyer:['base','fists','greatsword','wand_shield'],elemental:['base','darkness','earth','water'],duelist:['base','dual_swords','rapier','sword_shield'],shaman:['base','dark_gods','nature','spirits']
});
function selectionEventId(c){
 if(!CLASSES.has(c?.classId)||!['female','male'].includes(c.gender))return null;
 const branch=c.branch==null||c.branch===''?'base':c.branch;
 return SELECTION_BRANCHES[c.classId].includes(branch)?'hero:'+c.classId+':'+c.gender+':selection:'+branch:null;
}

const safeId=value=>typeof value==='string'&&/^[a-z0-9_-]+$/i.test(value);
const clamp=value=>Math.max(0,Math.min(1,Number(value)||0));
function volume(p){return p?.sound_enabled===false?0:clamp(p?.volume_master??1)*clamp(p?.volume_effects??.8)*.72;}
function clipFor(manifest,id,language,actorName=null){
 if(!manifest?.lines||!Object.hasOwn(manifest.lines,id)||!safeId(manifest.version))return null;
 const clip=manifest.lines[id];
 if(clip?.language!==language||typeof clip.text!=='string'||!clip.text.trim()||typeof clip.file!=='string'||!/^[a-z0-9_-]+\.mp3$/i.test(clip.file))return null;
 if(clip.eventId!==id||actorName!==null&&clip.actorName!==actorName)return null;
 return './assets/voice/characters/'+clip.file+'?v='+encodeURIComponent(manifest.version+(/^[a-f0-9]{64}$/.test(clip.sha256)?'-'+clip.sha256.slice(0,12):''));
}
function createPlayer({win=w,now=()=>Date.now(),manifest=()=>win.TowerboundCharacterVoiceManifest,prefs=()=>({}),language=()=>win.TowerboundLocale?.getLanguage?.()||'ru',speechBusy=()=>win.TowerboundSpeech?.isPlaying?.()===true,scoreSync=()=>win.TowerboundGameAudio?.sync?.(),context=()=>null,activeHero=()=>null,authState=()=>win.TowerboundCloud?.signedIn===true}={}){
 let activation=false,active=null,loginPlayed=false,loginEpoch=0,selectionKey=null,selectionScope=null,lastSelectionPlay=-Infinity;
 const seen=new Set(),freshBattles=new WeakSet(),dangerBattles=new WeakSet(),settledBattles=new WeakSet(),battleTokens=new WeakMap();let battleSerial=0;
 const battleKey=b=>{if(!battleTokens.has(b))battleTokens.set(b,++battleSerial);return battleTokens.get(b);};
 function gesture(ev){if(ev?.isTrusted!==true||win.document?.hidden)return false;activation=true;try{const ctx=context();if(ctx?.state==='suspended'||ctx?.state==='interrupted')ctx.resume()?.catch?.(()=>{});}catch(_){}return true;}
 function syncScore(){try{scoreSync();}catch(_){}}
 function cleanup(a,failed=false){
  if(active!==a)return;active=null;a.aborted=true;
  if(failed&&!a.selection)seen.delete(a.key);
  if(failed&&a.selection){selectionKey=null;selectionScope=null;lastSelectionPlay=-Infinity;}
  if(failed&&a.id==='lira:login-welcome')loginPlayed=false;
  try{win.clearInterval(a.tick);}catch(_){}
  try{a.abort?.abort();}catch(_){}
  try{if(a.audio){a.audio.pause();a.audio.removeAttribute('src');a.audio.load();}}catch(_){}
  try{if(a.source){a.source.onended=null;a.source.stop();}}catch(_){}
  try{a.source?.disconnect();}catch(_){}
  try{a.gain?.disconnect();}catch(_){}
  syncScore();
 }
 function cancel(){if(active)cleanup(active);}
 function liraVoiceEnabled(){try{const shared=win.TowerboundSpeech?.isLiraVoiceEnabled?.();return typeof shared==="boolean"?shared:win.localStorage?.getItem("tb_lira_voice_enabled")!=="0";}catch(_){return true;}}
 function allowed(a){
  try{return !win.document?.hidden&&volume(prefs())>0&&(!a.id.startsWith("lira:")||liraVoiceEnabled())&&!speechBusy()&&a.scope()===true&&(!a.selection||authState())&&language()===a.lang&&now()-a.started<20000;}catch(_){return false;}
 }
 function sync(){
  if(selectionScope){try{if(!authState()||selectionScope()!==true){selectionKey=null;selectionScope=null;}}catch(_){selectionKey=null;selectionScope=null;}}
  if(loginPlayed&&authState()){loginPlayed=false;loginEpoch++;}
  const a=active;if(!a)return;
  if(!allowed(a)){cleanup(a);return;}
  try{const v=volume(prefs());if(a.gain)a.gain.gain.value=v;else if(a.audio)a.audio.volume=v;}catch(_){cleanup(a,true);}
 }
 function markPlayed(a){
  if(active!==a||a.aborted)return;
  a.playing=true;
  if(!a.selection){seen.add(a.key);while(seen.size>1024)seen.delete(seen.values().next().value);}
  syncScore();
 }
 function mediaFallback(a,path){
  if(active!==a||!allowed(a))return;
  if(typeof win.Audio!=='function'){cleanup(a,true);return;}
  try{a.source?.disconnect();a.gain?.disconnect();}catch(_){}a.source=null;a.gain=null;
  try{
   const audio=new win.Audio();a.audio=audio;audio.preload='auto';audio.volume=volume(prefs());
   audio.onended=()=>cleanup(a);audio.onerror=()=>cleanup(a,true);audio.src=path;
   const result=audio.play();
   if(result?.then)result.then(()=>markPlayed(a),()=>cleanup(a,true));else markPlayed(a);
  }catch(_){cleanup(a,true);}
 }
 function play(id,key,scope,{actorName=null,needsGesture=false,selection=false}={}){
  sync();let lang,path,v,ctx;
  try {
   lang=language();path=clipFor(manifest(),id,lang,actorName);v=volume(prefs());ctx=context();
   if(!path||!activation||v<=0||(id.startsWith("lira:")&&!liraVoiceEnabled())||win.document?.hidden||speechBusy()||(!selection&&seen.has(key))||scope()!==true)return false;
   if(active?.key===key)return false;
   const important=selection||id.startsWith("lira:event:")||/:(?:victory|defeat|danger|purchase|craft)$/.test(id)||id.includes(':phase-')||id.startsWith('tower:');
   if(active&&!important)return false;
   if(active)cleanup(active);
  }catch(_){return false;}
  const a={id,key,scope,lang,started:now(),audio:null,source:null,gain:null,tick:null,selection,playing:false,aborted:false,abort:null};
  active=a;if(selection)lastSelectionPlay=now();else{seen.add(key);while(seen.size>1024)seen.delete(seen.values().next().value);}
  a.tick=win.setInterval(sync,200);
  // Safari grants the game AudioContext activation independently of new media
  // elements. Decode and play the exact local recording on that unlocked mixer.
  // Never rely on a new HTMLAudioElement's autoplay permission for later battle
  // events. A fresh request may finish after the view closes; its scope is
  // checked again before any sound starts.
  if(ctx&&typeof ctx.decodeAudioData==='function'&&typeof ctx.createBufferSource==='function'&&typeof win.fetch==='function'){
   try{
    if(typeof win.AbortController==='function')a.abort=new win.AbortController();
    const resume=ctx.state==='running'?Promise.resolve():Promise.resolve(ctx.resume());
    Promise.all([resume,win.fetch(path,{credentials:'same-origin',...(a.abort?{signal:a.abort.signal}:{})}).then(r=>{if(!r.ok)throw new Error('Voice HTTP');return r.arrayBuffer();})])
     .then(([,data])=>{if(active!==a||!allowed(a))throw new Error('Voice scope changed');return ctx.decodeAudioData(data);})
     .then(buffer=>{
      if(active!==a)return;if(!allowed(a)||ctx.state!=='running'){cleanup(a,true);return;}
      a.source=ctx.createBufferSource();a.gain=ctx.createGain();a.source.buffer=buffer;a.gain.gain.value=volume(prefs());a.source.connect(a.gain);a.gain.connect(ctx.destination);
      a.source.onended=()=>cleanup(a);a.source.start();markPlayed(a);
     }).catch(()=>{if(active!==a)return;if(!allowed(a)){cleanup(a);return;}mediaFallback(a,path);});
    return true;
   }catch(_){}
  }
  mediaFallback(a,path);return active===a;
 }
 function heroSelection(c,{event,scope,session='roster'}={}){
  // Selection clips are trusted, explicit UI actions only; never on render/restore.
  const id=selectionEventId(c);
  if(!id||!['roster','creation'].includes(session)||typeof scope!=='function'||!authState()||scope()!==true||!gesture(event))return false;
  sync();
  const key=session+'|'+(session==='roster'?String(c.id||''):'')+'|'+id;
  if(session==='roster'&&!safeId(c.id))return false;
  if(selectionKey===key||now()-lastSelectionPlay<300||speechBusy())return false;
  if(active?.selection)cleanup(active);
  const started=play(id,'selection|'+key,scope,{needsGesture:true,selection:true});
  if(started){selectionKey=key;selectionScope=scope;}
  return started;
 }
 function loginGreeting(event,scope){
  // Explicit trusted interaction with the visible login gate only. No credential values.
  if(typeof scope!=='function'||authState()||loginPlayed||scope()!==true||!gesture(event))return false;
  const started=play('lira:login-welcome','login|'+loginEpoch,()=>!authState()&&scope()===true,{actorName:'Лира',needsGesture:true});
  if(started)loginPlayed=true;
  return started;
 }
 const identity=(c,b)=>!!c&&!!b&&b.characterId===c.id&&Number.isInteger(Number(b.stage))&&Number(b.stage)>=1&&Number(b.stage)<=250&&activeHero()===c;
 const regular=(c,b)=>identity(c,b)&&!b.training&&!b.guildRaid&&!b.dailyBoss&&!b.towerFloor&&!b.endlessChallenge&&!c.run?.dailyChallengeActive&&!c.run?.stage?.temporaryEncounterType&&!c.run?.stage?.autoReplay;
 function battleStarted(c,b,{scope,boss=null}={}){
  if(typeof scope!=='function'||!regular(c,b)||Number(b.round)!==1||!Array.isArray(b.enemies)||!b.enemies.some(e=>e.alive&&e.hp>0)||freshBattles.has(b))return false;
  freshBattles.add(b);
  const floor=Number(b.stage),token=battleKey(b),key='hero|'+c.id+'|'+floor+'|'+token,g=c.gender==='female'?'female':'male';
  // A dedicated boss line outranks a hero greeting; if missing, the actual hero may speak.
  if(boss&&safeId(boss.id)&&typeof boss.name==='string'&&boss.name&&play('boss:'+boss.id+':intro','boss|'+c.id+'|'+floor+'|'+token+'|'+boss.id,scope,{actorName:boss.name,needsGesture:true}))return true;
  if(!CLASSES.has(c.classId)||!['female','male'].includes(c.gender))return false;
  return play('hero:'+c.classId+':'+g+':intro',key,scope,{needsGesture:true});
 }
 function phaseChanged(c,b,boss,{previous,phase,scope}={}){
  if(!regular(c,b)||!freshBattles.has(b)||typeof scope!=='function'||!safeId(boss?.id)||typeof boss.name!=='string'||!Number.isInteger(phase)||phase<2||phase>4||!(phase>previous))return false;
  return play('boss:'+boss.id+':phase-'+phase,'boss-phase|'+c.id+'|'+b.stage+'|'+battleKey(b)+'|'+boss.id+'|'+phase,scope,{actorName:boss.name});
 }
 function heroEventId(c,event){return CLASSES.has(c?.classId)&&['female','male'].includes(c?.gender)?'hero:'+c.classId+':'+c.gender+':'+event:null;}
 function heroDanger(c,b,{before,after,max,scope}={}){
  if(!regular(c,b)||!freshBattles.has(b)||dangerBattles.has(b)||settledBattles.has(b)||typeof scope!=='function'||![before,after,max].every(Number.isFinite)||max<=0||before<=max*.25||after<=0||after>max*.25||after>=before)return false;
  const id=heroEventId(c,'danger');if(!id)return false;dangerBattles.add(b);
  return play(id,'danger|'+c.id+'|'+b.stage+'|'+battleKey(b),scope);
 }
 function heroResult(c,b,{outcome,scope}={}){
  if(!identity(c,b)||!freshBattles.has(b)||settledBattles.has(b)||typeof scope!=='function'||!['victory','defeat'].includes(outcome))return false;
  if(outcome==='victory'&&(!(Number(c.run?.playerHp)>0)||!Array.isArray(b.enemies)||b.enemies.some(e=>e?.alive&&Number(e.hp)>0)))return false;
  if(outcome==='defeat'&&Number(c.run?.playerHp)!==0)return false;
  const id=heroEventId(c,outcome);if(!id)return false;settledBattles.add(b);
  return play(id,'hero-result|'+c.id+'|'+b.stage+'|'+battleKey(b)+'|'+outcome,scope);
 }
 function playEvent(id,key,scope){if(typeof id!=="string"||!id.startsWith("lira:event:")||!liraVoiceEnabled()||typeof scope!=="function")return false;return play(id,key,scope,{actorName:"Лира"});}
 function npcAction(c,kind,event,floor,scope){
  if(activeHero()!==c||!c?.id||!((kind==='merchant'&&event==='purchase')||(kind==='smith'&&event==='craft'))||typeof scope!=='function'||!Number.isInteger(Number(floor))||Number(floor)<1||Number(floor)>250)return false;
  return play('npc:'+kind+':'+event,'npc-result|'+c.id+'|'+floor+'|'+kind+'|'+event,scope,{needsGesture:true});
 }
 function npcEntered(c,kind,floor,scope){
  if(activeHero()!==c||!c?.id||!['merchant','smith'].includes(kind)||typeof scope!=='function'||!Number.isInteger(Number(floor))||Number(floor)<1||Number(floor)>250)return false;
  return play('npc:'+kind+':intro','npc|'+c.id+'|'+floor+'|'+kind,scope,{needsGesture:true});
 }
 function towerMilestone(c,floor,scope){
  if(activeHero()!==c||!c?.id||typeof scope!=='function'||!Number.isInteger(floor)||floor<1||floor>250||Number(c.progress?.highestEver)<floor)return false;
  return play('tower:floor-'+floor,'tower|'+c.id+'|'+floor,scope,{actorName:'Башня'});
 }
 return Object.freeze({gesture,heroSelection,loginGreeting,battleStarted,phaseChanged,heroDanger,heroResult,playEvent,npcEntered,npcAction,towerMilestone,sync,cancel,isPlaying:()=>!!active,getMusicFactor:()=>active?0.18:1});
}
let player=null;
function configure(options={}){
 if(player)return player;
 player=createPlayer(options);
 if(w.document){
  for(const name of ['pointerdown','pointerup','touchend','keydown','click'])w.document.addEventListener(name,player.gesture,{capture:true,passive:true});
  w.document.addEventListener('visibilitychange',()=>{if(w.document.hidden)player.cancel();});
  w.addEventListener?.('pagehide',player.cancel);
 }
 return player;
}
return Object.freeze({selectionEventId,clipFor,volume,createPlayer,configure,heroSelection:(...a)=>player?.heroSelection(...a)||false,loginGreeting:(...a)=>player?.loginGreeting(...a)||false,battleStarted:(...a)=>player?.battleStarted(...a)||false,phaseChanged:(...a)=>player?.phaseChanged(...a)||false,heroDanger:(...a)=>player?.heroDanger(...a)||false,heroResult:(...a)=>player?.heroResult(...a)||false,playEvent:(...a)=>player?.playEvent(...a)||false,npcAction:(...a)=>player?.npcAction(...a)||false,npcEntered:(...a)=>player?.npcEntered(...a)||false,towerMilestone:(...a)=>player?.towerMilestone(...a)||false,cancel:()=>player?.cancel(),sync:()=>player?.sync(),isPlaying:()=>player?.isPlaying()===true,getMusicFactor:()=>player?.getMusicFactor()??1});
});
