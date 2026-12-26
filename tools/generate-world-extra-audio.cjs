/* TowerBound world/item foley — original mathematical synthesis.
 * No samples, recordings, external services, or musical references.
 * Run: node generate.cjs [output-dir]
 */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const SR=24000,P=Math.PI*2;
const specs={
 'portal-open':[1.16,.63,401,'Runic gate: turbulent rising void wind, resonant stone and uncoupling metallic latch'],
 'portal-seal':[.86,.57,402,'Runic seal: collapsing spectral wind, heavy sealed-stone lock and dying crystal particles'],
 'cache-open':[.66,.47,403,'Wooden cache latch, hinge scrape, lid release and small metal catch'],
 'secret-door':[1.04,.54,404,'Hidden stone slab: subterranean rumble, granular friction and final deep stone stop'],
 'equip':[.34,.40,405,'Armor harness: leather and cloth motion, buckle settling and metal plate latch'],
 'unequip':[.31,.37,406,'Buckle opening, leather pull, padded cloth release — distinct from equip'],
 'inventory-move':[.21,.34,407,'Object placement: leather/wood slide followed by a soft pouch landing'],
 'socket-insert':[.46,.46,408,'Gem socket: glass edge scrape, crisp gem click and short crystalline resonance'],
 'forge':[.84,.56,409,'Forging: two offset physical anvil strikes, hammer body thud and decay of steel modes'],
 'enhance':[.71,.53,410,'Enhancement: compressed crystal energy, granular release and bright aperiodic resonance'],
 'rarity-common':[.23,.33,411,'Common loot: small weighted coin-like object landing in padded leather'],
 'rarity-rare':[.40,.43,412,'Rare loot: silver metal strike with two broad, irregular physical ringing modes'],
 'rarity-epic':[.71,.55,413,'Epic loot: multifaceted glass scatter, layered shimmer and one strong resonant impact'],
 'rarity-godlike':[1.09,.67,414,'Godlike loot: monumental bass impact, powerful wide inharmonic light texture and long glittering tail'],
 'heartbeat-low':[.62,.38,415,'Urgent heartbeat: restrained organic double thump, audible chest harmonics, no tonal beep'],
 'timer-tick':[.145,.30,416,'Last-seconds timer: tiny dry sprung escapement and wooden click, not a notification chime'],
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
function random(seed){let s=seed|0;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return ((s>>>0)/4294967296)*2-1;}}
function env(t,attack,decay){return t<0?0:smooth(t/attack)*Math.exp(-t/decay);}
function window(t,attack,release,duration){return t<0||t>=duration?0:smooth(t/attack)*smooth((duration-t)/release);}
function modes(t,freqs,amplitudes,decay=.10,attack=.002){if(t<0)return 0;let z=0;for(let i=0;i<freqs.length;i++)z+=Math.sin(P*freqs[i]*t+(i+1)*.269)*env(t,attack,decay/(1+i*.36))*(amplitudes?.[i]??1/(1+i*.7));return z;}
function metallic(t,f,decay=.10){return modes(t,[f,f*1.487,f*2.311,f*3.711,f*5.137],[.60,.31,.19,.12,.06],decay);}
function crystal(t,f,decay=.18){return modes(t,[f,f*1.791,f*2.517,f*3.419],[.5,.39,.2,.08],decay,.003);}
function thud(t,body=115,decay=.035){return t<0?0:(Math.sin(P*(body*t+1.6*(1-Math.exp(-t/.016))))*.77+Math.sin(P*(body*1.58*t+.21))*.23)*env(t,.003,decay);}
function wood(t,f=240){return modes(t,[f,f*1.781,f*2.17,f*3.54],[.7,.26,.18,.1],.035,.0016);}
function render(id){const [seconds,peak,seed]=specs[id],n=Math.round(seconds*SR),l=new Float32Array(n),r=new Float32Array(n),rng=random(seed);let lo=0,lo2=0,mid=0,hiLP=0,slow=0,sweep=0,sweepR=0,prevNoise=0,lastL=0,lastR=0,phase=0,phase2=0,phase3=0,rawPeak=0;const grains=Array.from({length:18},(_,i)=>({time:.08+i*.039+(rng()+1)*.012,f:810+(rng()+1)*1020,amp:.08+(rng()+1)*.07}));
 for(let i=0;i<n;i++){
  const t=i/SR,u=t/seconds,noise=rng();lo+=.020*(noise-lo);lo2+=.0055*(noise-lo2);mid+=.19*(noise-mid);hiLP+=.69*(noise-hiLP);slow+=.0015*(noise-slow);const grit=mid-lo,air=hiLP-mid,bright=noise-hiLP,rumble=lo-lo2;let v=0,side=0;
  if(id==='portal-open'||id==='portal-seal'){
   const open=id==='portal-open';const shape=open?window(t,.30,.22,seconds-.04):window(t,.025,.27,seconds-.09);
   const f=open?74+128*Math.pow(u,1.7):154-91*Math.pow(u,.74);phase+=P*f/SR;phase2+=P*(f*1.617+18*Math.sin(P*5.1*t))/SR;phase3+=P*(f*2.33+23*Math.sin(P*3.8*t))/SR;
   const a=open?.032+.135*u:.18-.142*u;sweep+=a*(noise-sweep);sweepR+=a*(rng()-sweepR);
   const wind=(sweep-lo2)*shape*(1+.25*Math.sin(P*(4.7*t+1.1*u*u)));
   const core=(Math.sin(phase)*.31+Math.sin(phase2+slow*4)*.16+Math.sin(phase3)*.10)*shape;
   v=wind*1.35+core+rumble*shape*1.6+air*shape*.15;
   if(open){v+=thud(t-.015,89,.09)*.37+metallic(t-.21,297,.13)*.24+metallic(t-.64,665,.16)*.27+crystal(t-.78,922,.12)*.17;}
   else{v+=metallic(t-.09,547,.13)*.28+thud(t-.38,86,.07)*.85+wood(t-.38,166)*.36+crystal(t-.43,413,.10)*.18+grit*env(t-.39,.007,.08)*.43;}
   side=(wind-sweepR*shape*.42)*.12+air*shape*.065;
  }else if(id==='cache-open'){
   const lid=window(t-.085,.04,.12,.39);const creakF=181+91*Math.sin(P*1.51*t)+30*Math.sin(P*8.2*t);phase+=P*creakF/SR;
   const creak=(Math.sin(phase+mid*1.8)*.16+Math.sin(phase*2.43)*.07)*lid*(.72+.28*Math.sin(P*11*t));
   v=metallic(t,.0+1120,.042)*.33+wood(t-.018,277)*.34+grit*(env(t-.03,.01,.04)+lid*.8)*.62+creak+thud(t-.36,133,.035)*.52+metallic(t-.42,694,.065)*.27+lo*lid*.6;side=creak*.07+air*lid*.07;
  }else if(id==='secret-door'){
   const slide=window(t-.06,.16,.13,.77),grain=(.54+.33*Math.sin(P*17.9*t)+.13*Math.sin(P*31.4*t));
   phase+=P*(57+12*Math.sin(P*.77*t))/SR;
   v=thud(t-.025,76,.085)*.41+lo2*slide*2.7+rumble*slide*2.1+grit*slide*grain*1.03+Math.sin(phase)*slide*.28;
   for(const g of grains.slice(0,16))v+=wood(t-g.time,160+(g.f%230))*g.amp*.46+air*env(t-g.time,.002,.023)*g.amp*.39;
   v+=thud(t-.785,91,.08)*.88+wood(t-.792,165)*.37+grit*env(t-.78,.008,.035)*.42;side=grit*slide*.10;
  }else if(id==='equip'){
   const cloth=window(t,.017,.05,.22);v=grit*cloth*(.68+.21*Math.sin(P*12.7*t))+lo*cloth*.55;
   v+=metallic(t-.043,732,.037)*.28+metallic(t-.109,1238,.032)*.37+thud(t-.176,143,.033)*.46+metallic(t-.176,634,.065)*.59;side=grit*cloth*.06+metallic(t-.176,634,.045)*.045;
  }else if(id==='unequip'){
   const leather=window(t-.032,.02,.065,.222);v=metallic(t,1043,.036)*.45+metallic(t-.043,1517,.035)*.26+grit*leather*(.70+.23*Math.sin(P*21*t))+lo*leather*.60+thud(t-.206,167,.024)*.29;side=grit*leather*.075;
  }else if(id==='inventory-move'){
   const cloth=window(t-.012,.015,.022,.104);v=grit*cloth*.67+air*cloth*.22+wood(t-.103,347)*.23+thud(t-.113,160,.03)*.74+lo*env(t-.113,.002,.025)*.52;side=air*cloth*.05;
  }else if(id==='socket-insert'){
   const rub=window(t-.012,.02,.02,.098);v=air*rub*.43+grit*rub*.47+metallic(t-.106,1640,.044)*.45+wood(t-.11,390)*.20+crystal(t-.119,1214,.117)*.55+thud(t-.113,163,.021)*.35;side=crystal(t-.119,1214,.09)*.09;
  }else if(id==='forge'){
   for(const [delay,gain,f] of [[.032,.72,456],[.235,1,389]]){const x=t-delay;v+=gain*(thud(x,127,.048)*.65+metallic(x,f,.21)*.76+grit*env(x,.001,.038)*.46+wood(x,275)*.14);side+=gain*metallic(x,f,.14)*.07;}
   v+=bright*window(t-.029,.009,.12,.52)*.08;
  }else if(id==='enhance'){
   const build=window(t-.006,.105,.055,.27);phase+=P*(188+218*u*u)/SR;v=grit*build*.56+air*build*.36+Math.sin(phase)*build*.19+Math.sin(phase*1.93+slow*3)*build*.11;
   v+=thud(t-.235,146,.055)*.55+metallic(t-.24,699,.06)*.24+crystal(t-.24,607,.17)*.49;for(const g of grains.slice(4,12))v+=crystal(t-g.time-.06,g.f,.064)*g.amp*.48;side=air*build*.09+crystal(t-.24,607,.10)*.05;
  }else if(id==='rarity-common'){
   v=metallic(t-.015,906,.04)*.55+wood(t-.035,332)*.22+thud(t-.043,170,.033)*.42+grit*env(t-.033,.004,.046)*.33;
  }else if(id==='rarity-rare'){
   v=thud(t-.014,150,.04)*.28+metallic(t-.012,534,.115)*.58+metallic(t-.044,974,.075)*.30+air*env(t-.028,.007,.07)*.20;side=metallic(t-.044,974,.09)*.07;
  }else if(id==='rarity-epic'){
   v=thud(t-.012,112,.068)*.41+crystal(t-.052,582,.185)*.62+metallic(t-.092,393,.14)*.24+air*window(t,.055,.14,.56)*.19;
   for(const g of grains.slice(2,12)){v+=crystal(t-g.time,g.f,.08)*g.amp*.55;side+=crystal(t-g.time,g.f,.063)*g.amp*.07*(g.f%2>1?-1:1);}
  }else if(id==='rarity-godlike'){
   const flare=window(t-.012,.11,.34,.97);phase+=P*(94+25*Math.sin(P*.62*t))/SR;
   v=thud(t-.018,94,.12)*.80+Math.sin(phase)*flare*.17+rumble*flare*.61+crystal(t-.065,389,.29)*.41+metallic(t-.081,247,.28)*.36+air*flare*.22;
   for(const g of grains.slice(1,17)){v+=crystal(t-g.time,g.f,.135)*g.amp*.61;side+=crystal(t-g.time,g.f,.105)*g.amp*.10*(g.f%2>1?-1:1);}
  }else if(id==='heartbeat-low'){
   for(const [delay,gain,f] of [[.024,1,92],[.226,.72,114]]){const x=t-delay;const e=env(x,.014,.056);v+=gain*(thud(x,f,.09)*.66+lo*e*1.20+Math.sin(P*183*x+.8)*e*.12+Math.sin(P*243*x+.3)*e*.04);}
  }else if(id==='timer-tick'){
   v=metallic(t-.006,1361,.020)*.38+wood(t-.006,719)*.42+grit*env(t-.006,.001,.024)*.54+thud(t-.018,229,.015)*.32;
  }
  // Subtle small-room reflections and stereo air, not long reverberation.
  const d1=Math.round(SR*.014),d2=Math.round(SR*.023),d3=Math.round(SR*.037);
  let a=v+side,b=v-side;if(i>=d1){a+=r[i-d1]*.059;b+=l[i-d1]*.050;}if(i>=d2){a+=l[i-d2]*.019;b+=r[i-d2]*.022;}if(i>=d3){a+=r[i-d3]*.011;b+=l[i-d3]*.014;}
  const fade=smooth(t/.0025)*smooth((seconds-t)/.022);a=Math.tanh(a*1.42)*fade;b=Math.tanh(b*1.42)*fade;
  // AC coupling rejects DC / floor rumble below audible range.
  const hpL=a-lastL,hpR=b-lastR;lastL+=.007*a-.007*lastL;lastR+=.007*b-.007*lastR;
  l[i]=hpL*fade;r[i]=hpR*fade;rawPeak=Math.max(rawPeak,Math.abs(l[i]),Math.abs(r[i]));
 }
 if(rawPeak>0){const target=peak/rawPeak;for(let i=0;i<n;i++){l[i]*=target;r[i]*=target;}}
 return [l,r];
}
function encode(channels){const [l,r]=channels,out=Buffer.alloc(l.length*2),log=Math.log(256);for(let i=0;i<l.length;i++)for(let c=0;c<2;c++){let x=clamp(channels[c][i],-1,1);out[i*2+c]=Math.round((Math.sign(x)*Math.log1p(255*Math.abs(x))/log+1)*127.5);}return out.toString('base64');}
const groups=[['portal-open','portal-seal','cache-open','secret-door'],['equip','unequip','inventory-move','socket-insert','forge','enhance'],['rarity-common','rarity-rare','rarity-epic','rarity-godlike','heartbeat-low','timer-tick']];
function write(outDir){fs.mkdirSync(outDir,{recursive:true});for(let i=0;i<groups.length;i++){const pcm={},meta={};for(const id of groups[i]){const [seconds,peak,seed,design]=specs[id];pcm[id]=encode(render(id));meta[id]={seconds,peak,design};}const content='/* TowerBound original nonmusical 24kHz stereo Foley. Generated deterministically. */\n(function(w){\n w.TowerboundGameplayPcm=Object.assign(w.TowerboundGameplayPcm||{},'+JSON.stringify(pcm)+');\n w.TowerboundExtraSfx=Object.assign(w.TowerboundExtraSfx||{},'+JSON.stringify(meta)+');\n})(typeof window!=="undefined"?window:globalThis);\n';fs.writeFileSync(path.join(outDir,'world-extra-'+(i+1)+'.js'),content);}}
module.exports={SR,specs,render,encode,write};if(require.main===module)write(process.argv[2]||process.cwd());
