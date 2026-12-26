/* Original TowerBound score; menus and combat orchestrated with CC0 individual instrument samples.
   Ten lazy-loaded local tracks, bounded stereo buffer cache and guarded crossfade. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.TowerboundAdaptiveScore=api;root.TowerboundAaaScore=Object.freeze({...root.TowerboundAaaScore,createPlayer:api.createPlayer});}})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const TRACKS=Object.freeze({"arrival":{"title":"У ворот Башни","file":"arrival.mp3","duration":75.7895,"bpm":76,"sha256":"220e558631c8ba386f45742874725e54130fc48f46f539531a6718776c75c999","gain":0.78},"map":{"title":"Дорога к печатям","file":"map.mp3","duration":68.5714,"bpm":84,"sha256":"cdbe2718decee3b10dbd6fe1da2caa3dddec4a5597c0e19f0dbfd3139a191524","gain":0.78},"hero":{"title":"Клятва героя","file":"hero.mp3","duration":72.9114,"bpm":79,"sha256":"3b89d088387e4600be05c05004c5081a663f53837fad3a9da0ff6944a56fb278","gain":0.78},"shop":{"title":"Лавка странника","file":"shop.mp3","duration":64.7191,"bpm":89,"sha256":"5ecb6464cab4594f99c0e55b2b11d52ce2d1a396eae16872ed4f154798f4d584","gain":0.78},"community":{"title":"Зал союзов","file":"community.mp3","duration":71.1111,"bpm":81,"sha256":"ae954883d1a8745dbeac22fa87296de4d6d7c41612aed5ff1d80d1dce4f2b508","gain":0.78},"progress":{"title":"Летопись печатей","file":"progress.mp3","duration":80.0,"bpm":72,"sha256":"46a6c8542a52048c51504db78653e59625acc2ee550fd13490493807f14ed875","gain":0.78},"mob-a":{"title":"Сталь и пепел","file":"mob-a.mp3","duration":58.1818,"bpm":132,"sha256":"ed3a7c7d48a90d8a83bdba4319b12c1a6b0713185371dbfedad808b10c32807a"},"mob-b":{"title":"Тени бросаются в бой","file":"mob-b.mp3","duration":55.6522,"bpm":138,"sha256":"858c0d3c6f16f529b0d1b1fef1cfb73f253fd5073a19a9391473e05e67329e4e"},"elite":{"title":"Клинок хранителя","file":"elite.mp3","duration":53.3333,"bpm":144,"sha256":"367b6f7b7f1f3814c4c42ba070646a63bea4f5da3fd2d291c9709e6082e5b450"},"boss":{"title":"Обряд последней печати","file":"boss.mp3","duration":51.2,"bpm":150,"sha256":"779e57ceb144b99e9ba2e96922bd6ee3e0bea9d18789588d0b22cf73f8da1c88"}});
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,Number.isFinite(Number(n))?Number(n):lo));
function chooseScene({screen='map',nav='map',overlay='',types=[],variant=0,authenticated=false,activity=''}={}){
 if(['shop','community','progress'].includes(overlay))return overlay;
 if(screen==='battle'){
  if(types.includes('boss'))return 'boss';
  if(types.includes('elite'))return 'elite';
  return Number(variant)%2===1?'mob-b':'mob-a';
 }
 if(screen==='characters')return authenticated?'hero':'arrival';
 if(screen==='profile')return nav==='account'?'progress':'hero';
 if(activity==='pvp')return 'elite';
 if(activity==='rewards')return 'progress';
 if(activity==='boss')return 'community';
 return 'map';
}
function volume(p){return p?.music_enabled===false?0:clamp(p?.volume_master??1,0,1)*clamp(p?.volume_music??.7,0,1);}
function createPlayer(ctx,{fetcher=(...a)=>fetch(...a),clock=()=>Date.now()}={}){
 const master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
 let active=null,desired=null,pending=null,generation=0,target=0,closed=false,failed=null;
 const cache=new Map(),outgoing=new Set();
 function disconnect(a){if(!a||a.disposed)return;a.disposed=true;outgoing.delete(a);try{a.source.disconnect();a.gain.disconnect();}catch(_){}}
 function stop(a){if(!a||a.disposed)return;try{a.source.stop();}catch(_){}disconnect(a);}
 function halt(){generation++;if(pending){pending.controller?.abort();pending=null;}stop(active);active=null;for(const a of [...outgoing])stop(a);outgoing.clear();}
 function cachePut(key,buffer){if(cache.has(key))cache.delete(key);cache.set(key,buffer);while(cache.size>2)cache.delete(cache.keys().next().value);}
 function cacheGet(key){const v=cache.get(key);if(v){cache.delete(key);cache.set(key,v);}return v;}
 function start(key,buffer,token){
  if(closed||token!==generation||desired!==key||target<=0||ctx.state!=='running')return;
  const now=ctx.currentTime,track=TRACKS[key],source=ctx.createBufferSource(),gain=ctx.createGain();
  source.buffer=buffer;source.loop=true;source.loopStart=0;source.loopEnd=Math.min(buffer.duration,track.duration);
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(clamp(track.gain??1,0,1),now+.65);source.connect(gain);gain.connect(master);
  const a={key,source,gain,disposed:false};source.onended=()=>{if(active===a)active=null;disconnect(a);};
  try{source.start(now);}catch(_){disconnect(a);return;}
  if(active){for(const x of [...outgoing])stop(x);const prev=active;outgoing.add(prev);try{prev.gain.gain.cancelScheduledValues(now);prev.gain.gain.setValueAtTime(prev.gain.gain.value,now);prev.gain.gain.linearRampToValueAtTime(0,now+.65);prev.source.stop(now+.67);}catch(_){stop(prev);}}
  active=a;
 }
 function load(key){
  const token=++generation;pending?.controller?.abort();pending=null;
  const cached=cacheGet(key);if(cached){start(key,cached,token);return;}
  if(failed?.key===key&&clock()-failed.at<8000)return;
  const controller=typeof AbortController==='function'?new AbortController():null;pending={key,token,controller};
  const track=TRACKS[key],url='./assets/music/'+track.file+'?v='+track.sha256.slice(0,12);
  Promise.resolve().then(()=>fetcher(url,controller?{signal:controller.signal,cache:'force-cache'}:{cache:'force-cache'})).then(r=>{if(!r?.ok)throw new Error('Score unavailable');return r.arrayBuffer();}).then(a=>ctx.decodeAudioData(a)).then(buffer=>{
   if(closed||token!==generation)return;if(!buffer||!Number.isFinite(buffer.duration)||buffer.duration<2)throw new Error('Invalid score buffer');
   pending=null;failed=null;cachePut(key,buffer);start(key,buffer,token);
  }).catch(()=>{if(token!==generation||closed)return;pending=null;failed={key,at:clock()};if(active&&active.key!==key){stop(active);active=null;}});
 }
 function sync({mode='map',prefs={},hidden=false}={}){
  if(closed)return false;
  const key=Object.hasOwn(TRACKS,mode)?mode:mode==='battle'?'mob-a':mode==='boss'?'boss':'map';
  desired=key;target=hidden?0:volume(prefs)*.72;
  const now=ctx.currentTime;master.gain.cancelScheduledValues(now);
  if(target<=0||ctx.state!=='running'){
   master.gain.setValueAtTime(0,now);halt();return false;
  }
  master.gain.setTargetAtTime(target,now,.12);
  if(active?.key===key){if(pending&&pending.key!==key){generation++;pending.controller?.abort();pending=null;}return true;}
  if(pending?.key===key)return true;
  load(key);return true;
 }
 function close(){if(closed)return;closed=true;target=0;halt();cache.clear();try{master.disconnect();}catch(_){}}
 return Object.freeze({sync,close,status:()=>({score:active?TRACKS[active.key].title:'',mode:active?.key||desired||'',voices:(active?1:0)+outgoing.size,playing:target>0&&!!active,loading:!!pending})});
}
return Object.freeze({TRACKS,chooseScene,volume,createPlayer});
});
