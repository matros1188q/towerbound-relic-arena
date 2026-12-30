/* TowerBound gameplay foley v1 — original deterministic source-filter and
 modal/physical synthesis. No samples, recordings, external services or copied music.
 Runtime PCM assets are rendered once, lazily, then reused. Not actor recordings. */
(function(w){"use strict";
const SR=24000,P=Math.PI*2;
const classes={
 assassin:{seed:26,body:0.68,metal:0.36,cloth:.90,bodyHz:87,pitch:122,form:[570,1320,2670],length:.31},
 bishop:{seed:37,body:.7,metal:.54,cloth:.64,bodyHz:105,pitch:115,form:[680,1220,2440],length:.38},
 dragonkin:{seed:41,body:.95,metal:.62,cloth:.20,bodyHz:72,pitch:102,form:[590,1030,2240],length:.41},
 destroyer:{seed:53,body:1.05,metal:.95,cloth:.17,bodyHz:69,pitch:101,form:[495,1080,2150],length:.36},
 elemental:{seed:61,body:.48,metal:.21,cloth:.78,bodyHz:111,pitch:142,form:[740,1550,2700],length:.32},
 duelist:{seed:79,body:.65,metal:.80,cloth:.48,bodyHz:99,pitch:139,form:[670,1450,2530],length:.29},
 shaman:{seed:97,body:.85,metal:.13,cloth:.65,bodyHz:78,pitch:114,form:[630,1170,2420],length:.40}
};
const cues={click:[.115,101,.40],card:[.33,102,.51],victory:[1.52,103,.73],defeat:[1.34,104,.68],"refine-success":[.96,105,.71],"refine-failure":[.73,106,.69],legendary:[1.34,107,.69],block:[.32,108,.56],heal:[.65,109,.45],loot:[.52,110,.48],level:[.88,111,.60],endturn:[.24,112,.49],draw:[.19,113,.38],deny:[.13,114,.35],"boss-phase":[.88,115,.60]};
const catalogue={};
for(const [id,[seconds,seed,peak]] of Object.entries(cues))catalogue[id]=Object.freeze({seconds,seed,peak,design:"original layered Foley"});
for(const [classId,c] of Object.entries(classes))for(const gender of ["male","female"]){let female=gender==="female";catalogue["hurt-"+classId+"-"+gender]=Object.freeze({seconds:c.length+(female?-.025:.015)+.105,seed:c.seed+(female?300:200),peak:.60,classId,gender,design:"original nonverbal vocal-like breath + class material impact"});}
// All extra banks contain immutable pre-rendered original PCM. Reject duplicate or malformed keys instead of replacing existing cues.
for(const [id,m] of Object.entries(w.TowerboundExtraSfx||{})){if(Object.hasOwn(catalogue,id)||!/^[a-z0-9-]+$/.test(id)||!Number.isFinite(m?.seconds)||m.seconds<=0||m.seconds>4||!Number.isFinite(m?.peak)||m.peak<=0||m.peak>1||typeof w.TowerboundGameplayPcm?.[id]!=="string")continue;catalogue[id]=Object.freeze({...m,external:true});}
// Only later boss entrances may be unloaded. Keep their exact original metadata
// in the immutable catalogue; their PCM remains in the unchanged bank files.
for(const [id,m] of Object.entries(w.TowerboundBossAudioBanks?.manifest||{})){if(Object.hasOwn(catalogue,id))continue;catalogue[id]=Object.freeze({seconds:m.seconds,peak:m.peak,design:m.design,external:true});}
const manifest=Object.freeze(catalogue);
function random(seed){let x=seed>>>0;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return ((x>>>0)/4294967296)*2-1;};}
function env(t,a,d){return t<0?0:Math.min(t/a,1)*Math.exp(-t/d);}
function smooth(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);}
function resonator(freq,width){let r=Math.exp(-Math.PI*width/SR),b=2*r*Math.cos(P*freq/SR),c=-r*r,y=0,z=0;return x=>{let v=(1-r)*x+b*y+c*z;z=y;y=v;return v};}
function metallic(t,notes,attack=.002,dec=.08){if(t<0)return 0;let y=0;for(let i=0;i<notes.length;i++)y+=Math.sin(P*notes[i]*t+(i+1)*.177)*env(t,attack,dec/(1+i*.36))/(1+i*.55);return y;}
function bell(t,hz,dec=.18){return metallic(t,[hz,hz*2.013,hz*2.84,hz*4.11],.007,dec);}
function render(id){
 const m=manifest[id];if(!m)return null;if(m.external)return decoded(id);
 const n=Math.round(m.seconds*SR),l=new Float32Array(n),r=new Float32Array(n),rng=random(m.seed);
 let low=0,mid=0,slow=0,previous=0,phase=0,rawPeak=0,body=null,forms=null,breathFreq=0,startVoice=0;
 if(m.classId){body=classes[m.classId];let female=m.gender==="female";startVoice=.032+(body.seed%7)*.003;breathFreq=body.pitch*(female?1.66:1);forms=body.form.map((f,i)=>resonator(f*(female?1.20:1),[180,250,460][i]));}
 for(let i=0;i<n;i++){
  const t=i/SR,noise=rng();low+=.053*(noise-low);mid+=.30*(noise-mid);slow+=.011*(noise-slow);const grit=mid-low,air=noise-mid;let v=0,side=0;
  if(body){const female=m.gender==="female",x=t-startVoice,dur=body.length-(female?.025:0);
   // Initial muffled impact, cloth friction and class-specific metal/wood/arcana transients.
   const hit=env(t,.003,.039)*(.53*Math.sin(P*(body.bodyHz*t+1.15*(1-Math.exp(-t/.016))))+1.25*low);
   const fabric=grit*(env(t-.008,.005,.044)+.48*env(t-.06,.011,.036))*body.cloth;
   const metal=metallic(t-.005,[890+body.seed*6,1840+body.seed*9,2920+body.seed*12],.0017,.044)*body.metal;
   let signature=0;
   if(m.classId==="dragonkin")signature=(low*.84+Math.sin(P*53*t)*.08)*env(t-.013,.012,.09);
   if(m.classId==="elemental")signature=bell(t-.04,659,.082)*.26+air*.18*env(t-.018,.008,.06);
   if(m.classId==="bishop")signature=bell(t-.023,436,.072)*.18;
   if(m.classId==="shaman")signature=metallic(t-.035,[353,769,1214],.004,.04)*.28;
   // Nonverbal short breath/grunt. Irregular glottal pulses drive damped
   // vocal-tract resonators; no spoken letter, no trained voice, no pitch shift.
   const shape=smooth(x/.021)*smooth((dur-x)/.065)*Math.exp(-Math.max(0,x)/(dur*.56));
   const drift=1.0+.12*Math.sin(P*(3.3+body.seed/47)*t)+.026*Math.sin(P*29.7*t)+.020*noise;
   phase=(phase+Math.max(35,breathFreq*drift*(1-.18*Math.max(0,x)/dur))/SR)%1;
   let pulse=(Math.exp(-Math.pow((phase-.16)*9,2))-.20)*(.47+.25*noise);
   const excitation=(pulse*.75+noise*.42+grit*.18)*shape;
   const throat=(forms[0](excitation)*.56+forms[1](excitation)*.38+forms[2](excitation)*.13)*2.1;
   const outbreath=grit*shape*.16+air*env(x-.07,.023,.075)*.045;
   v=hit*body.body*.72+fabric*.34+metal*.22+signature+throat*.86+outbreath;
   side=fabric*.035+metal*.04+signature*.04;
  }else if(id==="click"){
   v=metallic(t,[1430,2190,3640],.0015,.028)*.35+grit*env(t,.0013,.012)*.56+low*env(t-.014,.002,.025)*.52;
  }else if(id==="card"||id==="draw"){
   const play=id==="card",flick=(air*.42+grit*.81)*env(t,.018,play?.084:.046)*(0.65+.35*Math.sin(P*8*t));
   const page=metallic(t-(play?.115:.078),[680,1240,2120],.003,.04)*.27;
   v=flick+page+low*env(t-.07,.007,.055)*.62+grit*env(t-.095,.008,.04)*.32;side=flick*.12*Math.sin(P*2*t);
  }else if(id==="block"){
   v=metallic(t,[367,912,1744,2890],.0025,.107)*.38+low*env(t,.002,.047)*1.2+grit*env(t,.003,.026)*.40;side=air*env(t,.005,.04)*.06;
  }else if(id==="endturn"){
   v=Math.sin(P*(103*t+1.5*(1-Math.exp(-t/.028))))*env(t,.004,.079)*.42+metallic(t-.033,[420,819,1680],.003,.048)*.22+low*env(t,.004,.052)*.68;
  }else if(id==="deny"){
   v=metallic(t,[242,397,551],.004,.039)*.40+low*env(t,.002,.045)*.55+grit*env(t,.002,.019)*.24;
  }else if(id==="refine-success"||id==="refine-failure"){
   const impact=low*env(t,.002,.038)*1.2+metallic(t,[633,1391,2517,4109],.002,.087)*.44;
   const second=low*env(t-.083,.003,.07)*.85+metallic(t-.082,[432,927,1873],.002,.048)*.25;
   if(id==="refine-success"){
    v=impact+second+bell(t-.105,660,.19)*.40+bell(t-.203,990,.19)*.35+bell(t-.312,1320,.21)*.28+air*env(t-.1,.03,.13)*.14;side=bell(t-.203,990,.17)*.055;
   } else {
    v=impact+second+metallic(t-.115,[336,724,1841,3057],.002,.17)*.30+grit*env(t-.123,.003,.118)*.80+low*env(t-.225,.009,.083)*.62;side=air*env(t-.122,.01,.095)*.10;
   }
  }else if(id==="victory"||id==="defeat"){
   // Short original cinematic earcons, not soundtrack or musical quotation.
   const win=id==="victory",root=win?196:146.83,d=.31;
   const brass=(f,x,a)=>x<0?0:(Math.sin(P*f*x)*.76+Math.sin(P*f*2*x)*.15+Math.sin(P*f*3.007*x)*.08)*env(x,.055,a);
   v=low*env(t,.014,.15)*.85+metallic(t,[root,root*2.48,root*5.03],.008,.14)*.29;
   v+=brass(root*2,t,d)*.33+brass(root*(win?3:2.666),t-.142,.42)*.27+brass(root*(win?4:1.414),t-.29,.46)*.24;
   v+=bell(t-.15,root*(win?4:2.828),.28)*.27+bell(t-.38,root*(win?6:1.5),.31)*.17;
   if(!win)v+=Math.sin(P*(68*t+1.5*(1-Math.exp(-t/.1))))*env(t-.19,.06,.24)*.29;
   side=bell(t-.19,root*(win?5:3.721),.27)*.064;
  }else if(["legendary","level","loot","heal"].includes(id)){
   const hz=id==="legendary"?415.30:id==="level"?523.25:id==="heal"?392:587.33;
   v=bell(t,hz,.12)*.36+bell(t-.065,hz*1.50,.19)*.34+bell(t-.135,hz*2,.24)*.30+grit*env(t,.009,.055)*.08;
   if(id==="legendary"||id==="level")v+=bell(t-.245,hz*2.5,.30)*.22+low*env(t,.024,.20)*.4;
   if(id==="legendary")v+=bell(t-.39,hz*3,.40)*.20+metallic(t,[182,492,1224],.014,.27)*.27;
   side=bell(t-.105,hz*2.02,.18)*.06;
  }else if(id==="boss-phase"){
   v=Math.sin(P*(45*t+1.25*(1-Math.exp(-t/.09))))*env(t,.025,.28)*.56+low*env(t,.01,.19)*.8+metallic(t-.09,[99,347,728,1810],.012,.21)*.29+grit*env(t-.04,.022,.22)*.42;
  }
  // Tiny stereo room reflections; no long reverb in crowded mobile fights.
  let a=v+side,b=v-side;
  const lag=Math.round(SR*.020);if(i>=lag){a+=r[i-lag]*.045;b+=l[i-lag]*.04}
  const fade=smooth(t/.003)*smooth((m.seconds-t)/.021);a=Math.tanh(a*1.7)*fade;b=Math.tanh(b*1.7)*fade;
  l[i]=a;r[i]=b;rawPeak=Math.max(rawPeak,Math.abs(a),Math.abs(b));
 }
 if(rawPeak>0){const target=m.peak/rawPeak;for(let i=0;i<n;i++){l[i]*=target;r[i]*=target;}}
 return [l,r];
}
function resolve(kind,hero){if(kind==="hurt"){const key="hurt-"+hero?.classId+"-"+(hero?.gender==="female"?"female":"male");return manifest[key]?key:null}return manifest[kind]?kind:null;}
const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const muLookup=Float32Array.from({length:256},(_,q)=>{const y=q/127.5-1;return Math.sign(y)*Math.expm1(Math.abs(y)*Math.log(256))/255;});
function decoded(id){
 const m=manifest[id];if(!m)return null;const encoded=w.TowerboundGameplayPcm?.[id];if(typeof encoded!=="string")return m.external?null:render(id);
 const n=Math.round(manifest[id].seconds*SR),l=new Float32Array(n),r=new Float32Array(n);
 const lookup=new Int16Array(128);lookup.fill(-1);for(let i=0;i<64;i++)lookup[alphabet.charCodeAt(i)]=i;
 let offset=0,bits=0,acc=0;
 for(let i=0;i<encoded.length&&offset<n*2;i++){const value=lookup[encoded.charCodeAt(i)];if(value<0)break;acc=(acc<<6)|value;bits+=6;if(bits>=8){bits-=8;const sample=muLookup[(acc>>>bits)&255];if(offset%2===0)l[offset>>1]=sample;else r[offset>>1]=sample;offset++;}}
 if(offset!==2*n)return m.external?null:render(id);
 return [l,r];
}
const contexts=new WeakMap(),limits={click:.052,card:.045,hurt:.20,victory:1.1,defeat:1.1,"refine-success":.13,"refine-failure":.13,"attack":.095,"enemy-hurt":.16,"enemy-death":.16,"boss-intro":.6,heartbeat:.9,timer:.65,rarity:.24};
function audioGroup(kind){if(kind.startsWith("attack-"))return "attack";if(kind.startsWith("enemy-hurt-"))return "enemy-hurt";if(kind.startsWith("enemy-death-"))return "enemy-death";if(kind.startsWith("boss-intro-"))return "boss-intro";if(kind==="heartbeat-low")return "heartbeat";if(kind==="timer-tick")return "timer";if(kind.startsWith("rarity-"))return "rarity";return kind;}
// A combat-specific mix, not another sound bank. Peaks use the actual
// decoded samples; a conservative sum-of-peaks budget avoids clipping the
// SFX bus at full volume even when six or more enemies resolve together.
const fightMix=Object.freeze({
 attack:[25,.25,.10],impact:[65,.38,.09],crit:[100,.58,.13],block:[90,.48,.12],guard:[35,.26,.12],
 parry:[100,.50,.13],miss:[85,.36,.15],hurt:[67,.39,.18],
 "enemy-hurt":[15,.15,.20],"enemy-death":[52,.24,.22],"boss-intro":[92,.36,.60],
 "boss-phase":[95,.44,.40],heal:[55,.30,.15],heartbeat:[5,.13,.95],
 status:[12,.18,.11],card:[10,.22,.075],click:[5,.18,.07],draw:[7,.16,.12],deny:[35,.24,.12],endturn:[25,.25,.12]
});
const impactIds=new Set(["physical","fire","ice","water","earth","dark","light","lightning","arcane"]);
const statusIds=new Set(["poison","bleed","burn","freeze","weak","vulnerable","stun"]);
function fightGroup(kind,role){const group=audioGroup(kind);return role==="guard"&&group==="block"?"guard":role==="impact"&&group!=="crit"?"impact":impactIds.has(group)?"impact":statusIds.has(group)?"status":Object.hasOwn(fightMix,group)?group:null;}
const legacyScale={click:.29,card:.36,hurt:.47,victory:.43,defeat:.43,"refine-success":.42,"refine-failure":.39,legendary:.40,attack:.34,"enemy-hurt":.28,"enemy-death":.36,"boss-intro":.38,heartbeat:.19,timer:.24,rarity:.33,crit:.40,miss:.31,parry:.37,poison:.28,bleed:.28,burn:.28,freeze:.28,weak:.25,vulnerable:.25,stun:.3};
function slot(ctx){let s=contexts.get(ctx);if(!s){s={buffers:new Map(),active:new Set(),retiring:new Set(),last:new Map(),fightLast:new Map(),scope:null,voiceBusy:null};contexts.set(ctx,s);}return s;}
function scopeFor(s,scope){
 if(s.scope===scope)return;
 for(const entry of [...s.active,...s.retiring])if(entry.combat)entry.dispose();
 s.fightLast.clear();s.scope=scope;
}
function voiceFactor(entry,voiceBusy){return !voiceBusy?1:entry.combat?(entry.priority>=65?.34:.22):.34;}
function play(context,destination,kind,{hero,voiceBusy=false,hidden=false,combatScope=null,role=null}={}){
 let id=resolve(kind,hero);if(!id)return false;
 // Recognized cue consumes the request, even if muted/suspended; do not
 // substitute the old oscillator while Safari awaits an explicit interaction.
 if(!context||context.state!=="running"||hidden||!destination)return true;
 // A not-yet-loaded late boss still has an immediate, original generic entrance.
 // Request its exact bank for subsequent encounters; never queue a stale cue.
 const lazy=w.TowerboundBossAudioBanks;
 if(lazy?.manifest[id]&&!lazy.ready(id)){lazy.request(id,{urgent:true});id="boss-intro-generic";}

 const state=slot(context),now=context.currentTime,group=audioGroup(kind),fg=combatScope?fightGroup(kind,role):null;
 scopeFor(state,combatScope);
 const combat=!!fg,last=combat?state.fightLast:state.last,slotId=fg||group;
 const [priority,base,cooldown]=combat?fightMix[fg]:[0,legacyScale[group]??.33,limits[group]??.072];
 if(now-(last.get(slotId)??-Infinity)<cooldown)return true;
 if(fg==="impact"&&now-(state.fightLast.get("crit")??-Infinity)<.13)return true;
 try{
  let cached=state.buffers.get(id);
  if(!cached){let pcm=decoded(id);if(!pcm)return true;const buffer=context.createBuffer(2,pcm[0].length,SR);let peak=0;for(let i=0;i<pcm[0].length;i++)peak=Math.max(peak,Math.abs(pcm[0][i]),Math.abs(pcm[1][i]));buffer.copyToChannel(pcm[0],0);buffer.copyToChannel(pcm[1],1);cached={buffer,peak:Math.min(1,peak*1.04)};}else state.buffers.delete(id);state.buffers.set(id,cached);while(state.buffers.size>48)state.buffers.delete(state.buffers.keys().next().value);
  let start=now;
  if(combat){
   for(const entry of state.retiring)start=Math.max(start,entry.retireAt||now);
   const budget=.76,weight=cached.peak*base;
   const fighting=()=>[...state.active].filter(x=>x.combat);
   const retire=entry=>{entry.fade(now);start=Math.max(start,now+.008);};
   // A later critical in the same multi-target action replaces a weaker
   // contact rather than stacking a second full-strength transient.
   if(fg==="crit")for(const entry of fighting())if(entry.group==="impact"&&now-entry.started<.13)retire(entry);
   for(;;){
    const voices=fighting(),used=[...state.active].reduce((sum,x)=>sum+x.weight,0);
    if(voices.length<4&&used+weight<=budget)break;
    const victim=[...state.active].filter(x=>x.priority<priority).sort((a,b)=>a.priority-b.priority||a.started-b.started)[0];
    if(!victim)return true;retire(victim);
   }
  }else if(!combatScope){while(state.active.size>=5)state.active.values().next().value.dispose();}
  else { // UI/reward earcons do not steal the foreground combat contact.
   const ordinary=[...state.active].filter(x=>!x.combat);
   while(ordinary.length>=2)ordinary.shift().dispose();
   if([...state.active].reduce((sum,x)=>sum+x.weight,0)+cached.peak*base>.76)return true;
  }
  const source=context.createBufferSource(),gain=context.createGain();source.buffer=cached.buffer;
  let ended=false,entry={gain,base,id,combat,group:slotId,priority,weight:cached.peak*base,started:start,dispose(){if(ended)return;ended=true;state.active.delete(entry);state.retiring.delete(entry);try{source.onended=null;source.stop();}catch(_){}try{source.disconnect();gain.disconnect();}catch(_){}},fade(at){
   if(ended||state.retiring.has(entry))return;state.active.delete(entry);state.retiring.add(entry);entry.retireAt=at+.008;
   try{gain.gain.cancelScheduledValues(at);gain.gain.setTargetAtTime(0,at,.0013);source.stop(at+.008);}catch(_){entry.dispose();}
  }};
  // Bound fades at a scene change / mute, even if a browser delays onended.
  while(state.retiring.size>=4)state.retiring.values().next().value.dispose();
  gain.gain.setValueAtTime(base*voiceFactor(entry,voiceBusy),now);
  source.connect(gain);gain.connect(destination);
  state.active.add(entry);source.onended=entry.dispose;source.start(start);last.set(slotId,now);return true;
 }catch(_){return true;}
}
function sync(ctx,{muted=false,voiceBusy=false,combatScope}={}){
 const s=contexts.get(ctx);if(!s)return;
 if(combatScope!==undefined)scopeFor(s,combatScope);
 if(muted){for(const item of [...s.active,...s.retiring])item.dispose();s.last.clear();s.fightLast.clear();s.voiceBusy=null;return;}
 if(s.voiceBusy===voiceBusy)return;s.voiceBusy=voiceBusy;
 for(const item of [...s.active]){
  try{const now=ctx.currentTime;item.gain.gain.cancelScheduledValues(now);item.gain.gain.setTargetAtTime(item.base*voiceFactor(item,voiceBusy),now,item.combat?.012:.018);}catch(_){}
 }
}
function status(ctx){const s=contexts.get(ctx);return {active:s?.active.size||0,cached:s?.buffers.size||0,combatActive:[...(s?.active||[])].filter(x=>x.combat).length,retiring:s?.retiring.size||0,combatPeakBudget:[...(s?.active||[])].filter(x=>x.combat).reduce((sum,x)=>sum+x.weight,0)};}
w.TowerboundGameplaySfx=Object.freeze({sampleRate:SR,manifest,render,decoded,resolve,play,sync,status});
})(typeof window!=="undefined"?window:globalThis);
