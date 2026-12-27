/* TowerBound AAA: bounded actor-local cutout bones for the approved rear-view art.
   No canvas, no frame loop, no game-state mutations, and no new illustrations.
   Legs are grounded; torso and head move independently around authored pivots.
   Unknown creature silhouettes keep their native presentation. */
(function(w,factory){const api=factory(w);if(typeof module==='object'&&module.exports)module.exports=api;else w.TowerboundAAASpriteMotion=api;})(typeof window==='undefined'?globalThis:window,function(w){
'use strict';
const d=w.document;
const BOUNDS=Object.freeze({"female-assassin":[13.47,1.49,84.49,97.59],"female-bishop":[18.98,2.41,82.86,98.39],"female-destroyer":[10.82,3.33,88.78,97.94],"female-dragonkin":[3.27,2.52,91.02,98.28],"female-duelist":[9.18,4.01,85.1,96.33],"female-elemental":[6.73,2.52,87.35,97.82],"female-shaman":[24.69,3.44,90.61,95.99],"male-assassin":[5.88,5.28,78.38,96.79],"male-bishop":[15.15,3.1,77.21,97.13],"male-destroyer":[17.94,6.42,82.65,97.48],"male-dragonkin":[6.76,2.18,76.91,97.36],"male-duelist":[12.65,5.39,89.41,96.56],"male-elemental":[18.09,7.0,81.18,96.33],"male-shaman":[11.91,4.7,76.32,96.33],"female-assassin-bleed":[1.22,0.73,98.78,99.27],"female-assassin-execution":[1.03,0.73,98.97,99.27],"female-assassin-poison":[1.33,0.73,98.5,99.27],"female-bishop-buffs":[1.9,0.73,98.1,99.27],"female-bishop-exorcism":[1.9,0.73,98.1,99.27],"female-bishop-healing":[1.62,0.73,98.38,99.27],"female-destroyer-fists":[1.64,0.73,98.36,99.27],"female-destroyer-greatsword":[1.56,0.73,98.44,99.18],"female-destroyer-wand_shield":[1.15,0.73,98.85,99.27],"female-dragonkin-black_dragon":[1.4,0.73,98.6,99.27],"female-dragonkin-fire_dragon":[1.39,0.73,98.61,99.27],"female-dragonkin-ice_dragon":[1.57,0.73,98.61,99.27],"female-duelist-dual_swords":[1.13,0.73,98.87,99.27],"female-duelist-rapier":[1.53,0.73,98.47,99.27],"female-duelist-sword_shield":[1.32,0.73,98.68,99.27],"female-elemental-darkness":[1.5,0.73,98.5,99.27],"female-elemental-earth":[1.51,0.73,98.49,99.27],"female-elemental-water":[1.51,0.73,98.49,99.27],"female-shaman-dark_gods":[1.74,0.73,98.26,99.27],"female-shaman-nature":[1.67,0.73,98.33,99.27],"female-shaman-spirits":[2.05,0.73,98.17,99.27],"male-assassin-bleed":[1.02,0.79,98.98,99.21],"male-assassin-execution":[1.02,0.79,98.98,99.21],"male-assassin-poison":[1.02,0.78,98.98,99.22],"male-bishop-buffs":[1.4,0.73,98.6,99.27],"male-bishop-exorcism":[1.39,0.73,98.61,99.27],"male-bishop-healing":[1.23,0.73,98.77,99.27],"male-destroyer-fists":[1.12,0.73,98.88,99.27],"male-destroyer-greatsword":[1.02,0.81,98.98,99.19],"male-destroyer-wand_shield":[1.02,0.78,98.98,99.22],"male-dragonkin-black_dragon":[1.2,0.73,98.8,99.27],"male-dragonkin-fire_dragon":[1.19,0.73,98.81,99.27],"male-dragonkin-ice_dragon":[1.19,0.73,98.81,99.27],"male-duelist-dual_swords":[1.03,0.73,98.97,99.27],"male-duelist-rapier":[1.13,0.73,98.87,99.27],"male-duelist-sword_shield":[1.02,0.73,98.98,99.27],"male-elemental-darkness":[1.3,0.73,98.7,99.27],"male-elemental-earth":[1.28,0.73,98.72,99.27],"male-elemental-water":[1.31,0.73,98.69,99.27],"male-shaman-dark_gods":[1.31,0.73,98.69,99.27],"male-shaman-nature":[1.24,0.73,98.76,99.27],"male-shaman-spirits":[1.31,0.73,98.69,99.27]});
// Manually traced on the original approved illustrations (% of source image).
// Each polygon encloses the visible right arm AND its held weapon. Arm profiles
// are deliberately absent for cloaks, hidden limbs, staffs crossing the body,
// and other silhouettes where separation would invent missing anatomy.
const ARMS=Object.freeze({
 'male-assassin':{pivot:[65,25],points:[[57,20],[67,18],[74,24],[74,36],[78,40],[80,55],[79,60],[72,60],[72,54],[70,48],[67,44],[64,39],[62.5,35],[61.5,31],[59,27]]},
 'male-assassin-bleed':{pivot:[65,25],points:[[54,21],[59,15],[67,14],[73,22],[72,34],[76,37],[80,55],[100,64],[100,71],[87,72],[78,60],[74,60],[70,57],[68.5,52.4],[70,50],[72,49],[69,45],[65,40],[63,35],[61,30],[58,26]]},
 'male-assassin-poison':{pivot:[67,26],points:[[60,19],[80,18],[89,30],[100,55],[100,86],[89,81],[74,59],[70,55],[68,47],[66,42],[63,35],[60,28]]},
 'male-assassin-execution':{pivot:[67,26],points:[[60,18],[81,17],[91,35],[100,57],[100,91],[90,83],[74,60],[71,54],[69,48],[65,40],[62,33],[60,26]]},
 'male-duelist':{pivot:[67,24],points:[[60,17],[79,16],[88,28],[100,64],[94,73],[82,65],[74,55],[71,48],[68,40],[63,31],[60,24]]},
 'male-duelist-dual_swords':{pivot:[64,22],points:[[58,14],[78,15],[87,30],[100,66],[100,91],[91,85],[74,61],[68,55],[66,48],[64,39],[61,31],[58,22]]},
 'female-duelist-dual_swords':{pivot:[64,23],points:[[58,14],[78,15],[86,30],[100,64],[100,87],[91,82],[73,61],[68,54],[66,48],[64,39],[60,31],[58,22]]},
 'male-elemental':{pivot:[64,25],points:[[58,17],[78,16],[88,31],[94,51],[90,59],[81,60],[75,55],[71,48],[68,40],[63,32],[58,25]]},
 'male-destroyer':{pivot:[66,23],points:[[58,14],[83,13],[89,28],[96,53],[88,64],[74,65],[73.5,55],[70,51],[68.5,46],[69,39],[65,32],[58,23]]},
 'female-destroyer-fists':{pivot:[65,20],points:[[55,12],[80,10],[88,26],[88,30],[100,34],[100,57],[81,58],[80,52],[76,45],[70,39],[65,34],[63,28],[58,23],[55,20]]}
});
// Only silhouettes inspected in native contact/follow-through are released.
const RELEASED_ARM_PROFILES=new Set(['male-assassin','male-assassin-bleed','male-assassin-poison','male-assassin-execution','male-duelist','male-duelist-dual_swords','female-duelist-dual_swords','male-elemental','male-destroyer','female-destroyer-fists']);
const CLASSES=Object.freeze({
 assassin:{kind:'dagger',symbol:'blood',color:'#ef7189',wind:-7,strike:11,follow:4,head:-4,hip:.53,neck:.25}, 
 destroyer:{kind:'shockwave',symbol:'axe',color:'#ffcb86',wind:-8,strike:9,follow:3,head:-3,hip:.52,neck:.22},
 dragonkin:{kind:'breath',symbol:'fireball',color:'#ff985f',wind:-6,strike:10,follow:2,head:5,hip:.53,neck:.23},
 bishop:{kind:'seal',symbol:'arcane',color:'#ffe3a2',wind:4,strike:-6,follow:-2,head:-4,hip:.54,neck:.28},
 duelist:{kind:'cross',symbol:'axe',color:'#fbe3c2',wind:-5,strike:9,follow:-4,head:-3,hip:.53,neck:.22},
 elemental:{kind:'vortex',symbol:'lightning',color:'#91dfff',wind:4,strike:-8,follow:-2,head:-5,hip:.53,neck:.26},
 shaman:{kind:'roots',symbol:'nature',color:'#b8ee89',wind:-5,strike:7,follow:3,head:4,hip:.54,neck:.25}
});
const BRANCH=Object.freeze({
 'assassin.poison':['poison','#a7e977',7,-4],'assassin.execution':['blood','#fb8b80',12,-5],'assassin.bleed':['blood','#f56084',10,-4],
 'destroyer.fists':['axe','#ffdd8f',9,-4],'destroyer.greatsword':['axe','#ffc27e',12,-3],'destroyer.wand_shield':['arcane','#a8ccf6',6,-2],
 'dragonkin.black_dragon':['moon','#b09ae8',10,3],'dragonkin.fire_dragon':['fireball','#ffa15c',10,5],'dragonkin.ice_dragon':['ice-bolt','#a9eaff',8,-3],
 'bishop.buffs':['arcane','#ffe1a3',-6,-3],'bishop.healing':['nature','#c5f3b2',-5,-3],'bishop.exorcism':['lightning','#fff0ad',-8,-4],
 'duelist.dual_swords':['axe','#e4d7ff',11,-4],'duelist.rapier':['lightning','#e4f8ff',9,-3],'duelist.sword_shield':['axe','#f2ca8b',6,-2],
 'elemental.darkness':['moon','#c8a9ff',-10,-4],'elemental.water':['ice-bolt','#86dbfc',-7,-3],'elemental.earth':['nature','#cbb37c',-6,-3],
 'shaman.dark_gods':['skull','#c0a3ed',9,4],'shaman.nature':['nature','#abdf8b',7,4],'shaman.spirits':['arcane','#c3f5d9',-6,-3]
});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(x,f=0)=>Number.isFinite(Number(x))?Number(x):f;
function effectProfile(classId,branch){const x=CLASSES[classId];if(!x)return null;const p=BRANCH[classId+'.'+branch];return p?{...x,symbol:p[0],color:p[1],strike:p[2],head:p[3]}:{...x};}
function profileFor(src,options={}){
 const key=String(src||'').split(/[?#]/)[0].split('/').pop()?.replace(/\.[^.]+$/,'')||'';
 const hero=!!options.hero;let bounds=BOUNDS[key],who=options.classId||key.match(/(?:female|male)-([a-z]+)/)?.[1];
 if(hero&&!bounds)return null;
 // Only humanoid morphologies are safe without hand-annotated creature anatomy.
 if(!hero&&(!['tank','melee','ranged','healer','poison','saboteur','caster','boss'].includes(options.morphology)||/wolf|spider|wyrm|imp|beast|bat|hound|slime/i.test(key)))return null;
 if(!bounds)bounds=[10,4,90,96]; 
 const [left,top,right,bottom]=bounds,span=right-left,height=bottom-top;
 if(span<15||height<35)return null;
 const x=CLASSES[who]||{hip:.54,neck:.24},cx=(left+right)/2;
 // Staff/shield silhouettes extend laterally. Only the central hood/head is 
 // isolated; outer pixels are owned by the torso, never independently severed.
 const hip=clamp(top+height*x.hip,40,75),neck=clamp(top+height*x.neck,12,hip-14);
 const headWidth=clamp(span*.23,18,38);
 return {cx,hip,neck,headLeft:cx-headWidth/2,headRight:cx+headWidth/2,bottom,hero,key,arm:hero&&RELEASED_ARM_PROFILES.has(key)?ARMS[key]:null};
}
// Small authored angles stay within the inspected weapon-hand masks.
// Different preparation/contact/recovery beats are not shared across every
// weapon: quick dagger/rapier thrusts, alternating cuts and heavy swings.
const ARM_BEATS=Object.freeze({
 'assassin.bleed':[[.20,-8],[.39,11],[.55,-4],[.68,9],[.82,3]],
 'assassin.poison':[[.16,-5],[.36,8],[.57,5],[.73,2]],
 'assassin.execution':[[.27,-10],[.55,13],[.73,6]],
 'duelist.dual_swords':[[.22,-7],[.39,12],[.57,-5],[.72,10]],
 'duelist.rapier':[[.18,-4],[.35,7],[.50,9],[.70,2]],
 'duelist.sword_shield':[[.23,-5],[.47,9],[.76,3]],
 'destroyer.greatsword':[[.28,-10],[.55,13],[.78,5]],
 'destroyer.fists':[[.17,-6],[.35,11],[.57,5],[.70,1]],
 'destroyer.wand_shield':[[.20,-3],[.45,7],[.72,2]],
 assassin:[[.21,-7],[.41,12],[.68,3]],duelist:[[.22,-7],[.44,11],[.71,3]],destroyer:[[.27,-10],[.52,13],[.77,5]],
 bishop:[[.28,-4],[.49,8],[.71,2]],dragonkin:[[.24,-8],[.46,12],[.73,4]],elemental:[[.25,-5],[.49,10],[.72,5]],shaman:[[.27,-7],[.51,10],[.76,3]]
});
const transform=(deg,x=0,y=0)=>deg||x||y?'translate('+x+'%, '+y+'%) rotate('+deg+'deg)':'none';
function poseFrames(classId,mode,branch,enemy=false){
 const p=effectProfile(classId,branch)||{wind:-4,strike:6,follow:2,head:-2};
 const dir=enemy?-1:1, frame=(offset,deg,x,y)=>({offset,transform:transform(deg*dir,x*dir,y)});
 // Shoulder/waist lean with grounded boots; no whole-sprite slide or false hit.
 if(mode==='evade')return {torso:[frame(0,0,0,0),frame(.16,-5,-.4,.4),frame(.36,-11,-1.7,1.4),frame(.66,-4,-.6,.4),frame(1,0,0,0)],head:[frame(0,0,0,0),frame(.22,4,-.3,1),frame(.43,9,-.6,1.4),frame(.72,2,0,.2),frame(1,0,0,0)],arm:[frame(0,0,0,0),frame(.18,-3,0,0),frame(.43,-12,.2,.4),frame(.75,-3,0,0),frame(1,0,0,0)]};
 if(mode==='hit')return {torso:[frame(0,0,0,0),frame(.23,-4,-1,1),frame(.58,2,0,0),frame(1,0,0,0)],head:[frame(0,0,0,0),frame(.28,4,0,0),frame(.62,-1,0,0),frame(1,0,0,0)],arm:[frame(0,0,0,0),frame(.23,-3,0,0),frame(.67,2,0,0),frame(1,0,0,0)]};
 const t=enemy?Math.min(7,Math.abs(p.strike)):p.strike;
 const beats=!enemy&&(ARM_BEATS[classId+'.'+branch]||ARM_BEATS[classId])||[[.24,-9],[.48,13],[.72,4]];
 return {torso:[frame(0,0,0,0),frame(.24,p.wind*.72,-.5,.4),frame(.48,t*.72,1.3,-1),frame(.7,p.follow*.7,.6,-.4),frame(1,0,0,0)],
 head:[frame(0,0,0,0),frame(.28,-p.head*.5,0,0),frame(.51,p.head*.8,.25,-.2),frame(.76,p.head*.3,.1,0),frame(1,0,0,0)],arm:[frame(0,0,0,0),...beats.map(([offset,rotation])=>frame(offset,rotation,0,0)),frame(1,0,0,0)]};
}
const active=new Map(),CAP=2;let serial=0,painted=0,lastHost=null;
const selector='#tbRpg .tb-perspective-pve .new-hero-stage-img,#tbRpg .tb-perspective-pve .new-enemy-img';
const motion=w.matchMedia?.('(prefers-reduced-motion: reduce)');
const blocked=()=>!d||d.hidden||motion?.matches||d.body?.matches('.tbp-low-effects,.tbv2199-low')||w.TowerboundRework?.state?.account?.settings?.disable_particles===true||typeof w.Element?.prototype.animate!=='function';
function stop(img){const a=active.get(img);if(!a)return;active.delete(img);clearTimeout(a.timer);a.clips.forEach(c=>{try{c.cancel()}catch(_){}});a.node.remove();img.classList.remove('tb-aaa-segment-original');if(a.opacityValue)img.style.setProperty('opacity',a.opacityValue,a.opacityPriority);else img.style.removeProperty('opacity');}
function clear(){for(const img of [...active.keys()])stop(img);}
function prune(){for(const img of [...active.keys()])if(!img.isConnected)stop(img);}
function objectRect(img,parent){
 const r=img.getBoundingClientRect(),p=parent.getBoundingClientRect(),iw=img.naturalWidth,ih=img.naturalHeight;
 if(!iw||!ih||r.width<=0||r.height<=0||p.width<=0||p.height<=0)return null;
 const scale=Math.min(r.width/iw,r.height/ih),width=iw*scale,height=ih*scale;
 const pos=w.getComputedStyle(img).objectPosition.split(/\s+/),pct=(v)=>v==='left'||v==='top'?0:v==='right'||v==='bottom'?1:v?.endsWith('%')?clamp(parseFloat(v)/100,0,1):.5;
 const x=(r.left-p.left)+(r.width-width)*pct(pos[0]),y=(r.top-p.top)+(r.height-height)*pct(pos[1]||pos[0]);
 return [x,y,width,height].every(Number.isFinite)&&width>18&&height>32?{x,y,width,height}:null;
}
const px=v=>Math.round(v*100)/100+'%';
const pair=p=>px(p[0])+' '+px(p[1]);
const polygon=points=>'polygon('+points.map(pair).join(',')+')';
function armHole(arm){
 // Cut away original arm pixels below the shoulder pivot. A narrow proximal
 // overlap keeps the natural attachment hidden inside the shoulder armour.
 const line=arm.pivot[1]+1.4,source=arm.points,out=[];
 for(let i=0;i<source.length;i++){
  const a=source[i],b=source[(i+1)%source.length],ain=a[1]>=line,bin=b[1]>=line;
  if(ain)out.push(a);if(ain!==bin){const t=(line-a[1])/(b[1]-a[1]);out.push([a[0]+(b[0]-a[0])*t,line]);}
 }
 if(out.length<3)return null;
 const shape='polygon(evenodd,0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,'+out.map(pair).join(',')+','+pair(out[0])+',0% 0%)';
 return w.CSS?.supports?.('clip-path',shape)?shape:null;
}
function makeLayer(parent,src,cls,mask,origin,cut){
 const n=d.createElement(cut?'span':'i');n.className='tb-aaa-motion-part '+cls;
 n.style.clipPath=mask;n.style.transformOrigin=origin;parent.append(n);
 let art=n;
 if(cut){art=d.createElement('i');art.className='tb-aaa-motion-part tb-aaa-motion-cut';art.style.clipPath=cut;n.append(art);}
 art.style.backgroundImage='url("'+String(src).replace(/["\\\r\n]/g,'')+'")';return n;
}
function attach(img,profile){
 if(blocked()||!img?.isConnected||!img.complete||!img.naturalWidth)return null;
 prune();stop(img);
 while(active.size>=CAP)stop(active.keys().next().value);
 const parent=img.parentElement;if(!parent)return null;
 const node=d.createElement('span');node.className='tb-aaa-motion-rig';node.setAttribute('aria-hidden','true');node.dataset.rigMode='articulated';node.dataset.rigSerial=String(++serial);
 // Freeze the source pose while measuring the sprite's true object-fit bounds.
 // Restore it immediately if this image does not have measurable geometry.
 img.classList.add('tb-aaa-segment-original');
 const box=objectRect(img,parent);if(!box){img.classList.remove('tb-aaa-segment-original');return null;}
 Object.assign(node.style,{left:box.x+'px',top:box.y+'px',width:box.width+'px',height:box.height+'px',zIndex:w.getComputedStyle(img).zIndex||'2'});
 const source=img.currentSrc||img.src,p=profile,h=px(p.hip),n=px(p.neck),l=px(p.headLeft),r=px(p.headRight),overlap=px(Math.max(0,p.hip-2.8)),cut=p.arm?armHole(p.arm):null;
 const low=makeLayer(node,source,'tb-aaa-motion-legs','polygon(0 '+overlap+',100% '+overlap+',100% 100%,0 100%)','50% '+h,cut);
 const upper=d.createElement('span');upper.className='tb-aaa-motion-upper';upper.style.transformOrigin=px(p.cx)+' '+h;node.append(upper);
 // Notched torso preserves both sides of long weapons near the head. Lower
 // band overlaps slightly to prevent a transparent hip seam in contact pose.
 const mask='polygon(0 0,'+l+' 0,'+l+' '+n+','+r+' '+n+','+r+' 0,100% 0,100% '+h+',0 '+h+')';
 makeLayer(upper,source,'tb-aaa-motion-torso',mask,px(p.cx)+' '+h,cut);
 const head=makeLayer(upper,source,'tb-aaa-motion-head','polygon('+l+' 0,'+r+' 0,'+r+' '+px(p.neck+1.5)+','+l+' '+px(p.neck+1.5)+')',px(p.cx)+' '+n);
 const arm=cut?makeLayer(upper,source,'tb-aaa-motion-arm',polygon(p.arm.points),pair(p.arm.pivot)):null;
 if(arm)node.dataset.rigMode='articulated-arm';
 parent.append(node);const opacityValue=img.style.getPropertyValue('opacity'),opacityPriority=img.style.getPropertyPriority('opacity');img.style.setProperty('opacity','0','important');const a={node,clips:[],head,upper,low,arm,timer:0,opacityValue,opacityPriority};active.set(img,a);painted++;return a;
}
function onAnimation(e){
 const img=e.target;if(!img?.matches?.(selector)||blocked())return;
 const hero=img.classList.contains('new-hero-stage-img'),parent=img.parentElement,name=String(e.detail?.className||'');
 const attack=hero?name.startsWith('tb-attack-'):name.startsWith('tb-enemy-attack-'),hit=/tb-(?:hero|enemy)-hit-react/.test(name),evade=hero&&name==='tb-hero-evade';
 if(!attack&&!hit&&!evade){if(/death|victory/.test(name))stop(img);return;}
 // If the original receipt is already half spent, preserve native fallback
 // rather than adding a late pose to a slow mobile frame.
 if(finite(e.detail?.elapsed)>Math.max(160,finite(e.detail?.duration,400)*.5))return;
 const classId=parent?.dataset.heroClass||'',branch=parent?.dataset.heroBranch||e.detail?.branch||'';
 const profile=profileFor(img.currentSrc||img.src,{hero,classId,morphology:e.detail?.morphology});
 if(!profile)return;
 // A queue-driven enemy action can arrive immediately after the renderer
 // replaces its <img>; cached pixels may still be decoding. Wait once for that
 // existing source, never animate a detached/changed image or extend gameplay.
 if(!img.complete||!img.naturalWidth){
  if(e.detail?.aaaDecodeRetry)return;
  const started=w.performance.now(),src=img.src,detail={...e.detail};
  const retry=()=>{const spent=w.performance.now()-started;if(img.isConnected&&img.src===src&&img.naturalWidth&&spent<Math.max(120,finite(detail.duration,400)*.35))onAnimation({target:img,detail:{...detail,elapsed:finite(detail.elapsed)+spent,aaaDecodeRetry:true}});};
  if(typeof img.decode==='function')img.decode().then(retry,()=>{});else img.addEventListener('load',retry,{once:true});
  return;
 }
 const a=attach(img,profile);if(!a)return;
 const mode=evade?'evade':attack?'attack':'hit',frames=poseFrames(classId,mode,branch,!hero);
 const duration=clamp(finite(e.detail?.duration,attack?600:400),250,850),elapsed=clamp(finite(e.detail?.elapsed),0,duration-50);
 try{for(const [part,keys] of [[a.upper,frames.torso],[a.head,frames.head],...(a.arm?[[a.arm,frames.arm]]:[])]){
  const clip=part.animate(keys,{duration,easing:'linear',fill:'both'});clip.currentTime=Math.max(elapsed,attack?duration*.10:0);a.clips.push(clip);
 }}catch(_){stop(img);return;}
 a.node.dataset.rigPose=mode;a.node.dataset.rigClass=classId||e.detail?.morphology||'enemy';
 a.timer=setTimeout(()=>stop(img),Math.max(50,duration-elapsed)+70);
}
function evade(img){if(!img?.isConnected||blocked())return false;onAnimation({target:img,detail:{className:'tb-hero-evade',duration:460,elapsed:0}});return true;}
function sync(host){
 if(host!==lastHost){prune();lastHost=host;}
 if(!host||blocked())clear();
}
function status(){prune();return {active:active.size,cap:CAP,painted,canvas:0,maxParts:CAP*4};}
if(d){d.addEventListener('tb:combat-animation',onAnimation,true);d.addEventListener('visibilitychange',()=>{if(d.hidden)clear()});w.addEventListener?.('pagehide',clear);motion?.addEventListener?.('change',()=>{if(blocked())clear()});w.addEventListener?.('resize',clear,{passive:true});}
return Object.freeze({profileFor,poseFrames,effectProfile,evade,sync,clear,status});
});
