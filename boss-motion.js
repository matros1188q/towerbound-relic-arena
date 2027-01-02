/* Boss-only cutout choreography. All masks are authored against the existing
   raster silhouettes, in source-image percentages. The ground layer never
   translates during attacks; moving upper body, head and selected weapon/wing
   masks are independently painted. No new sprites, canvas or simulation loop. */
(function(w,factory){const api=factory(w);if(typeof module==='object'&&module.exports)module.exports=api;else w.TowerboundBossMotion=api;})(typeof window==='undefined'?globalThis:window,function(w){
'use strict';
const d=w.document,finite=(n,f=0)=>Number.isFinite(Number(n))?Number(n):f,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
// Each row: family, pivot X, hinge Y, left/right shoulder zone, head left/
// right/top/bottom, individual motion beat. Measured on 10% inspection grids.
const SOURCES=Object.freeze({
 'abyss-queen':['blade',50,51,24,76,41,62,3,27,1],
 'ash-patriarch':['staff',52,48,30,78,43,61,1,25,2],
 'bone-colossus':['colossus',50,47,19,88,37,62,0,24,3],
 'heart-of-tower':['colossus',52,49,22,82,43,64,1,27,4],
 'ice-abbot':['staff',53,51,29,81,44,66,2,27,5],
 'crimson-regent':['staff',49,53,28,69,42,58,8,31,6],
 'mirror-executioner':['blade',54,49,29,77,43,64,1,24,7],
 'root-titan':['root',51,62,16,85,32,70,19,42,8],
 'soul-devourer':['staff',53,50,24,84,38,61,3,29,9],
 'void-hunter-boss':['blade',51,52,24,83,42,62,1,26,10],
 'boss-executioner-knight-cutout':['blade',50,54,23,79,42,60,6,25,11],
 'boss-frostbound-sentinel-cutout':['colossus',52,54,27,85,44,65,6,27,12],
 'boss-plague-hierophant-cutout':['staff',52,52,29,82,42,64,8,35,13],
 'warden-20':['blade',52,53,27,83,39,66,1,29,14],
 'warden-21':['beast',56,60,6,94,17,60,1,37,15],
 'warden-22':['oracle',57,52,25,90,42,69,1,30,16],
 'warden-23':['staff',55,53,30,86,30,92,0,37,17],
 'warden-24':['colossus',54,58,8,96,33,67,0,35,18],
 'warden-25':['winged',50,54,29,73,37,63,0,31,19],
 'warden-26':['colossus',50,55,18,89,13,72,0,32,20],
 'warden-27':['serpent',43,66,12,89,11,90,0,46,21],
 'warden-28':['blade',50,54,24,84,32,69,0,33,22],
 'warden-29':['tentacle',55,62,28,93,35,79,1,45,23],
 'warden-30':['serpent',51,55,23,81,35,69,0,31,24],
 'warden-31':['colossus',56,60,7,93,44,81,0,31,25],
 'warden-32':['colossus',49,53,19,85,36,65,0,31,26],
 'warden-33':['winged',51,56,28,76,33,70,0,35,27],
 'warden-34':['beast',53,60,26,91,36,71,0,36,28],
 'warden-35':['winged',48,55,24,76,17,51,0,29,29],
 'warden-36':['oracle',52,49,22,80,24,79,0,37,30],
 'warden-37':['root',53,65,25,87,37,73,4,43,31],
 'warden-38':['blade',51,53,22,81,35,65,0,26,32],
 'warden-39':['oracle',51,56,25,77,3,97,0,36,33],
 'abyssal-wyrm':['serpent',46,63,17,89,13,67,0,37,34]
});
// Long weapons follow the held arm, rather than being sliced across the hip.
// Only visually separable silhouettes receive this third independently moving
// region. Warden 25/33/35 have an authored wing polygon instead of a weapon.
const LIMBS=Object.freeze({
 'ash-patriarch':{pivot:[32,36],points:[[6,2],[24,2],[29,34],[37,32],[44,40],[33,48],[26,47],[25,96],[19,96],[16,49],[11,47],[11,34]]},
 'bone-colossus':{pivot:[75,28],points:[[66,15],[84,10],[94,20],[99,35],[96,50],[94,62],[83,66],[74,58],[67,50],[72,40],[67,32]]},
 'ice-abbot':{pivot:[37,35],points:[[5,9],[24,6],[31,30],[38,31],[43,41],[34,49],[28,49],[25,88],[18,87],[14,52],[8,43]]},
 'mirror-executioner':{pivot:[34,28],points:[[28,18],[41,19],[43,36],[40,48],[42,62],[47,97],[39,97],[31,65],[28,52],[27,38]]},
 'soul-devourer':{pivot:[37,34],points:[[6,8],[21,8],[28,41],[37,37],[43,43],[34,50],[28,48],[27,95],[20,95],[16,54],[10,49]]},
 'void-hunter-boss':{pivot:[39,28],points:[[34,20],[44,20],[46,39],[39,48],[35,52],[29,56],[8,65],[4,62],[21,50],[28,42],[30,31]]},
 'boss-executioner-knight-cutout':{pivot:[31,26],points:[[25,17],[38,20],[40,42],[33,59],[29,66],[7,96],[1,91],[18,64],[22,52],[22,30]]},
 'boss-frostbound-sentinel-cutout':{pivot:[34,26],points:[[4,18],[29,18],[30,32],[35,34],[43,39],[34,58],[38,80],[49,85],[47,97],[13,99],[10,86],[23,77],[19,54],[14,36],[3,31]]},
 'boss-plague-hierophant-cutout':{pivot:[34,37],points:[[11,1],[29,0],[35,22],[34,38],[40,42],[36,49],[31,52],[29,97],[22,97],[19,51],[13,48]]},
 'warden-20':{pivot:[37,43],points:[[31,35],[44,37],[46,47],[36,53],[34,59],[7,96],[0,98],[2,87],[22,54],[25,44]]},
 'warden-22':{pivot:[39,28],points:[[10,13],[25,10],[35,20],[45,22],[47,33],[37,40],[37,60],[28,59],[24,43],[18,61],[0,62],[1,49],[11,32],[12,24]]},
 'warden-23':{pivot:[35,37],points:[[5,1],[26,0],[32,19],[33,37],[42,38],[44,46],[36,50],[30,48],[28,99],[18,99],[16,51],[11,45]]},
 'warden-24':{pivot:[78,31],points:[[69,17],[91,14],[98,23],[99,39],[96,59],[85,65],[75,57],[73,45],[68,34]]},
 'warden-25':{pivot:[32,33],points:[[0,16],[15,4],[33,1],[30,15],[30,28],[35,42],[25,51],[19,69],[11,81],[0,87],[4,56],[1,42]]},
 'warden-28':{pivot:[31,37],points:[[25,28],[40,29],[43,42],[33,53],[29,59],[3,86],[0,81],[15,57],[20,43]]},
 'warden-29':{pivot:[33,38],points:[[3,1],[26,1],[30,33],[42,33],[44,45],[36,50],[29,49],[28,89],[17,90],[13,50],[7,43]]},
 'warden-32':{pivot:[29,31],points:[[7,3],[32,4],[37,19],[34,34],[39,42],[25,45],[18,34],[5,30],[1,15]]},
 'warden-33':{pivot:[28,36],points:[[1,17],[14,11],[28,20],[35,34],[26,47],[23,68],[13,94],[2,98],[7,68],[2,44]]},
 'warden-34':{pivot:[36,39],points:[[24,27],[39,31],[43,44],[36,58],[40,66],[30,85],[2,99],[0,88],[7,62],[15,46],[23,39]]},
 'warden-35':{pivot:[60,35],points:[[60,21],[70,12],[82,9],[96,22],[99,40],[96,65],[86,85],[74,78],[79,62],[71,46],[62,38]]}
});
// Only actual matching campaign cutouts. Distal weapon/crystal tips (not hands)
 // and the lower rib plate, authored against the approved source art.
const DAMAGE_CUTS=Object.freeze({
 'ash-patriarch':{part:'staff',points:[[10,9],[23,9],[28,18],[26,27],[21,35],[16,34],[13,26],[10,17]],fall:-1},
 'ice-abbot':{part:'crystal',points:[[5,4],[22,4],[29,13],[31,22],[27,30],[21,35],[16,34],[10,28],[5,18]],fall:-1},
 'void-hunter-boss':{part:'blade',points:[[0,58],[11,53],[21,47],[23,50],[17,56],[8,61],[0,64]],fall:-1},
 'bone-colossus':{part:'bone-plate',points:[[36,27],[41,28],[44,29],[43,31],[39,31],[36,29]],fall:1}
});
function damageCutFor(src,part){const cut=DAMAGE_CUTS[assetKey(src)];return cut?.part===part?cut:null;}
const PROFILE_FAMILIES=Object.freeze({
 blade:{wind:6,contact:-10,recoil:5,head:-4,limb:15,tempo:.36,duration:650,death:-9},
 staff:{wind:4,contact:-5,recoil:3,head:4,limb:11,tempo:.52,duration:790,death:8},
 colossus:{wind:5,contact:-8,recoil:3,head:-3,limb:12,tempo:.53,duration:860,death:-8},
 beast:{wind:6,contact:-9,recoil:4,head:-8,limb:10,tempo:.43,duration:740,death:-9},
 winged:{wind:4,contact:-6,recoil:4,head:-5,limb:16,tempo:.45,duration:790,death:10},
 serpent:{wind:7,contact:-9,recoil:6,head:-9,limb:8,tempo:.44,duration:790,death:8},
 tentacle:{wind:5,contact:-6,recoil:5,head:-5,limb:10,tempo:.57,duration:820,death:8},
 root:{wind:4,contact:-6,recoil:3,head:-4,limb:8,tempo:.56,duration:850,death:-7},
 oracle:{wind:3,contact:-4,recoil:3,head:5,limb:8,tempo:.55,duration:850,death:5}
});
const pt=(x,y)=>[clamp(x,0,100),clamp(y,0,100)];
function assetKey(src){
 const path=String(src||'').split(/[?#]/)[0],key=path.split('/').pop()?.replace(/\.[^.]+$/,'')||'';
 if(/\/wardens\//.test(path)&&/^\d+$/.test(key))return 'warden-'+Number(key);
 return key==='image_11'?'crimson-regent':key==='enemy-abyssal-wyrm'?'abyssal-wyrm':key;
}
function profileFor(src){
 const id=assetKey(src),r=SOURCES[id];if(!r)return null;
 const [family,cx,hip,left,right,headLeft,headRight,headTop,neck,beat]=r;
 // Keep the entire crown/head in the moving group and preserve the broad
 // silhouette of robes/wings in the fixed region outside the torso.
 const torso=[pt(Math.min(left,headLeft),0),pt(Math.max(right,headRight),0),pt(right,neck+10),pt(right-3,hip),pt(left+3,hip),pt(left,neck+10)];
 const head={pivot:[id==='abyssal-wyrm'?53:id==='warden-35'?47:(headLeft+headRight)/2,neck-2],points:[pt(headLeft,headTop),pt(headRight,headTop),pt(headRight,neck+1),pt(headLeft,neck+1)]};
 return {id,family,pivot:[cx,hip],torso,head,limb:LIMBS[id]||null,beat};
}
function supports(src){return !!profileFor(src)&&(!d||w.CSS?.supports?.('clip-path','polygon(evenodd,0% 0%,100% 0%,100% 100%,0% 100%)')===true);}
const frame=(offset,deg=0,x=0,y=0,opacity=1,scale=1)=>({offset,transform:deg||x||y||scale!==1?'translate('+x+'%, '+y+'%) rotate('+deg+'deg) scale('+scale+')':'none',opacity});
function poseFrames(profile,mode='attack',action='attack',phase=1,critical=false,fast=false){
 const f=PROFILE_FAMILIES[profile?.family];if(!f)return null;
 const individual=(profile.beat%5-2)*.45,contact=f.contact+individual,wind=f.wind+individual*.4,t=f.tempo+(profile.beat%3-1)*.025;
 const head=(f.head+(profile.beat%4-1.5)*.4)*(profile.id==="warden-27"?.65:1),limb=(f.limb+(profile.beat%6)*.5)*(profile.id==="warden-25"||profile.id==="warden-33"||profile.id==="warden-35"?.38:1);
 const strength=critical?1.26:1,body=[],face=[],appendage=[],ground=[frame(0),frame(1)];
 let duration=f.duration;
 const finish=(keys)=>[frame(0),...keys,frame(1)];
 if(mode==='death'){
  duration=fast?420:1000;
  // The boots/coil stay planted while equipment and shoulders fold. Every
  // layer fades inside the existing cinematic ghost's bounded lifetime.
  return {duration,ground:[frame(0),frame(.55),frame(1,0,0,0,0)],
   body:[frame(0),frame(.24,-2,0,1,.95),frame(.66,f.death,-1,6,.68,.94),frame(1,f.death*1.35,-1,9,0,.91)],
   head:[frame(0),frame(.34,head,0,1,.95),frame(.72,-head,1,4,.65),frame(1,head*1.5,0,7,0)],
   limb:[frame(0),frame(.24,limb*.35),frame(.66,-limb*.7,0,3,.6),frame(1,-limb,0,6,0)]};
 }
 if(mode==='idle'){
  duration=1550;const breath=.85+Math.min(4,Math.max(1,finite(phase,1)))*.13;
  body.push(frame(.33,wind*.15*breath,0,-.35),frame(.61,-wind*.10,0,.2),frame(.83,wind*.045));
  face.push(frame(.37,-head*.30*breath,0,-.1),frame(.66,head*.12));
  appendage.push(frame(.29,limb*.25*breath),frame(.66,-limb*.10));
 }else if(mode==='hit'){
  duration=fast?235:critical?490:390;
  const heavyBody=['colossus','root'].includes(profile.family),back=heavyBody?.55:.88;
  body.push(frame(.12,wind*.42*strength,.38,.35),frame(.26,wind*back*strength,.75,heavyBody?.7:.47),frame(.48,-wind*.26,0,0),frame(.76,wind*.12));
  face.push(frame(.24,head*-.8*strength,0,.5),frame(.62,head*.27));
  appendage.push(frame(.22,limb*.36*strength,0,.4),frame(.62,-limb*.1));
 }else if(mode==='block'){
  duration=fast?230:420;
  body.push(frame(.22,wind*.45,.45,1.1),frame(.54,-wind*.12,0,.25));
  face.push(frame(.26,head*.42,0,.6),frame(.64,-head*.1));
  appendage.push(frame(.12,-limb*.31),frame(.29,-limb*.90),frame(.49,-limb*.68),frame(.76,limb*.12));
 }else if(mode==='phase'||mode==='intro'){
  duration=fast?350:mode==='intro'?820:860;
  const power=mode==='phase'?Math.min(1.3,.8+finite(phase,1)*.1):.8;
  const airy=['winged','oracle','staff'].includes(profile.family),coiled=['serpent','tentacle','beast'].includes(profile.family),heavyBody=['colossus','root'].includes(profile.family);
  // Distinct phase tells: winged/oracles lift and hold, serpents coil,
  // colossi load and release weight; no new attack/contact is inferred.
  const reveal=airy?.42:coiled?.54:heavyBody?.61:.50;
  body.push(frame(.19,wind*.55*power,0,heavyBody?1.4:.75),frame(reveal,-wind*(coiled?.82:.65)*power,-.5,airy?-1.6:-.9,1,airy?1.025:1),frame(Math.min(.82,reveal+.16),-wind*.24*power,-.15,-.3),frame(.88,wind*.12,0,.2));
  face.push(frame(.22,-head*.65,0,.4),frame(reveal+.035,head*(coiled?.95:.8),0,-.8),frame(.84,-head*.15));
  appendage.push(frame(.21,limb*.4),frame(reveal,-limb*(airy?1.05:coiled?.92:.72)*power),frame(Math.min(.86,reveal+.26),limb*.12));
 }else if(action==='boss_double'){
  duration=fast?320:740;
  body.push(frame(.15,wind*.65,.3,.2),frame(.32,contact*1.08,-1.2,-.4),frame(.50,wind*.55,.2,.3),frame(.68,contact*.9,-.9,-.3),frame(.86,wind*.12));
  face.push(frame(.19,-head*.25),frame(.36,head),frame(.52,-head*.5),frame(.72,head*.8),frame(.9,-head*.15));
  appendage.push(frame(.14,-limb*.45),frame(.31,limb),frame(.49,-limb*.5),frame(.67,limb*.82),frame(.86,limb*.2));
 }else if(action==='boss_guard'||/adaptive_(shell|rally|purge|veil|mend|jam)|boss_mirror|boss_summon/.test(action)){
  duration=fast?280:740;
  body.push(frame(.23,wind*.6,.2,.8),frame(.52,-wind*.42,-.2,-.4),frame(.79,wind*.15));
  face.push(frame(.28,-head*.65),frame(.53,head*.48),frame(.8,-head*.14));
  appendage.push(frame(.23,-limb*.7),frame(.53,-limb*.96),frame(.79,limb*.1));
 }else{
  const heavy=/heavy|quake/.test(action),magic=/hex|drain|poison/.test(action),power=heavy?1.15:magic?.88:1;
  duration=fast?Math.round(duration*.48):heavy?duration+45:duration;
  const contactAt=clamp(t+(heavy?.07:magic?.025:0),.32,.68);
  const ponderous=['colossus','root'].includes(profile.family),swing=['blade','beast','serpent'].includes(profile.family);
  body.push(frame(.10,wind*.38,.35,.4),frame(contactAt-.16,wind*(ponderous?.92:.75),.6,.35),frame(contactAt,contact*.78*power,-1.4,heavy?1:-.7),frame(Math.min(.81,contactAt+(ponderous?.15:.09)),contact*(ponderous?.67:.48)*power,-.75,heavy?.45:-.25),frame(.89,swing?-contact*.12:contact*.12,-.2,.15));
  face.push(frame(.23,-head*.5),frame(contactAt+.03,head*power,0,-.4),frame(.81,head*.2));
  appendage.push(frame(.18,-limb*.39),frame(contactAt-.13,-limb*.52),frame(contactAt,limb*power),frame(.78,limb*.22));
 }
 return {duration,ground,body:finish(body),head:finish(face),limb:finish(appendage)};
}
const active=new Map(),pending=new WeakMap(),CAP=1;
let serial=0,scene=null,lastHost=null,seen=new Map(),painted=0,lastMode='',lastId='',deaths=0,idleRound=-1,idleTimer=0;
const phaseQueue=new Map();
const reduce=w.matchMedia?.('(prefers-reduced-motion: reduce)');
const blocked=()=>!d||d.hidden||reduce?.matches||d.body?.matches?.('.tbp-low-effects,.tbv2199-low')||w.TowerboundRework?.state?.account?.settings?.disable_particles===true||typeof w.Element?.prototype.animate!=='function';
const pct=v=>(Math.round(v*100)/100)+'%',point=p=>pct(p[0])+' '+pct(p[1]);
const polygon=points=>'polygon('+points.map(point).join(',')+')';
function hole(points,exact=false){
 // Small retained edge under each moving cut conceals the source seam.
 const cx=points.reduce((s,p)=>s+p[0],0)/points.length,cy=points.reduce((s,p)=>s+p[1],0)/points.length;
 const inner=points.map(p=>[cx+(p[0]-cx)*(exact?1:.94),cy+(p[1]-cy)*(exact?1:.94)]);
 return 'polygon(evenodd,0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,'+inner.map(point).join(',')+','+point(inner[0])+',0% 0%)';
}
function makeLayer(parent,name,mask,origin,cuts,source){
 const shape=d.createElement('span');shape.className='tb-boss-rig-part tb-boss-rig-'+name;shape.style.transformOrigin=point(origin);
 if(mask){shape.style.clipPath=polygon(mask);shape.style.webkitClipPath=shape.style.clipPath;}parent.append(shape);
 let tex=shape;
 // Nested inverse masks avoid XOR reopening overlapping head/arm cuts.
 for(const cut of cuts){const node=d.createElement('span');node.className='tb-boss-rig-part tb-boss-rig-mask';node.style.clipPath=hole(cut.points||cut,cut.exact===true);node.style.webkitClipPath=node.style.clipPath;tex.append(node);tex=node;}
 tex.style.backgroundImage='url("'+String(source).replace(/["\\\r\n]/g,'')+'")';return shape;
}
function build(node,source,p,damaged=''){
 const damage=damageCutFor(source,damaged);if(damage)node.dataset.bossDamagedPart=damage.part;
 // A single exact inverse mask on the inner texture of each articulated
 // surface, so moving arms cannot restore the broken object.
 const damageCuts=damage?[{points:damage.points,exact:true}]:[];
 const limb=p.limb,restCuts=[p.torso,p.head.points,...(limb?[limb.points]:[])];
 const ground=makeLayer(node,'ground',null,p.pivot,[...restCuts,...damageCuts],source);
 const upper=d.createElement('span');upper.className='tb-boss-rig-upper';upper.style.transformOrigin=point(p.pivot);node.append(upper);
 makeLayer(upper,'torso',p.torso,p.pivot,[p.head.points,...(limb?[limb.points]:[]),...damageCuts],source);
 const head=makeLayer(upper,'head',p.head.points,p.head.pivot,[...(limb?[limb.points]:[]),...damageCuts],source);
 const arm=limb?makeLayer(upper,'limb',limb.points,limb.pivot,damageCuts,source):null;
 return {ground,upper,head,arm,clips:[]};
}
function imageBox(img,parent){
 const r=img.getBoundingClientRect(),p=parent.getBoundingClientRect(),iw=img.naturalWidth,ih=img.naturalHeight;
 if(!iw||!ih||r.width<=0||r.height<=0||p.width<=0||p.height<=0)return null;
 const f=Math.min(r.width/iw,r.height/ih),width=iw*f,height=ih*f;
 const pos=(w.getComputedStyle(img).objectPosition||'50% 100%').split(/\s+/),v=s=>s==='left'||s==='top'?0:s==='right'||s==='bottom'?1:s?.endsWith('%')?clamp(parseFloat(s)/100,0,1):.5;
 const x=r.left-p.left+(r.width-width)*v(pos[0]),y=r.top-p.top+(r.height-height)*v(pos[1]||pos[0]);
 return [x,y,width,height].every(Number.isFinite)&&width>18&&height>30?{x,y,width,height}:null;
}
const damageLoads=new WeakSet();let fragment=null,fragmentTimer=0,brokenReceipts=0;
function clearFragment(){clearTimeout(fragmentTimer);fragmentTimer=0;if(fragment){try{fragment.clip?.cancel()}catch(_){}fragment.node.remove();fragment=null;}}
function removeDamage(img){
 if(!img?.dataset?.bossDamagedPart)return;
 delete img.dataset.bossDamagedPart;img.style.removeProperty('clip-path');img.style.removeProperty('-webkit-clip-path');
 const mark=img.parentElement?.querySelector?.('.tb-cine-wound-mark');if(mark){mark.style.removeProperty('clip-path');mark.style.removeProperty('-webkit-clip-path');}
}
function syncDamage(img){
 if(!img)return false;const source=img.currentSrc||img.src,part=img.dataset.bossPartState,cut=damageCutFor(source,part);
 if(!cut||!supports(source)){removeDamage(img);return false;}
 if(!img.complete||!img.naturalWidth){
  if(!damageLoads.has(img)){damageLoads.add(img);img.addEventListener('load',()=>{damageLoads.delete(img);if(img.isConnected)syncDamage(img)},{once:true});}return false;
 }
 // Clip the true object-fit rectangle, not the outer <img> element. Percent
 // coordinates preserve the existing CSS translations/scale and hit target.
 const r=img.getBoundingClientRect(),b=imageBox(img,img.parentElement);if(!b||!r.width||!r.height)return false;
 const parent=img.parentElement.getBoundingClientRect();
 const points=cut.points.map(([x,y])=>[(parent.left+b.x-r.left+b.width*x/100)/r.width*100,(parent.top+b.y-r.top+b.height*y/100)/r.height*100]);
 const mask=hole(points,true);img.style.setProperty('clip-path',mask);img.style.setProperty('-webkit-clip-path',mask);img.dataset.bossDamagedPart=cut.part;
 const mark=img.parentElement.querySelector?.('.tb-cine-wound-mark');if(mark){const fitted=hole(cut.points,true);mark.style.setProperty('clip-path',fitted);mark.style.setProperty('-webkit-clip-path',fitted);}
 return true;
}
function partBreak(actor,part,fast=false){
 const img=actor?.querySelector?.('.new-enemy-img'),source=img?.currentSrc||img?.src,cut=damageCutFor(source,part);
 if(!img?.isConnected||!cut||img.dataset.bossPartState===part)return false;
 // Called exclusively by the confirmed durability transition. The new
 // state is painted immediately, even when motion is reduced or unavailable.
 img.dataset.bossPartState=part;stopActor(img);syncDamage(img);
 if(blocked()||!supports(source))return false;
 const b=ghostBounds(actor);if(!b)return false;clearFragment();
 const node=d.createElement('span');node.className='tb-boss-part-fragment';node.dataset.bossPartFragment=part;node.setAttribute('aria-hidden','true');
 Object.assign(node.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px',clipPath:polygon(cut.points),webkitClipPath:polygon(cut.points),backgroundImage:'url("'+String(source).replace(/["\\\r\n]/g,'')+'")'});
 d.body.append(node);
 const duration=fast?420:720,sign=cut.fall;
 try{
  const clip=node.animate([{transform:'none',opacity:1,offset:0},{transform:'translate('+sign*9+'%, -4%) rotate('+sign*12+'deg)',opacity:1,offset:.24},{transform:'translate('+sign*22+'%, 25%) rotate('+sign*38+'deg)',opacity:.85,offset:.68},{transform:'translate('+sign*28+'%, 42%) rotate('+sign*48+'deg)',opacity:0,offset:1}],{duration,easing:'ease-in',fill:'both'});
  fragment={node,clip};fragmentTimer=setTimeout(clearFragment,duration+50);brokenReceipts++;return true;
 }catch(_){node.remove();return false;}
}
const FREEZE_KEYS=['animation-name','translate','scale','rotate'];
function freezeSource(img){return w.TowerboundAAASpriteMotion?.freezeSource?.(img)||FREEZE_KEYS.map(key=>{const before=[key,img.style.getPropertyValue(key),img.style.getPropertyPriority(key)];img.style.setProperty(key,'none','important');return before;});}
function thawSource(img,values){if(w.TowerboundAAASpriteMotion?.thawSource)return w.TowerboundAAASpriteMotion.thawSource(img,values);for(const [key,value,priority] of values||[]){if(value)img.style.setProperty(key,value,priority);else img.style.removeProperty(key);}}
function stop(img){
 const a=active.get(img);if(!a)return;active.delete(img);w.TowerboundAAASpriteMotion?.releaseSlot?.(a.lease);clearTimeout(a.timer);if(a.contactFrame)w.cancelAnimationFrame?.(a.contactFrame);
 for(const clip of a.clips)try{clip.cancel()}catch(_){}
 a.node.remove();img.classList.remove('tb-boss-rig-original');thawSource(img,a.frozen);
 if(a.opacity)img.style.setProperty('opacity',a.opacity,a.priority);else img.style.removeProperty('opacity');
}
function stopActor(img){
 if(!img)return;
 const ticket=pending.get(img);if(ticket){ticket.cancelled=true;clearTimeout(ticket.timer);pendingTickets.delete(ticket);pending.delete(img);}
 stop(img);
}
function prune(){for(const [img,a] of active)if(!img.isConnected||img.parentElement!==a.parent||img.src!==a.requestedSrc||img.currentSrc&&img.currentSrc!==a.source)stopActor(img);}
function cancelIdle(){if(idleTimer)clearTimeout(idleTimer);idleTimer=0;}
function clear(){clearFragment();cancelIdle();idleRound=-1;for(const ticket of phaseQueue.values())clearTimeout(ticket.timer);phaseQueue.clear();for(const img of [...active.keys()])stop(img);serial++;for(const ticket of pendingTickets){ticket.cancelled=true;clearTimeout(ticket.timer);}pendingTickets.clear();}
const pendingTickets=new Set();
function animateParts(a,poses,mode,elapsed=0,timing=0){
 const duration=clamp(poses.duration,180,mode==='idle'?1650:1050);
 for(const [part,keys] of [[a.upper,poses.body],[a.head,poses.head],...(a.arm?[[a.arm,poses.limb]]:[]),...(mode==='death'?[[a.ground,poses.ground]]:[])]){
  const clip=part.animate(mode==='death'?keys:w.TowerboundAAASpriteMotion?.easeTrack?.(keys,mode)||keys,{duration,easing:mode==='death'?'ease-in':'linear',fill:'both'});clip.currentTime=clamp(Math.max(elapsed,timing),0,duration-35);a.clips.push(clip);
 }return duration;
}
// Presentation-only cue. Observe the actual live authored upper track; a skipped
// compositor frame is an unavailable contact, never a fabricated hit time.
function watchAttackContacts(img,a,pose,request){
 if(request.fast||!Number.isSafeInteger(request.eventId)||typeof w.requestAnimationFrame!=='function')return;
 const action=String(request.action||'attack'),dx=k=>Number((/translate\((-?[0-9.]+)%/.exec(k.transform)||[])[1])||0;
 const offsets=action==='boss_double'?[.32,.68]:action==='boss_guard'||/adaptive_|boss_mirror|boss_summon/.test(action)?[.52]:[pose.body.reduce((best,k)=>dx(k)<dx(best)?k:best,pose.body[0]).offset];
 const clip=a.clips[0],node=a.node;let next=0;
 function sample(){
  a.contactFrame=0;if(active.get(img)!==a||blocked()||!node.isConnected||!clip)return;
  const time=Number(clip.currentTime);if(!Number.isFinite(time)){if(clip.playState!=='finished')a.contactFrame=w.requestAnimationFrame(sample);return;}
  while(next<offsets.length&&time>=offsets[next]*pose.duration){
   const ordinal=next++,contactMs=offsets[ordinal]*pose.duration,r=node.getBoundingClientRect(),cs=w.getComputedStyle(a.upper);
   const visible=r.width>15&&r.height>15&&r.bottom>0&&r.right>0&&r.top<w.innerHeight&&r.left<w.innerWidth&&cs.visibility==='visible'&&cs.display!=='none'&&Number(w.getComputedStyle(img).opacity)<.05;
   const observed=visible&&time-contactMs<=100;
   node.dispatchEvent(new CustomEvent(observed?'tb:boss-attack-contact':'tb:boss-attack-contact-missed',{bubbles:true,detail:{eventId:request.eventId,ordinal,contactMs,elapsed:time}}));
   if(!observed){next=offsets.length;break;}
  }
  if(next<offsets.length&&clip.playState!=='finished')a.contactFrame=w.requestAnimationFrame(sample);
 }a.contactFrame=w.requestAnimationFrame(sample);
}
function play(img,request={}){
 if(blocked()||!img?.isConnected||!img.parentElement?.classList?.contains('tb-boss-enemy'))return false;
 const source=img.currentSrc||img.src,p=profileFor(source);if(!p||!supports(source))return false;
 const mode=request.mode||'attack',elapsed=finite(request.elapsed),pose=poseFrames(p,mode,request.action,request.phase,request.critical,request.fast);
 if(!pose||elapsed>Math.max(180,pose.duration*.48))return false;
 if(!img.complete||!img.naturalWidth){
  if(request.retry)return false;
  const ticket={id:++serial};pendingTickets.add(ticket);pending.set(img,ticket);const started=w.performance.now();
  const retry=()=>{const spent=w.performance.now()-started;clearTimeout(ticket.timer);pendingTickets.delete(ticket);if(!ticket.cancelled&&pending.get(img)===ticket&&img.isConnected&&(img.currentSrc||img.src)===source&&img.naturalWidth&&spent<Math.max(120,pose.duration*.35))play(img,{...request,retry:true,elapsed:elapsed+spent});};
  // Invalidated on scene exit/replacement. A late decode cannot animate a
  // different boss or replay a newer hit.
  ticket.timer=setTimeout(()=>{if(pending.get(img)===ticket)pending.delete(img);pendingTickets.delete(ticket);},Math.max(120,pose.duration*.35));
  if(typeof img.decode==='function')img.decode().then(retry,()=>{pendingTickets.delete(ticket);clearTimeout(ticket.timer);if(pending.get(img)===ticket)pending.delete(img)});else img.addEventListener('load',retry,{once:true});
  return false;
 }
 pending.delete(img);prune();
 const old=active.get(img);
 if(mode==='idle'&&active.size)return false;
 if(old&&['phase','intro'].includes(mode)&&['attack','hit','block'].includes(old.mode))return false;
 if(old?.mode==='phase'&&['hit','block'].includes(mode))return false;
 stop(img);while(active.size>=CAP)stop(active.keys().next().value);
 const budget=w.TowerboundAAASpriteMotion,lease=budget?.claimSlot?.(img,mode==='idle'?0:['intro','phase'].includes(mode)?1:2,()=>stop(img));if(budget?.claimSlot&&!lease)return false;
 const parent=img.parentElement,node=d.createElement('span');node.className='tb-boss-rig';node.setAttribute('aria-hidden','true');
 img.classList.add('tb-boss-rig-original');const frozen=freezeSource(img);let b=null;try{b=imageBox(img,parent)}catch(_){}
 if(!b){img.classList.remove('tb-boss-rig-original');thawSource(img,frozen);budget?.releaseSlot?.(lease);return false;}
 Object.assign(node.style,{left:b.x+'px',top:b.y+'px',width:b.width+'px',height:b.height+'px',zIndex:w.getComputedStyle(img).zIndex||'2'});
 node.dataset.bossRigIdentity=p.id;node.dataset.bossRigPose=mode;if(request.impactId)node.dataset.bossImpactReceipt=String(request.impactId);node.dataset.bossRigAction=String(request.action||'');node.dataset.bossRigSerial=String(++serial);if(Number.isSafeInteger(request.eventId))node.dataset.bossRigEvent=String(request.eventId);
 let a;
 try{
  a={...build(node,source,p,img.dataset.bossPartState),node,mode,opacity:img.style.getPropertyValue('opacity'),priority:img.style.getPropertyPriority('opacity'),timer:0,lease,frozen,source,requestedSrc:img.src,parent};
  parent.append(node);active.set(img,a);img.style.setProperty('opacity','0','important');
  const duration=animateParts(a,pose,mode,elapsed,mode==='attack'?pose.duration*.12:0);if(mode==='attack')watchAttackContacts(img,a,pose,request);
  a.timer=setTimeout(()=>stop(img),Math.max(45,duration-elapsed)+70);
  painted++;lastMode=mode;lastId=p.id;return true;
 }catch(_){if(active.has(img))stop(img);else{node.remove();img.classList.remove('tb-boss-rig-original');thawSource(img,frozen);budget?.releaseSlot?.(lease);}return false;}
}
function ghostBounds(actor){
 const img=actor?.querySelector?.('.new-enemy-img');if(!img?.naturalWidth||!img.parentElement)return null;
 const box=imageBox(img,img.parentElement);if(!box)return null;
 const p=img.parentElement.getBoundingClientRect();return {...box,left:p.left+box.x,top:p.top+box.y};
}
function decorateDeath(node,source,fast,damaged=''){
 if(!node||blocked()||!supports(source))return false;
 const p=profileFor(source),pose=poseFrames(p,'death','',1,false,fast);
 try{
  const a=build(node,source,p,damaged);node.dataset.bossRigIdentity=p.id;node.dataset.bossRigPose='death';node.classList.add('tb-boss-rig-death');
  animateParts(a,pose,'death');deaths++;return true;
 }catch(_){node.replaceChildren();node.classList.remove('tb-boss-rig-death');return false;}
}
function event(e){
 const img=e.target,detail=e.detail||{},name=String(detail.className||'');
 if(!img?.matches?.('.tb-perspective-pve .tb-boss-enemy .new-enemy-img'))return;
 const attack=name.startsWith('tb-enemy-attack-'),hit=name==='tb-enemy-hit-react';
 if(!attack&&!hit){if(/death|victory/.test(name))stop(img);return;}
 if(w.TowerboundAAASpriteMotion?.acceptActorReceipt?.(img,detail.eventId)===false)return;
 cancelIdle();
 const reaction=img.dataset.tbReaction,fast=!!img.closest?.('.tb-fast-battle');
 play(img,{mode:attack?'attack':reaction==='block'?'block':'hit',action:detail.bossAction||img.parentElement.dataset.tbBossAction||'attack',critical:reaction==='critical',phase:Number(img.parentElement.dataset.bossPhase)||1,elapsed:detail.elapsed,impactId:detail.impactId,eventId:detail.eventId,fast});
}
function bossKey(boss){return String(boss.index)+'|'+String(boss.mobId||boss.bossArchetype||boss.id||'');}
function queuePhase(key,boss,mode,b){
 const previous=phaseQueue.get(key);if(previous)clearTimeout(previous.timer);
 const ticket={phase:Math.max(1,finite(boss.phase,1)),mode,b,deadline:w.performance.now()+1200,timer:null};
 phaseQueue.set(key,ticket);
 const finish=()=>{if(phaseQueue.get(key)===ticket)phaseQueue.delete(key);};
 const attempt=()=>{
  if(phaseQueue.get(key)!==ticket)return;
  const live=scene===b&&!blocked()&&(b.enemies||[]).find(e=>bossKey(e)===key&&e.alive&&e.hp>0);
  if(!live||Number(live.phase)!==ticket.phase||w.performance.now()>ticket.deadline){finish();return;}
  const img=lastHost?.querySelector('.tb-boss-enemy[data-target="'+Number(live.index)+'"] .new-enemy-img');
  if(img?.complete&&img.naturalWidth&&play(img,{mode:ticket.mode,phase:ticket.phase,fast:!!b.fastBattle})){finish();return;}
  ticket.timer=setTimeout(attempt,150);
 };
 ticket.timer=setTimeout(attempt,150);
}
function sync(host,b){
 prune();lastHost=host;
 if(!host||!b){scene=null;seen.clear();clear();return;}
 if(scene!==b){clear();seen.clear();scene=b;}
 // Static damage is a state presentation, independent of animation settings.
 for(const boss of (b.enemies||[]).filter(e=>e.type==='boss'&&e.alive&&e.hp>0)){
  const img=host.querySelector('.tb-boss-enemy[data-target="'+Number(boss.index)+'"] .new-enemy-img');syncDamage(img);
 }
 if(blocked()){clear();return;}
 for(const boss of (b.enemies||[]).filter(e=>e.type==='boss'&&e.alive&&e.hp>0)){
  const key=bossKey(boss),phase=Math.max(1,finite(boss.phase,1)),prior=seen.get(key);
  seen.set(key,phase);
  if(prior===undefined&&phase!==1||prior!==undefined&&phase<=prior)continue;
  const img=host.querySelector('.tb-boss-enemy[data-target="'+Number(boss.index)+'"] .new-enemy-img');
  const mode=prior===undefined?'intro':'phase';
  // A real phase may begin while the previous hit/strike occupies the rig.
  // Never interrupt a real hit with presentation; allow a single bounded
  // deferred phase pose for the exact still-alive boss and current phase.
  const priorTicket=phaseQueue.get(key);if(priorTicket){clearTimeout(priorTicket.timer);phaseQueue.delete(key);}
  if(img?.complete&&img.naturalWidth){if(!play(img,{mode,phase,fast:!!b.fastBattle})&&mode==='phase')queuePhase(key,boss,mode,b);}
  else if(mode==='phase')queuePhase(key,boss,mode,b);
  else if(img)play(img,{mode,phase,fast:!!b.fastBattle});
 }
 if(b.paused||b.busy||b.actor?.type!=='player'){cancelIdle();for(const [img,a] of active)if(a.mode==='idle')stop(img);return;}
 const round=Number(b.round)||1;if(idleRound===round)return;idleRound=round;cancelIdle();
 idleTimer=setTimeout(()=>{
  idleTimer=0;if(scene!==b||!lastHost?.isConnected||Number(b.round)!==round||b.paused||b.busy||b.actor?.type!=='player'||active.size||phaseQueue.size||blocked())return;
  const boss=(b.enemies||[]).find(e=>e.type==='boss'&&e.alive&&e.hp>0);if(!boss)return;
  const img=lastHost.querySelector('.tb-boss-enemy[data-target="'+Number(boss.index)+'"] .new-enemy-img');
  if(img?.complete&&img.naturalWidth)play(img,{mode:'idle',phase:boss.phase});
 },4200);
}
function status(){prune();return {active:active.size,cap:CAP,painted,lastMode,lastId,deaths,profiles:Object.keys(SOURCES).length,canvas:0,maxLiveLayers:16,brokenReceipts,fragmentActive:fragment?1:0};}
if(d){d.addEventListener('tb:combat-animation',event,true);d.addEventListener('visibilitychange',()=>{if(d.hidden)clear()});w.addEventListener?.('pagehide',clear);w.addEventListener?.('resize',clear,{passive:true});reduce?.addEventListener?.('change',()=>{if(blocked())clear()});}
return Object.freeze({assetKey,profileFor,supports,damageCutFor,syncDamage,partBreak,poseFrames,play,ghostBounds,decorateDeath,sync,clear,status,stopActor,profileIds:Object.freeze(Object.keys(SOURCES))});
});
