/* TowerBound environmental Foley: five chapter soundscapes, no music.
 * Uses the game's existing AudioContext; no gameplay/save writes or timers.
 * The 19s MP3s contain an 18s periodic design with 0.5s guards; only the
 * 18s middle is looped. A tiny decoded boundary blend removes encoder seams.
 */
(function(w,f){const api=f();if(typeof module==="object"&&module.exports)module.exports=api;if(w)w.TowerboundTowerAmbience=api;})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const TRACKS=Object.freeze([
  Object.freeze({id:1,label:"Порог семи печатей",file:"threshold.mp3",sha256:"35553edc7bca25fd7de75362262786890c572b143b655e6934ac6fd1a5c9c066"}),
  Object.freeze({id:2,label:"Пепельные владения",file:"ash.mp3",sha256:"8cf663aebfd672914995fcf538f7ba0275d5edc6c452957f3be73d93dea7c048"}),
  Object.freeze({id:3,label:"Затонувший собор",file:"drowned.mp3",sha256:"f2186ef3a786b9d953dbcb375f5f5641e42db486a0d3a0d3883810a90c381ec9"}),
  Object.freeze({id:4,label:"Кузни расколотого неба",file:"forge.mp3",sha256:"dfd625f0bbe86b2f452abd7eba28a2952c490339eb0301a7d0aff277ae131547"}),
  Object.freeze({id:5,label:"Сердце бездны",file:"void.mp3",sha256:"4e02d0e797485754966f6fd9c2c10b8e4762d32cb3582cecf15439b8106793d9"})
 ]);
 const START=.5,END=18.5,FADE=.48,GAIN=.26;
 function clamp(v,lo=0,hi=1){v=Number(v);return Math.max(lo,Math.min(hi,Number.isFinite(v)?v:lo));}
 function trackFor(floor,screen){const v=Number(floor);if(!["map","battle"].includes(screen)||!Number.isFinite(v)||v<1)return null;return TRACKS[Math.min(4,Math.floor((Math.floor(v)-1)/50))];}
 function targetVolume(prefs,screen,voiceFactor){return prefs?.sound_enabled===false?0:GAIN*clamp(prefs?.volume_master??1)*clamp(prefs?.volume_effects??.8)*(screen==="battle"?.52:1)*clamp(voiceFactor??1);}
 function prepareBuffer(buffer){
  if(!buffer||buffer.numberOfChannels!==2||buffer.duration<END+.2)throw new Error("Ambience decode missing loop guards");
  const rate=buffer.sampleRate,start=Math.round(START*rate),end=Math.round(END*rate),fade=Math.round(.045*rate);
  for(let ch=0;ch<2;ch++){
   const a=buffer.getChannelData(ch);
   for(let i=0;i<fade;i++){const f=(i+1)/fade;const h=f*f*(3-2*f);const at=end-fade+i;a[at]=a[at]*(1-h)+a[start-fade+i]*h;}
  }
  return buffer;
 }
 function createPlayer(ctx,{fetcher=(...a)=>fetch(...a),clock=()=>Date.now()}={}){
  if(!ctx||typeof ctx.createGain!=="function")throw new TypeError("Existing AudioContext required");
  const master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
  let desired=null,active=null,outgoing=null,pending=null,generation=0,target=0,failed=null,screen="";
  const cache=new Map();
  function dispose(x,halt=true){if(!x||x.disposed)return;x.disposed=true;if(halt)try{x.source.stop();}catch(_){}try{x.source.disconnect();x.gain.disconnect();}catch(_){}if(outgoing===x)outgoing=null;if(active===x)active=null;}
  function abort(){generation++;if(pending){pending.controller?.abort();pending=null;}}
  function silent(){if(active||outgoing||pending)abort();dispose(active);dispose(outgoing);active=outgoing=null;const now=ctx.currentTime;master.gain.cancelScheduledValues(now);master.gain.setValueAtTime(0,now);}
  function setTarget(v,immediate=false){if(v===target&&!immediate)return;target=v;const t=ctx.currentTime,p=master.gain;if(immediate){p.cancelScheduledValues(t);p.setValueAtTime(v,t);}else{try{p.cancelAndHoldAtTime(t);}catch(_){const current=p.value;p.cancelScheduledValues(t);p.setValueAtTime(current,t);}p.setTargetAtTime(v,t,.10);}}
  function fadeQuiet(){desired=null;if(pending)abort();setTarget(0);if(!active)return;dispose(outgoing);const prev=active;active=null;outgoing=prev;const now=ctx.currentTime;try{const p=prev.gain.gain,val=p.value;p.cancelScheduledValues(now);p.setValueAtTime(val,now);p.linearRampToValueAtTime(0,now+.30);prev.source.stop(now+.325);}catch(_){dispose(prev);}}
  function get(id){const v=cache.get(id);if(v){cache.delete(id);cache.set(id,v);}return v;}
  function put(id,v){cache.delete(id);cache.set(id,v);while(cache.size>2)cache.delete(cache.keys().next().value);}
  function start(track,buffer,token){
   if(token!==generation||desired?.id!==track.id||target<=0||ctx.state!=="running")return;
   const now=ctx.currentTime,source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=buffer;source.loop=true;source.loopStart=START;source.loopEnd=END;
   gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(1,now+FADE);
   source.connect(gain);gain.connect(master);
   const item={id:track.id,source,gain,disposed:false};
   source.onended=()=>dispose(item,false);
   try{source.start(now,START);}catch(_){dispose(item);return;}
   // At most one active and one fading-out source, even on rapid chapter changes.
   if(active){
    dispose(outgoing);
    const prev=active;outgoing=prev;
    try{const p=prev.gain.gain;p.cancelScheduledValues(now);p.setValueAtTime(p.value,now);p.linearRampToValueAtTime(0,now+FADE);prev.source.stop(now+FADE+.025);}
    catch(_){dispose(prev);}
   }
   active=item;failed=null;
  }
  function load(track){
   abort();const token=generation,buf=get(track.id);
   if(buf){start(track,buf,token);return;}
   if(failed?.id===track.id&&clock()-failed.at<10000)return;
   const controller=typeof AbortController==="function"?new AbortController():null;
   const request={id:track.id,token,controller};pending=request;
   const url="./assets/audio/ambience/"+track.file+"?v=1&h="+track.sha256.slice(0,16);
   Promise.resolve().then(()=>fetcher(url,controller?{signal:controller.signal,credentials:"same-origin"}:{credentials:"same-origin"}))
    .then(r=>{if(!r?.ok)throw new Error("Ambience HTTP "+(r?.status??""));return r.arrayBuffer();})
    .then(bytes=>{if(token!==generation||desired?.id!==track.id)return null;return ctx.decodeAudioData(bytes);})
    .then(decoded=>{
     if(!decoded||token!==generation||desired?.id!==track.id||target<=0||ctx.state!=="running")return;
     const buffer=prepareBuffer(decoded);put(track.id,buffer);start(track,buffer,token);
    }).catch(err=>{if(token===generation&&err?.name!=="AbortError")failed={id:track.id,at:clock()};})
    .finally(()=>{if(pending===request)pending=null;});
  }
  function sync({floor,screen:nextScreen,prefs={},voiceFactor=1,hidden=false}={}){
   screen=nextScreen||"";
   const track=hidden?null:trackFor(floor,screen);
   const v=track?targetVolume(prefs,screen,voiceFactor):0;
   if(hidden||prefs?.sound_enabled===false||clamp(prefs?.volume_master??1)<=0||clamp(prefs?.volume_effects??.8)<=0||ctx.state!=="running"){desired=null;setTarget(0,true);silent();return;}
   if(!track||v<=0){fadeQuiet();return;}
   const changed=target!==v;setTarget(v);if(changed&&!active&&!pending&&master.gain.value===0)master.gain.setTargetAtTime(v,ctx.currentTime,.10);
   desired=track;
   if(active?.id===track.id){if(pending?.id!==track.id&&pending)abort();return;}
   if(pending?.id===track.id)return;
   // If a second scene arrives while a previous transition is decoding, the
   // old scene cannot become active: the generation token rejects stale work.
   if(failed?.id===track.id&&clock()-failed.at<10000){if(active?.id!==track.id)dispose(active);return;}
   load(track);
  }
  function stop(){desired=null;target=0;screen="";silent();cache.clear();failed=null;}
  function status(){return Object.freeze({chapter:active?.id??null,pending:pending?.id??null,desired:desired?.id??null,scene:screen,target,playing:!!active,sourceCount:Number(!!active)+Number(!!outgoing),cached:[...cache.keys()],loopStart:START,loopEnd:END});}
  return Object.freeze({sync,status,stop});
 }
 return Object.freeze({TRACKS,trackFor,targetVolume,createPlayer,prepareBuffer});
});
