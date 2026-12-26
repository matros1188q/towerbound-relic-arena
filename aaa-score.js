/* TowerBound original adaptive score. The existing game's Web Audio context
   owns the mixer; no network, samples, tracking, paid service or autoplay. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TowerboundAaaScore=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';
const themes=[
 {name:'Порог семи печатей',bpm:56,root:50,colour:0,steps:[0,3,7,10],roots:[0,-2,-5,-3,0,-5,-2,0],motif:[7,10,5,3,8,7,1,3]},
 {name:'Пепельные владения',bpm:63,root:48,colour:1,steps:[0,3,6,10],roots:[0,3,-2,-5,0,1,-2,-5],motif:[3,6,10,8,4,1,6,3]},
 {name:'Затонувший собор',bpm:49,root:53,colour:2,steps:[0,5,7,11],roots:[0,-5,2,-2,0,3,-5,-2],motif:[11,7,2,9,4,5,0,7]},
 {name:'Кузни расколотого неба',bpm:66,root:47,colour:3,steps:[0,2,7,9],roots:[0,-3,4,2,0,-5,2,-2],motif:[2,7,9,4,6,2,11,7]},
 {name:'Сердце бездны',bpm:53,root:49,colour:4,steps:[0,3,7,11],roots:[0,1,-4,-1,0,3,-4,-1],motif:[11,8,3,6,10,4,1,7]}
];
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,Number.isFinite(Number(n))?Number(n):lo));
function chapterForFloor(floor){return Math.max(1,Math.min(5,Math.ceil(clamp(floor,1,250)/50)));}
function scoreFor(chapter,mode){
 const c=themes[Math.max(0,Math.min(4,Math.trunc(Number(chapter)||1)-1))],m=['explore','battle','boss'].includes(mode)?mode:'explore';
 const intense=m!=='explore';
 return Object.freeze({name:c.name,colour:c.colour,root:c.root,mode:m,bpm:c.bpm+(m==='boss'?32:intense?19:0),bars:c.roots.map((v,i)=>c.steps.map((n,j)=>c.root+v+n+(j===3&&i%2===1?-12:0))),motif:intense?c.motif.map((v,i)=>v+(i%3===0?12:0)):c.motif.slice(),pulse:m==='boss'?3:intense?2:0});
}
function planBar(score,ordinal){
 const i=((Math.trunc(Number(ordinal)||0)%8)+8)%8,beat=60/score.bpm,d=beat*4,chord=score.bars[i],events=[];
 const add=(kind,note,at,duration,velocity)=>events.push({kind,note,at,duration,velocity});
 for(let j=0;j<chord.length;j++)add('pad',chord[j]+(j===0?-12:0),j*.045,d+.24,.055*(j===0?1.15:1));
 add('bass',chord[0]-12,0,beat*(score.pulse?1.5:3.85),.11);
 const melody=score.motif[i];add('motif',score.root+12+melody,beat*.45,beat*1.65,.084);
 add('motif',score.root+12+score.motif[(i+3)%8],beat*2.35,beat*1.22,.056);
 if(score.pulse)for(let k=0;k<score.pulse+1;k++)add('pulse',chord[(k+i)%3]-12,beat*(k*4/(score.pulse+1)),beat*.27,.10);
 return events;
}
function volume(p){return p?.music_enabled===false?0:clamp(p?.volume_master??1,0,1)*clamp(p?.volume_music??.7,0,1);}
const FX=Object.freeze({
 card:[["triangle",1850,820,.045,.052],["sine",530,310,.105,.032]],
 physical:[["triangle",180,38,.14,.12],["sine",83,42,.16,.082]],
 hit:[["triangle",185,44,.12,.1],["sine",91,36,.12,.07]],
 crit:[["triangle",1280,270,.105,.077],["sine",215,54,.22,.11]],
 hurt:[["triangle",142,37,.16,.096],["sine",59,45,.13,.06]],
 fire:[["triangle",410,87,.24,.062],["sawtooth",120,36,.19,.031]],
 ice:[["sine",1975,1320,.21,.067],["triangle",988,1480,.14,.035]],
 water:[["sine",347,680,.19,.06],["sine",781,421,.24,.042]],
 earth:[["triangle",98,31,.27,.12],["sine",64,30,.29,.078]],
 poison:[["sine",420,220,.25,.07],["triangle",650,310,.13,.031]],
 dark:[["sine",147,38,.35,.075],["triangle",261,111,.2,.043]],
 light:[["sine",660,990,.25,.075],["sine",1109,1397,.22,.038]],
 lightning:[["triangle",1740,220,.07,.07],["sine",138,52,.16,.082]],
 arcane:[["triangle",742,1108,.21,.05],["sine",552,830,.24,.05]],
 bleed:[["triangle",372,160,.12,.071],["sine",137,64,.18,.063]],
 block:[["triangle",440,155,.17,.073],["sine",103,72,.19,.071]],
 heal:[["sine",440,660,.25,.068],["sine",660,990,.28,.05]],
 loot:[["triangle",493,587,.18,.043],["sine",740,988,.29,.06],["sine",988,1175,.31,.05]],
 level:[["triangle",440,440,.17,.047],["sine",587,587,.20,.05],["sine",740,880,.33,.06]],
 endturn:[["triangle",232,58,.15,.07],["sine",116,48,.26,.055]]
});
function effectFor(kind){return (FX[kind]||[]).map((spec,i)=>({spec:spec.slice(),delay:i*(kind==="loot"||kind==="level"?.11:.024)}));}
const hz=n=>440*Math.pow(2,(n-69)/12);
function voice(ctx,dest,event,when,col,finished){
 const source=ctx.createOscillator(),amp=ctx.createGain(),filter=ctx.createBiquadFilter();const t=when+event.at,end=t+event.duration;
 source.type=event.kind==='motif'?(col===2?'sine':'triangle'):event.kind==='pad'?(col===1?'triangle':'sine'):event.kind==='pulse'?'triangle':'sine';
 source.frequency.value=hz(event.note);if(event.kind==='pulse')source.frequency.setTargetAtTime(hz(event.note-5),t,.045);
 if(event.kind==='pad')source.detune.value=(event.note%2?3:-3)+col*.7;
 filter.type='lowpass';filter.frequency.value=event.kind==='motif'?1800+col*290:event.kind==='pulse'?880:540+col*75;filter.Q.value=.55;
 const a=event.kind==='pad'?.36:event.kind==='motif'?.028:.014;
 amp.gain.setValueAtTime(.0001,t);amp.gain.linearRampToValueAtTime(event.velocity,t+Math.min(a,event.duration*.3));amp.gain.exponentialRampToValueAtTime(.0001,end);
 source.connect(filter);filter.connect(amp);amp.connect(dest);
 let cleared=false;
 const cleanup=()=>{if(cleared)return;cleared=true;try{source.disconnect();filter.disconnect();amp.disconnect();}catch(_){}finished?.(stop);};
 const stop=()=>{if(cleared)return;try{source.stop();}catch(_){}cleanup();};
 source.onended=cleanup;source.start(t);source.stop(end+.03);return stop;
}
function createPlayer(ctx,{timer=setTimeout,clear=clearTimeout}={}){
 const master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
 let scene=null,step=0,next=0,t=null,active=new Set(),target=0,stopped=false;
 function halt(){if(t!==null){clear(t);t=null;}for(const stop of [...active])stop();active.clear();next=0;}
 function pump(){
  t=null;if(stopped||!scene||target<=0)return;const now=ctx.currentTime;
  if(ctx.state==='running'){
   if(next<now+.022)next=now+.06;
   while(next<=now+.30){
    const events=planBar(scene,step++),start=next;next+=60/scene.bpm*4;
    for(const ev of events){while(active.size>=24)active.values().next().value();const stop=voice(ctx,master,ev,start,scene.colour,s=>active.delete(s));active.add(stop);}
   }
  }
  t=timer(pump,125);
 }
 function sync({floor=1,mode='explore',prefs={},hidden=false}={}){
  if(stopped)return false;
  const desired=scoreFor(chapterForFloor(floor),mode),key=desired.name+'|'+desired.mode;
  const gain=hidden?0:volume(prefs)*.44;
  const old=target;target=gain;
  if(!scene||scene.name+'|'+scene.mode!==key){halt();scene=desired;step=0;}
  const now=ctx.currentTime;master.gain.cancelScheduledValues(now);
  if(gain<=0){master.gain.setValueAtTime(0,now);halt();}
  else{master.gain.setTargetAtTime(gain,now,.16);if(t===null)pump();}
  return old!==gain||!!scene;
 }
 function close(){if(stopped)return;stopped=true;halt();try{master.disconnect();}catch(_){}}
 return Object.freeze({sync,close,status:()=>({score:scene?.name||'',mode:scene?.mode||'',voices:active.size,playing:target>0})});
}
// Offline context preview renders the exact same authored events and instruments
// as the player. This is intentionally separate from the live audio clock.
function renderOffline(ctx,chapter,mode,bars=4){const score=scoreFor(chapter,mode),master=ctx.createGain();master.gain.value=.44;master.connect(ctx.destination);const len=60/score.bpm*4;for(let i=0;i<bars;i++)for(const ev of planBar(score,i))voice(ctx,master,ev,.045+i*len,score.colour);return ctx.startRendering();}
return Object.freeze({chapterForFloor,scoreFor,planBar,volume,effectFor,createPlayer,renderOffline});
});
