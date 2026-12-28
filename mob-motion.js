/* TowerBound mob-only cutout motion. The existing approved creature pixels are
   partitioned into 2–3 local moving pieces and one stationary support. No canvas,
   gameplay state or permanent frame loop. One live mob rig, one idle ticket. */
(function(w,factory){const api=factory(w);if(typeof module==='object'&&module.exports)module.exports=api;else w.TowerboundMobMotion=api;})(typeof window==='undefined'?globalThis:window,function(w){
'use strict';
const d=w.document,point=(name,pivot,points,side=1)=>({name,pivot,points,side});
const profile=(kind,contact,force,pieces,death)=>({kind,contact,force,pieces,death});
const h=(kind,contact,force,cx,hip,l,r,neck,death)=>{
 const body=point('body',[cx,hip],[[0,0],[l,0],[l,neck],[r,neck],[r,0],[100,0],[100,hip],[0,hip]]);
 // Keep a narrow planted waist seam and nest the head in its moving upper
 // body. The proximal overlap is static, not a second moving silhouette.
 body.hole=body.points.map(([x,y])=>[x,y===hip?hip-4:y]);
 const head=point('head',[cx,neck],[[l,0],[r,0],[r,neck+2],[l,neck+2]]);
 head.hole=[[l,0],[r,0],[r,neck],[l,neck]];
 return {...profile(kind,contact,force,[body,head],death),nestedHead:true};
};
const limb=(kind,contact,force,cx,l,r,neck,pivot,points,death,side=1)=>profile(kind,contact,force,[
 point('head',[cx,neck],[[l,0],[r,0],[r,neck],[l,neck]]),point('limb',pivot,points,side)
],death);
const wings=(contact,force,lp,left,rp,right)=>profile('wing',contact,force,[point('wing',lp,left,-1),point('wing',rp,right,1)],'wing');
const quad=(kind,contact,force,headPivot,head,bodyPivot,body)=>{
 const skull=point('head',headPivot,head),trunk=point('body',bodyPivot,body);
 // Preserve fur/vertebrae at the tops of the real grounded fore/hind legs.
 skull.hole=head.map(([x,y])=>[x,y>headPivot[1]+13?y-3:y]);
 trunk.hole=body.map(([x,y])=>[x,y>bodyPivot[1]+2?y-4:y]);
 return profile(kind,contact,force,[skull,trunk],'beast');
};
// Manually calibrated on the actual source coordinates. Large blades that
// cross a body are left attached to the torso; only visibly separable limb
// silhouettes get their own pivot. Percentages follow the entire source art.
const NAMED=Object.freeze({
 'shadow-goblin':limb('swift',.38,1.02,52,34,65,33,[64,36],[[63,30],[78,40],[83,59],[82,73],[75,75],[66,60],[64,48]],'swift'),
 'grave-archer':limb('bow',.43,.93,55,47,65,26,[50,30],[[0,0],[46,0],[46,25],[50,32],[44,40],[35,66],[0,66]],'swift',-1),
 'ash-imp':wings(.36,1.07,[43,41],[[0,5],[31,6],[42,20],[46,33],[43,51],[30,50],[18,39],[0,36]],[59,41],[[59,34],[67,20],[83,6],[100,5],[100,39],[79,45],[66,51],[59,49]]),
 'ash-imp-alt':wings(.35,.91,[43,35],[[12,3],[30,10],[44,19],[47,34],[41,45],[31,43],[22,32],[12,26]],[61,35],[[62,24],[69,10],[95,0],[94,25],[83,39],[68,45],[61,42]]),
 'ash-wolf':quad('pounce',.31,1.12,[42,37],[[0,0],[44,0],[44,32],[41,46],[42,57],[28,62],[0,62]],[67,53],[[44,0],[100,0],[100,55],[82,61],[68,62],[52,60],[42,57],[41,46],[44,32]]),
 'cursed-alchemist':h('caster',.47,.84,51,58,39,62,24,'specter'),
 'plague-witch':limb('caster',.52,.98,48,37,58,26,[60,35],[[59,28],[70,32],[81,37],[86,42],[86,46],[68,48],[58,45]],'specter'),
 'swamp-reaper':h('reaper',.48,.96,48,61,37,58,25,'heavy'),
 'spider-matron':profile('claw',.35,1.04,[
 point('body',[48,51],[[25,24],[55,22],[68,35],[69,49],[59,60],[43,60],[32,53],[25,44]]),
 point('limb',[69,48],[[70,35],[85,37],[100,52],[100,79],[90,78],[83,60],[76,54],[70,54]])
 ],'crawler'),
 'blind-monk':h('staff',.41,.94,54,57,43,62,23,'swift'),
 'rune-golem':limb('heavy',.55,1.11,53,36,67,26,[72,27],[[70,20],[87,24],[97,38],[97,62],[86,67],[72,59],[69,47]],'heavy'),
 'stone-minotaur':limb('heavy',.51,1.03,49,35,66,29,[68,32],[[67,24],[81,31],[83,47],[77,65],[68,70],[61,62],[66,48]],'heavy'),
 'root-colossus':limb('heavy',.58,1.17,54,37,71,29,[72,31],[[70,25],[87,34],[92,57],[86,83],[71,82],[66,67],[70,49]],'heavy'),
 'abyss-knight':h('blade',.44,.95,55,61,44,64,23,'heavy'),
 'soul-harvester':h('reaper',.54,.87,51,58,42,61,24,'specter'),
 'void-hunter':h('swift',.34,1.09,53,59,42,64,25,'swift'),
 'bone-warden':h('blade',.46,.86,51,57,39,63,26,'heavy'),
 'crimson-executioner':h('reaper',.57,1.08,48,59,38,61,24,'heavy'),
 'cursed-knight':h('blade',.49,.89,49,59,38,60,25,'heavy'),
 'forest-horror':limb('heavy',.50,1.13,52,37,69,26,[75,34],[[70,25],[87,32],[96,50],[89,76],[75,76],[66,60],[71,46]],'heavy'),
 'phantom-duelist':h('swift',.33,.82,53,58,43,61,24,'specter'),
 'image_4':limb('pounce',.39,.88,57,51,66,50,[42,32],[[26,18],[42,18],[46,38],[42,50],[40,79],[25,80],[25,57]],'beast',-1),
 'image_8':h('heavy',.57,.79,50,59,43,61,35,'heavy'),
 'image_10':h('caster',.53,.81,49,60,39,58,27,'specter'),
 'image_17':limb('staff',.55,.83,48,38,58,27,[62,36],[[61,12],[75,10],[75,95],[63,95],[57,46]],'specter',1)
});
const SENTRIES=Object.freeze([
 limb('caster',.50,.88,46,26,63,31,[35,37],[[0,39],[33,32],[41,42],[35,53],[29,84],[0,91]],'specter',-1),
 quad('pounce',.30,.98,[35,38],[[0,0],[41,0],[42,34],[38,54],[20,59],[0,59]],[65,48],[[41,0],[100,0],[100,57],[84,59],[64,57],[49,59],[38,54],[42,34]]),
 limb('staff',.46,.96,53,34,71,25,[35,40],[[0,18],[34,22],[43,35],[38,46],[26,77],[0,78]],'specter',-1),
 profile('crawler',.53,1.14,[point('body',[50,66],[[17,0],[82,0],[83,62],[69,72],[31,72],[17,63]]),point('limb',[84,64],[[83,59],[99,60],[100,94],[88,93],[84,81]],1)],'crawler'),
 h('reaper',.56,1.01,57,61,41,70,26,'heavy'),
 limb('caster',.51,.99,39,25,57,28,[31,37],[[0,15],[29,17],[36,34],[30,47],[0,42]],'specter',-1),
 profile('claw',.42,1.15,[point('limb',[30,54],[[0,40],[22,43],[35,56],[28,77],[24,100],[0,100]],-1),point('limb',[58,61],[[42,58],[67,53],[79,74],[65,100],[30,100],[31,81]],1)],'crawler'),
 limb('heavy',.59,1.05,46,28,64,28,[34,43],[[0,41],[32,35],[44,48],[31,82],[17,98],[0,89]],'heavy',-1),
 h('staff',.40,.92,57,56,41,67,28,'heavy'),
 limb('caster',.48,1.06,54,30,80,30,[35,42],[[0,30],[30,30],[45,39],[31,55],[26,76],[0,77]],'specter',-1),
 h('caster',.50,.82,52,61,38,66,27,'specter'),
 limb('heavy',.60,1.15,50,37,66,25,[22,40],[[0,28],[23,31],[33,49],[30,71],[16,88],[0,80]],'heavy',-1),
 h('heavy',.52,1.20,52,58,40,67,24,'heavy'),
 h('specter',.49,.90,50,58,34,64,26,'specter'),
 profile('dragon',.40,.63,[{...point('wing',[49,33],[[43,0],[100,0],[100,61],[78,59],[61,48],[54,41],[43,35]],1),hole:[[46,0],[100,0],[100,61],[78,59],[61,48],[56,41],[47,34]]},{...point('head',[30,47],[[0,14],[18,10],[34,32],[30,46],[23,58],[11,68],[0,68]],-1),hole:[[0,14],[18,10],[30,30],[26,45],[20,55],[10,66],[0,66]]}],'wing'),
 h('blade',.52,1.07,52,61,37,66,25,'heavy'),
 profile('orb',.56,.81,[point('limb',[36,39],[[0,0],[36,0],[43,24],[32,43],[29,64],[0,64]],-1),point('limb',[56,57],[[29,64],[49,55],[76,61],[94,81],[97,100],[24,100]],1)],'orb'),
 limb('bow',.42,1.01,40,28,53,26,[59,29],[[53,0],[99,0],[100,60],[73,59],[56,41]],'swift',1),
 profile('mantis',.37,.83,[point('head',[55,29],[[29,0],[68,0],[72,25],[61,34],[43,34],[30,25]]),{...point('limb',[39,39],[[0,22],[30,23],[43,39],[35,49],[20,47],[10,54],[10,65],[0,68]],-1),hole:[[0,22],[30,23],[39,35],[33,45],[20,47],[10,54],[10,65],[0,68]]}],'crawler'),
 h('caster',.45,.85,51,58,37,69,26,'specter')
]);
function sourceKey(src){return String(src||'').split(/[?#]/)[0].split('/').pop()?.replace(/\.[^.]+$/,'')||'';}
function profileFor(src,identity){
 const key=sourceKey(src),id=String(identity||'').toLowerCase().replace(/_/g,'-');
 let p=null,name='';
 const sentry=id.match(/^sentry-([0-9]|1[0-9])$/);
 if(sentry&&key===String(Number(sentry[1])).padStart(2,'0')){name=id;p=SENTRIES[Number(sentry[1])];}
 else if(key==='image_11'){name='ash-imp';p=NAMED[name];}
 else if(key==='ash-imp'){name='ash-imp-alt';p=NAMED[name];}
 else if(NAMED[key]){name=key;p=NAMED[key];}
 return p?{...p,key:name}:null;
}
function supports(src,id){return !!profileFor(src,id);}
const STYLE=Object.freeze({
 swift:[-7,10,-4,4],blade:[-8,11,3,3],reaper:[-7,12,4,4],staff:[-6,9,2,3],caster:[4,-7,-3,4],heavy:[-3,6,3,2],bow:[-5,8,2,4],
 wing:[-8,12,-4,3],pounce:[-8,12,2,5],claw:[-5,11,4,5],crawler:[-4,9,2,3],dragon:[-7,11,4,4],specter:[4,-6,3,4],orb:[6,-8,2,3],mantis:[-6,12,-3,5]
});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const round=x=>Math.round(x*100)/100;
function actionAccent(action){
 if(action==='boss_double')return {id:'double',timing:-.045,force:1.04,reach:1.12};
 if(['boss_heavy','boss_quake'].includes(action))return {id:'heavy',timing:.06,force:1.16,reach:1.1};
 if(action==='adaptive_feint')return {id:'feint',timing:-.07,force:.85,reach:1.25};
 if(['bleed','boss_bleed'].includes(action))return {id:'slash',timing:-.025,force:1.08,reach:1.2};
 if(['poison','boss_poison','boss_hex'].includes(action))return {id:'venom',timing:.045,force:.9,reach:.65};
 return {id:'normal',timing:0,force:1,reach:1};
}
// Existing art-specific contact/force stays authoritative. These family
// profiles shape anticipation and recoil; secondary arcs are recovery only,
// never a fabricated second strike or a second damage cue.
const FAMILY_DIRECTION=Object.freeze({
 swift:{load:.12,hold:.06,settle:.21,overshoot:.26},blade:{load:.18,hold:.08,settle:.24,overshoot:.16},
 reaper:{load:.24,hold:.09,settle:.24,overshoot:.22},heavy:{load:.25,hold:.12,settle:.22,overshoot:.10},
 pounce:{load:.20,hold:.06,settle:.21,overshoot:.28},wing:{load:.17,hold:.07,settle:.23,overshoot:.35},
 claw:{load:.17,hold:.09,settle:.23,overshoot:.27},crawler:{load:.24,hold:.08,settle:.22,overshoot:.18},
 dragon:{load:.21,hold:.10,settle:.25,overshoot:.20},mantis:{load:.14,hold:.07,settle:.22,overshoot:.30},
 bow:{load:.23,hold:.10,settle:.23,overshoot:.16},staff:{load:.24,hold:.10,settle:.22,overshoot:.20},
 caster:{load:.22,hold:.11,settle:.22,overshoot:.20},specter:{load:.24,hold:.10,settle:.22,overshoot:.24},orb:{load:.24,hold:.10,settle:.22,overshoot:.20}
});
function poseFrames(p,mode,reaction,action){
 const s=STYLE[p.kind]||STYLE.blade,direction=FAMILY_DIRECTION[p.kind]||FAMILY_DIRECTION.blade,accent=mode==='attack'?actionAccent(action):actionAccent(),contact=clamp(p.contact+accent.timing,.30,.58),force=p.force*accent.force;
 return p.pieces.map((part,index)=>{
  const side=part.side||1,head=part.name==='head',body=part.name==='body'||part.name==='torso',wing=part.name==='wing';
  // Different joints lead contact at distinct times. Feet/support are not animated.
  const power=force*(head?.48:body?.54:p.kind==='dragon'||p.kind==='mantis'||p.kind==='crawler'?.74:1),sign=wing?side:-side;
  const frame=(offset,angle,x=0,y=0)=>({offset:round(clamp(offset,0,1)),transform:(!angle&&!x&&!y)?'none':'translate('+round(x)+'%, '+round(y)+'%) rotate('+round(angle*power*sign)+'deg)'});
  if(mode==='idle'){
   const mid=.43+(index%2)*.07,angle=(body?1.5:head?2.3:wing?3.5:1.9)*(p.kind==='heavy'?.6:1);
   // Bird/wyrm wing feather adjustment versus grounded body breathing.
   if(wing)return [frame(0,0),frame(.20+index*.04,-angle*.3),frame(mid,angle,0,-.35),frame(.73+index*.04,-angle*.52),frame(1,0)];
   return [frame(0,0),frame(mid,angle,0,body?-.65:0),frame(.78,-angle*.3,0,0),frame(1,0)];
  }
  if(mode==='hit'){
   const impact=(reaction==='critical'?1.35:reaction==='block'?.6:1)*(p.kind==='heavy'?.6:1),kick=s[3]*impact;
   if(reaction==='poison')return [frame(0,0),frame(.18+index*.025,kick*.42,0,.2),frame(.36,-kick*.35,-.1,.12),frame(.55,kick*.32,0,.12),frame(.72,-kick*.13),frame(1,0)];
   if(reaction==='bleed')return [frame(0,0),frame(.13+index*.025,kick*1.12,head?.8:.4,.45),frame(.30,kick*.5,.2,.3),frame(.57,-kick*.28,-.2,0),frame(.81,kick*.09),frame(1,0)];
   if(reaction==='block')return [frame(0,0),frame(.11+index*.025,-kick*.58,.12,.25),frame(.26+index*.02,-kick*(body?.9:1.17),.15,.42),frame(.52,-kick*.65,.1,.25),frame(.78,kick*.18),frame(1,0)];
   return [frame(0,0),frame(.17+index*.025,kick,head?.7:.35,.4),frame(.44,-kick*.36,-.3,0),frame(.72,kick*.18,0,0),frame(1,0)];
  }
  const beat=contact+(head?.025:body?.035:index*.018),wind=Math.max(.10,beat-direction.load);
  const reach=(body?(p.kind==='pounce'?1.25:.55):head?(p.nestedHead?0:p.kind==='pounce'?1.1:.6):0)*accent.reach;
  if(accent.id==='double'){
   const first=clamp(beat*.83,.26,.45),second=first+.32;
   return [frame(0,0),frame(first-.15,s[0],reach*.4,.35),frame(first,s[1],-reach,-.3),frame(first+.15,s[0]*.63,reach*.25,.25),frame(second,s[1]*.83,-reach*.8,-.25),frame(.88,s[2]*.55,-reach*.15,.1),frame(1,0)];
  }
  if(['bow','caster','staff','orb','specter'].includes(p.kind)){
   const aim=beat-.08;
   return [frame(0,0),frame(wind,s[0],reach*.38,.35),frame(aim,s[0]*.86,reach*.34,.25),frame(beat,s[1],-reach,-.35),frame(Math.min(.76,beat+direction.hold),s[1]*.55,-reach*.40,-.1),frame(Math.min(.91,beat+direction.hold+direction.settle),s[2]-s[1]*direction.overshoot,-reach*.18,.1),frame(1,0)];
  }
  const hold=Math.min(.76,beat+direction.hold),settle=Math.min(.91,hold+direction.settle);
  // A pounce folds into the grounded body before the head reaches forward;
  // heavy stone/armour deliberately loads and lingers at contact.
  const anticipation=frame(wind,s[0]*(p.kind==='heavy'?1.18:1),reach*.45,p.kind==='pounce'&&body?.95:.45);
  return [frame(0,0),frame(Math.max(.04,wind*.5),s[0]*.23,reach*.1,.18),anticipation,
   frame(beat,s[1],-reach,p.kind==='heavy'?.25:-.35),
   frame(hold,s[1]*(p.kind==='heavy'?.9:.70),-reach*.62,-.13),
   frame(settle,s[2]-s[1]*direction.overshoot,-reach*.14,.12),frame(1,0)];
 });
}
const deathStyle=id=>{if(id==='ash-imp')return NAMED[id].death;const named=NAMED[id];if(named)return named.death;const m=String(id).match(/^sentry-([0-9]|1[0-9])$/);return m?SENTRIES[Number(m[1])]?.death||null:null;};
const cssPoint=v=>round(v)+'%',pair=p=>cssPoint(p[0])+' '+cssPoint(p[1]),polygon=pts=>'polygon('+pts.map(pair).join(',')+')';
function jointOverlap(part){
 // Clip the moving polygon against a small joint rectangle. Only that
 // existing proximal art remains as an underlap; distal anatomy never doubles.
 let pp=part.hole||part.points;const [px,py]=part.pivot;
 for(const [axis,value,side] of [[0,px-5,1],[0,px+5,-1],[1,py-4,1],[1,py+4,-1]]){
  const next=[];for(let i=0;i<pp.length;i++){
   const a=pp[i],b=pp[(i+1)%pp.length],insideA=(a[axis]-value)*side>=0,insideB=(b[axis]-value)*side>=0;
   if(insideA)next.push(a);if(insideA!==insideB){const t=(value-a[axis])/(b[axis]-a[axis]);next.push([round(a[0]+(b[0]-a[0])*t),round(a[1]+(b[1]-a[1])*t)]);}
  }pp=next;if(!pp.length)break;
 }return pp;
}
function complement(pieces){
 // Connect closed polygon subpaths to the top-left using retraced bridges.
 // Even-odd fill leaves all moved artwork absent from the stationary pixels.
 const outer=[[0,0],[100,0],[100,100],[0,100],[0,0]];
 for(const p of pieces){const cut=p.hole||p.points;outer.push(...cut,cut[0],[0,0]);if(!p.hole){const overlap=jointOverlap(p);if(overlap.length>=3)outer.push(...overlap,overlap[0],[0,0]);}}
 return 'polygon(evenodd,'+outer.map(pair).join(',')+')';
}
const cap=1;let active=null,painted=0,lastHost=null,idleTimer=0,sceneEpoch=0;
const seen=new WeakMap(),motion=w.matchMedia?.('(prefers-reduced-motion: reduce)');
const blocked=()=>!d||d.hidden||motion?.matches||d.body?.matches?.('.tbp-low-effects,.tbv2199-low')||w.TowerboundRework?.state?.account?.settings?.disable_particles===true||typeof w.Element?.prototype.animate!=='function';
const FREEZE_KEYS=['animation-name','translate','scale','rotate'];
function freeze(img){return FREEZE_KEYS.map(key=>{const before=[key,img.style.getPropertyValue(key),img.style.getPropertyPriority(key)];img.style.setProperty(key,'none','important');return before;});}
function thaw(img,values){for(const [key,value,priority] of values||[]){if(value)img.style.setProperty(key,value,priority);else img.style.removeProperty(key);}}
function stop(){
 const a=active;if(!a)return;active=null;w.TowerboundAAASpriteMotion?.releaseSlot?.(a.lease);w.clearTimeout(a.timer);
 for(const c of a.clips){try{c.cancel()}catch(_){}}
 a.rig.remove();a.img.classList.remove('tb-mob-segment-original');thaw(a.img,a.frozen);if(a.opacity)a.img.style.setProperty('opacity',a.opacity,a.priority);else a.img.style.removeProperty('opacity');
}
function cancelIdle(){if(idleTimer)w.clearTimeout(idleTimer);idleTimer=0;}
function stopActor(img){if(!img)return;sceneEpoch++;seen.delete(img);cancelIdle();if(active?.img===img)stop();}
function clear(){sceneEpoch++;cancelIdle();stop();}
function objectRect(img,parent){
 const r=img.getBoundingClientRect(),p=parent.getBoundingClientRect(),iw=img.naturalWidth,ih=img.naturalHeight;
 if(!iw||!ih||!r.width||!r.height)return null;
 const scale=Math.min(r.width/iw,r.height/ih),width=iw*scale,height=ih*scale;
 const pos=String(w.getComputedStyle(img).objectPosition||'50% 100%').split(/\s+/),pct=(v)=>v==='left'||v==='top'?0:v==='right'||v==='bottom'?1:v?.endsWith('%')?clamp(parseFloat(v)/100,0,1):.5;
 const x=r.left-p.left+(r.width-width)*pct(pos[0]),y=r.top-p.top+(r.height-height)*pct(pos[1]||pos[0]);
 return [x,y,width,height].every(Number.isFinite)&&width>18&&height>24?{x,y,width,height}:null;
}
function layer(rig,src,mask,pivot,name){
 const item=d.createElement('i');item.className='tb-mob-motion-part tb-mob-motion-'+name;item.style.clipPath=mask;item.style.webkitClipPath=mask;item.style.transformOrigin=pair(pivot);item.style.backgroundImage='url("'+String(src).replace(/["\\\r\n]/g,'')+'")';rig.append(item);return item;
}
function buildParts(rig,p,source,mask=complement(p.pieces)){
 const parts=[],support=layer(rig,source,mask,[50,100],'support');
 if(p.nestedHead){
  const [body,head]=p.pieces,upper=d.createElement('span');upper.className='tb-mob-motion-upper';upper.style.transformOrigin=pair(body.pivot);rig.append(upper);
  layer(upper,source,polygon(body.points),body.pivot,body.name);parts.push(upper,layer(upper,source,polygon(head.points),head.pivot,head.name));
 }else for(const item of p.pieces)parts.push(layer(rig,source,polygon(item.points),item.pivot,item.name));
 return {parts,support};
}
function ghostBounds(actor){
 const img=actor?.matches?.('img')?actor:actor?.querySelector?.('.new-enemy-img');if(!img?.naturalWidth||!img.parentElement)return null;
 const frozen=freeze(img);let b=null;try{b=objectRect(img,img.parentElement);if(b){const r=img.parentElement.getBoundingClientRect();return {...b,left:r.left+b.x,top:r.top+b.y};}}finally{thaw(img,frozen);}return null;
}
function deathFrames(p){
 const type=p.death,fold={heavy:17,swift:29,beast:20,crawler:28,wing:34,specter:12,orb:25}[type]||18;
 return p.pieces.map((part,index)=>{
  const head=part.name==='head',wing=part.name==='wing',sign=wing?-(part.side||1):head?1:(part.side||1),angle=fold*sign*(head?.65:1),down=type==='specter'?-2:type==='wing'?5:type==='heavy'?3.2:4.5;
  const f=(offset,deg,x,y,opacity)=>({offset,transform:deg||x||y?'translate('+x+'%, '+y+'%) rotate('+deg+'deg)':'none',opacity});
  const mid=type==='heavy'?.72:type==='swift'?.48:type==='wing'?.60:.64;
  return [f(0,0,0,0,1),f(.19+index*.045,-angle*.15,0,.4,.98),f(mid,angle*.76,0,down*.55,.76),f(.86,angle*.96,0,down*.87,.35),f(1,angle,0,down,0)];
 });
}
function decorateDeath(node,source,identity,fast=false){
 const p=profileFor(source,identity);if(!node||!p||blocked())return false;
 const mask=complement(p.pieces);if(!w.CSS?.supports?.('clip-path',mask)&&!w.CSS?.supports?.('-webkit-clip-path',mask))return false;
 const duration=fast?420:800,clips=[];
 try{
  const {parts,support}=buildParts(node,p,source,mask),frames=deathFrames(p);node.dataset.mobPose='death';node.dataset.mobIdentity=p.key;node.classList.add('tb-mob-motion-death');
  for(let i=0;i<parts.length;i++)clips.push(parts[i].animate(frames[i],{duration,easing:'ease-in',fill:'both'}));
  clips.push(support.animate([{offset:0,opacity:1},{offset:.56,opacity:.88},{offset:1,opacity:0}],{duration,easing:'ease-out',fill:'both'}));return true;
 }catch(_){for(const clip of clips)try{clip.cancel()}catch(_){};for(const child of [...node.children])child.remove();node.classList.remove('tb-mob-motion-death');return false;}
}
function attach(img,p,mode,detail={}){
 if(blocked()||!img?.isConnected||!img.complete||!img.naturalWidth||img.parentElement?.classList.contains('tb-boss-enemy'))return false;
 const parent=img.parentElement,mask=complement(p.pieces);
 if(!w.CSS?.supports?.('clip-path',mask)&&!w.CSS?.supports?.('-webkit-clip-path',mask))return false;
 // Don't evict an accepted action merely to display idle, but an action always
 // owns the one mob slot. An idle also cannot create a third concurrent rig.
 const budget=w.TowerboundAAASpriteMotion,otherActive=(Number(budget?.status?.().active)||0)+(Number(w.TowerboundBossMotion?.status?.().active)||0);
 if(!budget?.claimSlot&&otherActive>=2||mode==='idle'&&(active||otherActive>0))return false;
 stop();const lease=budget?.claimSlot?.(img,mode==='idle'?0:2,stop);if(budget?.claimSlot&&!lease)return false;img.classList.add('tb-mob-segment-original');const frozen=freeze(img);
 const box=objectRect(img,parent);if(!box){thaw(img,frozen);img.classList.remove('tb-mob-segment-original');budget?.releaseSlot?.(lease);return false;}
 const rig=d.createElement('span');rig.className='tb-mob-motion-rig';rig.dataset.mobPose=mode;rig.dataset.mobIdentity=p.key;if(detail.impactId)rig.dataset.mobImpactReceipt=String(detail.impactId);rig.dataset.mobAction=mode==="attack"?actionAccent(detail.enemyAction).id:"";rig.setAttribute('aria-hidden','true');
 Object.assign(rig.style,{left:box.x+'px',top:box.y+'px',width:box.width+'px',height:box.height+'px',zIndex:w.getComputedStyle(img).zIndex||'2'});
 const source=img.currentSrc||img.src,{parts}=buildParts(rig,p,source,mask);
 parent.append(rig);const opacity=img.style.getPropertyValue('opacity'),priority=img.style.getPropertyPriority('opacity');img.style.setProperty('opacity','0','important');
 const frames=poseFrames(p,mode,img.dataset.tbReaction,detail.enemyAction),duration=mode==='idle'?1550:clamp(Number(detail.duration)||600,260,850),elapsed=mode==='idle'?0:clamp(Number(detail.elapsed)||0,0,duration-70);
 active={img,rig,clips:[],opacity,priority,frozen,mode,source,requestedSrc:img.src,parent,timer:0,lease};painted++;
 try{for(let i=0;i<parts.length;i++){const clip=parts[i].animate(w.TowerboundAAASpriteMotion?.easeTrack?.(frames[i],mode)||frames[i],{duration,easing:'linear',fill:'both'});clip.currentTime=Math.max(elapsed,mode==='attack'?duration*.09:0);active.clips.push(clip);}}
 catch(_){stop();return false;}
 const current=active;current.timer=w.setTimeout(()=>{if(active===current){stop();if(mode!=='idle'&&lastHost)scheduleIdle(lastHost);}},Math.max(50,duration-elapsed)+70);
 return true;
}
function onAnimation(e){
 const img=e.target;if(!img?.matches?.('#tbRpg .tb-perspective-pve .new-enemy-img')||blocked())return;
 const parent=img.parentElement;if(!parent||parent.classList.contains('tb-boss-enemy'))return;
 const name=String(e.detail?.className||''),mode=name.startsWith('tb-enemy-attack-')?'attack':name==='tb-enemy-hit-react'?'hit':null;
 if(!mode){if(name.includes('death')&&active?.img===img)stop();return;}
 const detail=e.detail||{},p=profileFor(img.currentSrc||img.src,parent.dataset.enemyId||detail.identity);if(!p)return;
 const elapsed=Number(detail.elapsed)||0,duration=Number(detail.duration)||600;if(elapsed>Math.max(160,duration*.5))return;
 const id=detail.eventId,last=seen.get(img);if(id!=null&&!detail.mobDecodeRetry&&(last===id||last!=null&&Number.isFinite(Number(last))&&Number.isFinite(Number(id))&&Number(id)<=Number(last)))return;if(id!=null)seen.set(img,id);
 cancelIdle();
 if(!img.complete||!img.naturalWidth){
  if(detail.mobDecodeRetry)return;const epoch=sceneEpoch,src=img.src,start=w.performance.now();
  const retry=()=>{const spent=w.performance.now()-start;if(sceneEpoch===epoch&&img.isConnected&&img.src===src&&seen.get(img)===id&&spent<Math.max(100,duration*.3))onAnimation({target:img,detail:{...detail,mobDecodeRetry:true,elapsed:elapsed+spent}});};
  if(typeof img.decode==='function')img.decode().then(retry,()=>{});else img.addEventListener('load',retry,{once:true});return;
 }
 attach(img,p,mode,detail);
}
function scheduleIdle(host){
 if(!host||blocked()||idleTimer)return;
 idleTimer=w.setTimeout(()=>{
  idleTimer=0;if(lastHost!==host||!host.isConnected||blocked())return;
  const img=host.querySelector?.('.new-enemy-item.selected:not(.tb-boss-enemy) .new-enemy-img');
  const p=img&&profileFor(img.currentSrc||img.src,img.parentElement?.dataset.enemyId);
  if(!p)return;
  // A single short local breath between real actions. Other rigs have priority.
  attach(img,p,'idle');
 },1600);
}
function sync(host){
 if(host!==lastHost){sceneEpoch++;cancelIdle();if(active&&!active.img.isConnected)stop();lastHost=host;}
 if(!host||blocked()){clear();return;}
 if(active&&(sourceChanged(active)||active.mode==='idle'&&!active.img.parentElement?.classList.contains('selected')))stopActor(active.img);
 if(!active)scheduleIdle(host);
}
function sourceChanged(a){return !a.img.isConnected||a.img.parentElement!==a.parent||a.img.src!==a.requestedSrc||a.img.currentSrc&&a.img.currentSrc!==a.source;}
function status(){if(active&&sourceChanged(active))stopActor(active.img);return {active:active?1:0,cap,painted,canvas:0,maxParts:4};}
if(d){d.addEventListener('tb:combat-animation',onAnimation,true);d.addEventListener('visibilitychange',()=>{if(d.hidden)clear();else if(lastHost)scheduleIdle(lastHost)});w.addEventListener?.('pagehide',clear);w.addEventListener?.('resize',clear,{passive:true});motion?.addEventListener?.('change',()=>{if(blocked())clear();else if(lastHost)scheduleIdle(lastHost);});}
return Object.freeze({profileFor,supports,poseFrames,actionAccent,deathStyle,deathFrames,decorateDeath,ghostBounds,sync,clear,status,stopActor});
});
