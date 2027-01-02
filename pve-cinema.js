/* One bounded, receipt-driven presentation layer for the ordinary PvE perspective.
   No canvases, gameplay writes, RNG, delay of actions, or extra art generation. */
(function(w,factory){const api=factory(w);if(typeof module==='object'&&module.exports)module.exports=api;else w.TowerboundPveCinema=api;})(typeof window==='undefined'?globalThis:window,function(w){
'use strict';
const d=w.document,rig=()=>w.TowerboundAAASpriteMotion,colors={physical:'#f3d09a',bleed:'#e44b6d',poison:'#89ca63',fire:'#ff9d54',burn:'#ff9d54',ice:'#91dfff',frost:'#91dfff',water:'#65cee9',earth:'#c8ae77',dark:'#a68be9',arcane:'#c5a5ef',magic:'#c5a5ef',holy:'#ffe0a2',light:'#ffe0a2',lightning:'#b3dfff',heal:'#85e2a5',block:'#83bbef',evade:'#cee3fa'};
const classColors={assassin:'#db5d77',bishop:'#ffe3a2',dragonkin:'#ff9658',destroyer:'#dfac72',elemental:'#77c8ed',duelist:'#dcc6a2',shaman:'#a9d890'};
const symbols={assassin:'blood',bishop:'idol',dragonkin:'fireball',destroyer:'axe',elemental:'lightning',duelist:'axe',shaman:'nature'};
const cap=5,numberCap=8,live=new Map(),numberLive=new Map(),impactReceipts=new Set();let numberLayer=null,numberPeak=0;let protectedFxLayer=null,protectedFxFrame=0,protectedFxObserver=null,protectedFxObservedHost=null;let cameraImpact=null,cameraTimer=0,cameraHost=null;let transformation=null,transformNode=null,transformEpoch=0,transformTimer=null,transformArt=null;const acceptedTransforms=new WeakSet(),transformWaiting=new WeakSet();let scene=null,roster=new Set(),bossPhase=0,hand=new Set(),zoom=0,lastBackground='',lastArenaAt=0,serial=0,lastBoss=null,armor=new Map(),armorContacts=new Set(),evadeSerial=0,stats={classFx:0,bossCinematic:0,victoryReveal:0,peak:0,hit:0,cast:0,ghost:0,card:0,draw:0,summon:0,intro:0,phase:0,combo:0,critical:0,armorBreak:0,evade:0,execution:0,fusion:0,revive:0,impact:0,impactDuplicates:0,blockImpact:0};
const arena=()=>d?.querySelector('#tbRpg .tb-perspective-pve');
const isActive=()=>!!arena();
const blocked=()=>!d||d.hidden||w.matchMedia?.('(prefers-reduced-motion: reduce)').matches||d.body?.classList.contains('tbp-low-effects')||d.body?.classList.contains('tbv2199-low')||w.TowerboundRework?.state?.account?.settings?.disable_particles===true;
const n=(x)=>Number.isFinite(Number(x))?Number(x):0;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function wound(hp,max){const p=max>0?clamp(n(hp)/n(max),0,1):1;return p<=.25?'critical':p<=.55?'wounded':'healthy'}
// Presentation profiles are selected from accepted damage types only.
const criticalShapes=Object.freeze({physical:'edge',bleed:'edge',fire:'flame',burn:'flame',ice:'frost',frost:'frost',poison:'toxin',earth:'quake',holy:'halo',light:'halo',dark:'rift',arcane:'rift',magic:'rift',lightning:'bolt',water:'wave'});
function criticalProfile(type){const key=Object.hasOwn(criticalShapes,type)?type:'physical';return {shape:criticalShapes[key],color:colors[key]||colors.physical};}
function armorState(e){return {shield:Math.max(0,n(e?.shield)),plate:n(e?.armorPartMax)>0,plateBroken:e?.armorPartBroken===true};}
function armorTransition(before,after,contact){if(!contact||!before||!after)return null;if(before.plate&&after.plate&&!before.plateBroken&&after.plateBroken)return 'plate';return before.shield>0&&after.shield<=0?'guard':null;}
function finishProfile(fatal,boss,receipt){return !fatal?null:receipt?.execution===true?'execution':boss?'boss':'normal';}
// A climax is only caused by a positive resolver receipt for a genuinely
// defeated boss or the last surviving actor. Ordinary intermediate kills,
// player hits and fast mode remain unchanged. Authored executions retain their
// art; an execution without a specialized profile can still have a finale.
const climaxGlyphs=Object.freeze({physical:'skull',bleed:'blood',poison:'poison',fire:'fireball',burn:'fireball',ice:'ice-bolt',frost:'ice-bolt',water:'ice-bolt',earth:'nature',dark:'arcane',arcane:'arcane',magic:'arcane',holy:'arcane',light:'arcane',lightning:'lightning'});
function climaxProfile(enemies,targetIndex,type,fatal,fast,receipt){
 if(!fatal||fast||receipt?.player||!Number.isSafeInteger(receipt?.impactId)||receipt.impactId<=0||!Array.isArray(enemies)||!Number.isInteger(targetIndex))return null;
 const target=enemies.find(e=>e?.index===targetIndex);if(!target||!Number.isFinite(target.hp)||target.hp>0)return null;
 const boss=target.type==='boss';if(!boss&&enemies.some(e=>e!==target&&e?.alive!==false&&(!Number.isFinite(e?.hp)||e.hp>0)))return null;
 const key=Object.hasOwn(climaxGlyphs,type)?type:'physical';return {kind:boss?'boss':'final',glyph:climaxGlyphs[key],color:colors[key]||colors.physical};
}
function showClimax(ghost,b,profile){
 if(!ghost||!profile||blocked())return null;
 const size=Math.round(clamp(Math.min(b.width,b.height)*(profile.kind==='boss'?1.25:1.04),76,156));
 const effect=add('finisher',{x:b.x,y:b.y},{width:size,height:size,ms:profile.kind==='boss'?840:630,color:profile.color});if(!effect)return null;
 const token=String(++serial);ghost.dataset.cineFinisherReceipt=token;effect.dataset.cineFinisherReceipt=token;
 ghost.dataset.cineFinale=effect.dataset.cineFinale=profile.kind;
 effect.style.setProperty('--cine-finisher-glyph','url("./assets/ui/visual210/symbols/'+profile.glyph+'.webp")');
 effect.style.setProperty('--cine-finisher-scale','1.34');return effect;
}
// Authored class/branch visuals. Each uses one existing approved symbol and
// one distinct CSS silhouette; the resolver remains the only source of a kill.
const finisherProfiles=Object.freeze({
 'assassin.bleed':['blood-rend','blood','#ef5873','cleave',-28,1.30],
 'assassin.poison':['venom-coil','poison','#a3da6b','spiral',58,1.18],
 'assassin.execution':['execution-cross','skull','#c0a3ed','cleave',42,1.31],
 'bishop.exorcism':['sanctified-rays','lightning','#ffe3a2','flare',0,1.34],
 'bishop.healing':['life-seal','nature','#a3e6ba','rise',-12,1.19],
 'bishop.buffs':['gold-sigil','idol','#edd19a','seal',45,1.20],
 'dragonkin.fire_dragon':['dragon-flame','fireball','#ff8a55','surge',-20,1.38],
 'dragonkin.ice_dragon':['frost-spires','ice-bolt','#a0e9fb','rise',0,1.36],
 'dragonkin.black_dragon':['abyss-ring','demon','#b88ce0','spiral',-54,1.35],
 'destroyer.fists':['fist-impact','drum','#e6a578','flare',8,1.40],
 'destroyer.greatsword':['greatblade-arc','axe','#ffd08a','cleave',-42,1.42],
 'destroyer.wand_shield':['shield-wave','gear','#afd1fa','seal',0,1.38],
 'elemental.darkness':['shadow-rift','moon','#ac8ee8','spiral',-36,1.25],
 'elemental.water':['tidal-crest','cloud','#79d9ee','surge',12,1.34],
 'elemental.earth':['earth-fracture','logs','#c4b38a','flare',-8,1.28],
 'duelist.dual_swords':['twin-cuts','axe','#f2dcab','cleave',26,1.26],
 'duelist.sword_shield':['guard-cleaver','gear','#96d1e8','seal',-17,1.28],
 'duelist.rapier':['rapier-thrust','quill','#eab5d9','surge',-9,1.35],
 'shaman.spirits':['spirit-wisps','mask','#a8e7d8','rise',26,1.21],
 'shaman.dark_gods':['eldritch-sigil','demon','#b68adc','seal',-24,1.29],
 'shaman.nature':['root-crown','nature','#aedc88','rise',0,1.31]
});
function specializationFinisher(classId,branch){
 if(typeof classId!=='string'||typeof branch!=='string')return null;
 const key=classId+'.'+branch;if(!Object.hasOwn(finisherProfiles,key))return null;
 const [shape,glyph,color,motion,angle,scale]=finisherProfiles[key];return {key,shape,glyph,color,motion,angle,scale};
}
function showSpecializationFinisher(ghost,b,receipt,fast){
 const profile=specializationFinisher(receipt?.classId,receipt?.branch);if(!ghost||!profile||blocked())return null;
 const size=Math.round(clamp(Math.min(b.width,b.height)*1.12,76,156));
 const effect=add('finisher',{x:b.x,y:b.y},{width:size,height:size,ms:fast?320:740,color:profile.color});if(!effect)return null;
 const token=String(++serial);ghost.dataset.cineFinisherReceipt=token;effect.dataset.cineFinisherReceipt=token;
 effect.dataset.cineFinisher=profile.key;effect.dataset.cineFinisherClass=receipt.classId;effect.dataset.cineFinisherBranch=receipt.branch;
 effect.dataset.cineFinisherShape=profile.shape;effect.dataset.cineFinisherMotion=profile.motion;
 effect.style.setProperty('--cine-finisher-glyph','url("./assets/ui/visual210/symbols/'+profile.glyph+'.webp")');
 effect.style.setProperty('--cine-finisher-angle',profile.angle+'deg');effect.style.setProperty('--cine-finisher-scale',String(profile.scale));return effect;
}

function rememberArmorContact(actor){const key=actor?.dataset?.target;if(scene&&key!=null&&key!=='')armorContacts.add(String(key));}
function lossSegment(hp,max,row){if(!row||max<=0||hp<=0)return null;const upper=clamp(Math.max(n(row.damage),n(row.critical)),0,hp);if(upper<=0)return null;return {left:100*(hp-upper)/max,width:100*upper/max,lethal:n(row.damage)>=hp};}
// Reuse the arena's art direction. Open water gets showers, submerged interiors get reflected light.
const weatherByBiome=Object.freeze({stone:'dust',forest:'mist',ember:'ember',water:'tide',frost:'frost',void:'violet'});
const airTint=Object.freeze({mist:'#a4d7bd',dust:'#e8c996',ember:'#ff9957',tide:'#65deeb',rain:'#9dd7ff',frost:'#c8ecff',violet:'#c6a0ff'});
function arenaWeather(host,src,chapter){
 const id=n(host.dataset.worldArena);
 if(id===1||id===3)return 'mist';
 if([21,25,29,30].includes(id))return 'rain';
 const biome=host.dataset.worldBiome;
 return id>0&&Object.hasOwn(weatherByBiome,biome)?weatherByBiome[biome]:atmosphere(src,chapter);
}
let stacksReady=false,airNode=null,airEpoch=0,light=null,castSerial=0,previousStacks=new Map();
const playAir=(el,frames,options)=>{
 // Cosmetic browser APIs must never interrupt an accepted action.
 try{return el?.animate?.(frames,options)}catch(_){return null}
};
const nowFx=()=>w.performance?.now?.()??Date.now();
function dropAir(){
 airNode?.firstElementChild?._airAnimation?.cancel?.();
 airNode?.remove();airNode=null;
}
function resetAir(){
 dropAir();light=null;airEpoch=0;castSerial=0;stacksReady=false;previousStacks.clear();
}
function paintLight(){
 if(!airNode||!light||!airNode.isConnected)return;
 const age=nowFx()-light.at;
 if(age>=light.ms){light=null;return;}
 const lamp=airNode.firstElementChild;
 if(!lamp||lamp===light.painted)return;
 lamp.style.setProperty('--air-tint',light.tint);
 lamp.dataset.kind=light.kind;
 // One reusable light. Resume the remaining time after the battle DOM is rebuilt.
 light.painted=lamp;
 if(typeof lamp.animate!=='function')return;
 const wide=light.kind==='gate'||light.kind==='finish',sharp=light.kind==='critical';
 const start=sharp?'scaleX(.16)':wide?'scaleX(.45)':'translateY(8%) scale(.7)';
 lamp._airAnimation?.cancel?.();
 lamp._airAnimation=playAir(lamp,[
  {opacity:0,transform:start},
  {offset:wide ? .31:.16,opacity:wide ? .78:sharp ? .66:.52,transform:'scale(1)'},
  {opacity:0,transform:sharp?'scaleX(1.15)':'scale(1.12)'}
 ],{duration:light.ms,delay:-age,easing:'ease-out'});
}
function illuminate(kind,tint,ms){
 if(!scene||scene.paused||blocked()||!airNode)return;
 const at=nowFx();
 if(light&&at-light.at<160&&(light.kind==='critical'||light.kind==='gate'||light.kind==='finish')&&kind==='spell')return;
 light={kind,tint,ms,at,painted:null};paintLight();
}
function syncAir(host,field,b,boss){
 const off=blocked()||!!b.paused;
 host.dataset.cineLowfx=String(off);
 if(!field||off){resetAir();return;}
 let node=field.querySelector('.tb-cine-atmosphere');
 if(!node){
  node=d.createElement('i');node.className='tb-cine-atmosphere';
  node.setAttribute('aria-hidden','true');
  const lamp=d.createElement('i');lamp.className='tb-cine-reflection';node.append(lamp);
  const t=nowFx();if(!airEpoch)airEpoch=t;
  node.style.setProperty('--air-delay',Math.round(airEpoch-t)+'ms');
  field.prepend(node);
 }
 if(node!==airNode){dropAir();airNode=node;}
 const danger=boss&&n(boss.phase)>1;
 node.style.setProperty('--air-edge',danger?'#d05a82':airTint[host.dataset.cineWeather]);
 node.dataset.pressure=danger?'high':boss?'boss':'normal';
 paintLight();
}
// Status flashes follow the visible, authoritative counters, never card predictions.
function syncStacks(field,fresh){
 const next=new Map();
 if(field&&airNode){
  for(const chip of field.querySelectorAll?.('[data-combat-status]')||[]){
   const {statusSide,statusIndex,combatStatus}=chip.dataset;
   const key=statusSide+':'+(statusIndex??'hero')+':'+combatStatus;
   const count=n(chip.querySelector('.tb-combat-status-count')?.textContent);
   if(!count)continue;
   next.set(key,count);
   if(!stacksReady||fresh||count<=(previousStacks.get(key)||0))continue;
   const icon=chip.querySelector('.new-enemy-status-icon,.tb-combat-status-symbol');
   playAir(icon,[{transform:'scale(.82)',opacity:.65},{transform:'scale(1.18)',opacity:1,offset:.3},{transform:'scale(1)',opacity:1}],{duration:scene.fastBattle?190:360,easing:'ease-out'});
  }
 }
 previousStacks=next;stacksReady=!!airNode;
}
function atmosphere(src,chapter){const s=String(src||'').toLowerCase();return /snow|ice|frost|winter|glacier/.test(s)?'frost':/swamp|bog|mire|sewer|moss/.test(s)?'mist':/lava|forge|fire|ash|volcan/.test(s)?'ember':/crypt|grave|catacomb|tomb|bone/.test(s)?'dust':['mist','dust','frost','ember','violet'][clamp(Math.floor(n(chapter)),0,4)]||'mist';}
function allFx(){return [...live.keys(),...numberLive.keys()];}
function pruneNumberLayer(){if(numberLayer&&!numberLayer.childElementCount){numberLayer.remove();numberLayer=null;}}
// A moving death sprite or class glyph may outlive the old actor layout.
// Keep those two existing effects in viewport coordinates, but exclude the
// actual live opponent HUD. Non-overlapping strips implement a rectangle
// union so overlapping intent/status boxes cannot cancel an even-odd hole.
function protectedFxClip(input,width,height,pad=2){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
 const rects=[];for(const r of input||[]){if(![r?.left,r?.top,r?.right,r?.bottom].every(Number.isFinite)||r.right<=r.left||r.bottom<=r.top)continue;
  const left=clamp(Math.floor(r.left-pad),0,width),top=clamp(Math.floor(r.top-pad),0,height),right=clamp(Math.ceil(r.right+pad),0,width),bottom=clamp(Math.ceil(r.bottom+pad),0,height);
  if(right>left&&bottom>top)rects.push({left,top,right,bottom});
 }
 if(!rects.length)return null;
 const xs=[...new Set(rects.flatMap(r=>[r.left,r.right]))].sort((a,b)=>a-b),holes=[];let previous=new Map();
 for(let i=0;i<xs.length-1;i++){const left=xs[i],right=xs[i+1],intervals=rects.filter(r=>r.left<right&&r.right>left).map(r=>[r.top,r.bottom]).sort((a,b)=>a[0]-b[0]),merged=[];
  for(const [top,bottom] of intervals){const last=merged.at(-1);if(last&&top<=last[1])last[1]=Math.max(last[1],bottom);else merged.push([top,bottom]);}
  const next=new Map();for(const [top,bottom] of merged){const k=top+':'+bottom,old=previous.get(k);if(old&&old.right===left){old.right=right;next.set(k,old);}else{const r={left,top,right,bottom};holes.push(r);next.set(k,r);}}previous=next;
 }
 const pt=(x,y)=>x+'px '+y+'px',origin=pt(0,0),points=[origin,pt(width,0),pt(width,height),pt(0,height),origin],winding=points.slice();
 for(const r of holes){points.push(pt(r.left,r.top),pt(r.right,r.top),pt(r.right,r.bottom),pt(r.left,r.bottom),pt(r.left,r.top),origin);winding.push(pt(r.left,r.top),pt(r.left,r.bottom),pt(r.right,r.bottom),pt(r.right,r.top),pt(r.left,r.top),origin);}
 return {polygon:'polygon(evenodd,'+points.join(',')+')',fallbackPolygon:'polygon('+winding.join(',')+')',holes};
}
function disconnectProtectedFxObserver(){protectedFxObserver?.disconnect();protectedFxObserver=null;protectedFxObservedHost=null;}
function pruneProtectedFx(){if(protectedFxLayer&&!protectedFxLayer.childElementCount){disconnectProtectedFxObserver();if(protectedFxFrame)w.cancelAnimationFrame?.(protectedFxFrame);protectedFxFrame=0;protectedFxLayer.remove();protectedFxLayer=null;}}
function paintProtectedFx(host,b){
 const layer=protectedFxLayer;if(!layer?.isConnected||layer.style.display==='none')return;
 const bounds=layer.getBoundingClientRect(),alive=new Set((b?.enemies||[]).filter(e=>e.alive&&n(e.hp)>0).map(e=>String(e.index))),rects=[];
 if(host?.isConnected&&alive.size)for(const actor of host.querySelectorAll('.new-enemy-item[data-target]'))if(alive.has(actor.dataset.target)){
  for(const el of actor.querySelectorAll('.new-enemy-intent,.tb-cine-target-info,.new-enemy-hp-text,.new-enemy-hp-bar,[data-combat-status],.tb-boss-break-meter,.new-enemy-name,.v2-damage-preview')){
   const style=w.getComputedStyle(el);if(style.display==='none'||style.visibility!=='visible'||Number(style.opacity)<=.05)continue;
   const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;rects.push({left:r.left-bounds.left,top:r.top-bounds.top,right:r.right-bounds.left,bottom:r.bottom-bounds.top});
  }
 }
 const clip=protectedFxClip(rects,bounds.width,bounds.height),value=(layer.dataset.cineProtectedRule==='nonzero'?clip?.fallbackPolygon:clip?.polygon)||'none';layer.style.clipPath=value;layer.style.webkitClipPath=value;layer.dataset.cineProtectedHoles=String(clip?.holes.length||0);
}
function observeProtectedFx(host,b){
 if(!host?.isConnected||!b||!protectedFxLayer?.isConnected||typeof w.ResizeObserver!=='function'){disconnectProtectedFxObserver();return;}
 if(protectedFxObserver&&protectedFxObservedHost===host)return;
 disconnectProtectedFxObserver();const layer=protectedFxLayer;protectedFxObservedHost=host;
 // WebKit can deliver resize before the new viewport/arena layout is painted.
 // A size observer follows actual layout changes, only while these two FX live.
 protectedFxObserver=new w.ResizeObserver(()=>{if(protectedFxLayer===layer&&protectedFxObservedHost===host&&host.isConnected&&arena()===host)syncProtectedFx(host,scene);});
 protectedFxObserver.observe(layer);protectedFxObserver.observe(host);const field=host.querySelector('.new-battle-middle');if(field)protectedFxObserver.observe(field);
}
function syncProtectedFx(host,b,hideForecast=false){if(!protectedFxLayer)return;protectedFxLayer.style.display=hideForecast||host?.querySelector('.v2-damage-preview')?'none':'block';observeProtectedFx(host,b);paintProtectedFx(host,b);if(protectedFxFrame)w.cancelAnimationFrame?.(protectedFxFrame);protectedFxFrame=0;if(w.requestAnimationFrame)protectedFxFrame=w.requestAnimationFrame(()=>{protectedFxFrame=0;paintProtectedFx(arena(),scene);});}
function refreshProtectedFx(hideForecast=false){if(protectedFxLayer)syncProtectedFx(arena(),scene,hideForecast);}
function appendProtectedFx(node,kind){
 if(!['ghost','class-mark'].includes(kind)){d.body.append(node);return;}
 const supports=value=>w.CSS?.supports?.('clip-path',value)||w.CSS?.supports?.('-webkit-clip-path',value),rule=supports('polygon(evenodd,0 0,100% 0,100% 100%,0 100%)')?'evenodd':supports('polygon(0 0,100% 0,100% 100%,0 100%)')?'nonzero':null;
 if(!rule){d.body.append(node);return;}
 if(!protectedFxLayer?.isConnected){protectedFxLayer=d.createElement('span');protectedFxLayer.className='tb-cine-protected-fx';protectedFxLayer.dataset.cineProtectedRule=rule;protectedFxLayer.setAttribute('aria-hidden','true');Object.assign(protectedFxLayer.style,{position:'fixed',inset:'0',display:'block',pointerEvents:'none',zIndex:'1000012'});d.body.append(protectedFxLayer);}
 protectedFxLayer.append(node);syncProtectedFx(arena(),scene);
}

function remove(node){if(node===transformNode){transformNode=null;transformArt?.img?.classList.remove("tb-transform-concealed");transformArt=null;}for(const map of [live,numberLive]){const t=map.get(node);if(t!==undefined){clearTimeout(t);map.delete(node);}}node?.remove();pruneNumberLayer();pruneProtectedFx();}
function discardTransformation(){transformation=null;if(transformTimer!==null){w.clearTimeout(transformTimer);transformTimer=null;}}
function clearTransformation(){transformEpoch++;discardTransformation();if(transformNode)remove(transformNode);}
function clearCamera(){if(cameraTimer){w.clearTimeout(cameraTimer);cameraTimer=0;}if(cameraHost){cameraHost.classList.remove('tb-cine-zoom');delete cameraHost.dataset.cineCameraReceipt;}cameraHost=null;cameraImpact=null;zoom=0;}
function clear(){resetAir();clearCamera();clearTransformation();w.TowerboundMobMotion?.clear();armorContacts.clear();evadeSerial++;for(const node of allFx())remove(node);d?.querySelector('.tb-cine-target-dialog')?.remove();}
function box(el){const img=el?.matches?.('img')?el:el?.querySelector?.('.new-enemy-img,.new-hero-stage-img');if(!img)return null;const r=img.getBoundingClientRect();if(!r.width||!r.height)return null;const f=img.naturalWidth&&img.naturalHeight?Math.min(r.width/img.naturalWidth,r.height/img.naturalHeight):1,ww=img.naturalWidth?img.naturalWidth*f:r.width,hh=img.naturalHeight?img.naturalHeight*f:r.height;const pos=getComputedStyle(img).objectPosition,centered=/center(?: center)?$|50% 50%$/.test(pos),topAligned=/top$|0%$/.test(pos),top=topAligned?r.top:centered?r.top+(r.height-hh)/2:r.bottom-hh;return {left:r.left+(r.width-ww)/2,top,width:ww,height:hh,x:r.left+r.width/2,y:top+hh*.52,src:img.currentSrc||img.src};}
function center(el){const b=el?.getBoundingClientRect();return b?.width&&b.height?{x:b.left+b.width/2,y:b.top+b.height/2}:null;}
function add(kind,p,options={}){if(!d||d.hidden||(!options.static&&blocked())||!p)return null;
 const isNumber=kind==='number';
 // A lightweight text-only layer is independent of the expensive spark/ghost
 // budget. Keep at most eight actual receipt labels; when rapid repeated hits
 // overflow, retire the oldest visible label, never the newest one.
 if(isNumber){while(numberLive.size>=numberCap)remove(numberLive.keys().next().value);}
 while(!isNumber&&live.size>=cap){
  const nodes=[...live.keys()],latestGhost=kind!=='ghost'?nodes.filter(node=>node.classList.contains('tb-cine-ghost')).at(-1):null,latestPair=(kind!=='ghost'&&kind!=='finisher')?latestGhost?.dataset.cineFinisherReceipt:null;
  // Genuine contact outranks incidental class/card effects; preserve the
  // latest fatal ghost and paired finisher without expanding the FX cap.
  const rank=node=>node.dataset.cineImpactKind==='contact'?2:1;
  const incoming=kind==='ghost'||kind==='finisher'?3:options.receiptContact?2:1;
  const available=nodes.filter(node=>node!==latestGhost&&(!latestPair||node.dataset.cineFinisherReceipt!==latestPair));
  const victim=available.reduce((best,node)=>!best||rank(node)<rank(best)?node:best,null);
  if(!victim||rank(victim)>incoming)return null;
  remove(victim);
 }
 const node=d.createElement(options.src?'img':'span');node.className='tb-cine-fx tb-cine-'+kind;node.setAttribute('aria-hidden','true');if(options.src){node.src=options.src;node.alt='';}else if(options.text)node.textContent=String(options.text).slice(0,125);
 node.style.left=p.x+'px';node.style.top=p.y+'px';if(options.width)node.style.width=options.width+'px';if(options.height)node.style.height=options.height+'px';node.style.setProperty('--cine-color',options.color||'#f1c985');node.style.setProperty('--cine-ms',(options.ms||650)+'ms');if(options.to){node.style.setProperty('--cine-dx',(options.to.x-p.x)+'px');node.style.setProperty('--cine-dy',(options.to.y-p.y)+'px');}
 if(options.static)node.classList.add('tb-cine-static');
 // Keep the specialization receipt bounded, but don't spend its visual
 // lifetime inside the synchronous hit/rebuild. Wait for the browser's real
 // animationstart event; a watchdog also handles hidden/slow/detached views.
 const paintTicket=kind==='finisher'&&typeof w.requestAnimationFrame==='function',lifetime=(options.ms||650)+100,issued=Date.now();
 if(paintTicket){let started=false;node.dataset.cinePending='true';node.addEventListener('animationstart',event=>{
  if(started||event.target!==node||event.animationName!=='tbCineFinisher'||event.pseudoElement||!live.has(node))return;
  started=true;if(!node.isConnected||blocked()||Date.now()-issued>=2000){remove(node);return;}
  // In a late first frame the CSS clock can already be fading the effect.
  // Rebase that clock once to an early authored pose, including its pseudos.
  // Normal frame timing is untouched; no synthetic event or extra node.
  const animation=node.getAnimations?.().find(a=>a.animationName==='tbCineFinisher'),elapsed=Number(animation?.currentTime);
  if(Number.isFinite(elapsed)&&elapsed>180)node.style.setProperty('--cine-finisher-delay',Math.min(1200,Math.max(0,elapsed-100))+'ms');
  w.clearTimeout(live.get(node));live.set(node,w.setTimeout(()=>remove(node),lifetime));
 });}
 if(isNumber){
  if(!numberLayer?.isConnected){numberLayer=d.createElement('span');numberLayer.className='tb-cine-number-layer';numberLayer.setAttribute('aria-hidden','true');numberLayer.style.display='contents';numberLayer.style.pointerEvents='none';d.body.append(numberLayer);}
  numberLayer.append(node);const hasPaintClock=typeof w.requestAnimationFrame==='function';
  numberLive.set(node,w.setTimeout(()=>remove(node),hasPaintClock?2000:lifetime));numberPeak=Math.max(numberPeak,numberLive.size);
  // A dense resolver can spend hundreds of milliseconds rebuilding the
  // arena before it paints. Two frame callbacks give the text a real paint
  // opportunity; the original visual lifetime starts here, not in the
  // synchronous receipt loop. The watchdog still bounds detached/hidden UI.
  if(hasPaintClock)w.requestAnimationFrame(()=>w.requestAnimationFrame(()=>{
   if(!numberLive.has(node))return;
   if(!node.isConnected||d.hidden||Date.now()-issued>=2000){remove(node);return;}
   if(!options.static){
    const animation=node.getAnimations?.().find(a=>a.animationName==='tbCineReceiptNumber'||a.animationName==='tbCineNumber'),elapsed=Number(animation?.currentTime);
    if(Number.isFinite(elapsed)&&elapsed>180)try{animation.currentTime=80;}catch(_){}
   }
   node.dataset.cineNumberPainted='true';
   w.clearTimeout(numberLive.get(node));numberLive.set(node,w.setTimeout(()=>remove(node),lifetime));
  }));
 }else{appendProtectedFx(node,kind);live.set(node,w.setTimeout(()=>remove(node),paintTicket?2000:lifetime));stats.peak=Math.max(stats.peak,live.size);}
 if(paintTicket)w.requestAnimationFrame(()=>{
  if(!live.has(node))return;
  if(!node.isConnected||blocked()||Date.now()-issued>=2000){remove(node);return;}
  delete node.dataset.cinePending;
 });
 return node;
}

// Presentation tickets hold live object references and screen coordinates, never
// persistence fields. A failed/interrupted or reconstructed ritual cannot commit.
function captureTransformation(state,kind,source,target){
 if(blocked()||!isActive()||scene!==state||state.paused||!['fusion','revive'].includes(kind)||!source?.alive||!target||source===target)return null;
 if(kind==='fusion'&&(!target.alive||target.hp<=0)||kind==='revive'&&(target.alive||target.hp>0))return null;
 const origins=[];for(const e of kind==='fusion'?[source,target]:[source]){
  const actor=arena().querySelector('.new-enemy-item[data-target="'+n(e.index)+'"]'),img=actor?.querySelector('.new-enemy-img');
  if(!img?.complete||!img.naturalWidth)return null;
  const p=w.TowerboundMobMotion?.ghostBounds?.(actor)||box(actor),src=img.currentSrc||img.src;if(!p?.width||!p.height||!src)return null;
  origins.push({...p,src,index:e.index});
 }
 return {state,kind,source,target,origins,epoch:transformEpoch,created:Date.now()};
}
function commitTransformation(ticket,form){
 if(!ticket||acceptedTransforms.has(ticket)||ticket.epoch!==transformEpoch||ticket.state!==scene||blocked()||!form?.alive||form.hp<=0||!scene.enemies.includes(form)||Date.now()-ticket.created>800)return false;
 if(ticket.kind==='fusion'&&(form!==ticket.source||!form.fusedEnemy||!ticket.target.fusionDormant)||ticket.kind==='revive'&&(form.revivedFromIndex!==ticket.target.index||form===ticket.target))return false;
 acceptedTransforms.add(ticket);discardTransformation();transformation={...ticket,form};const committed=transformation;transformTimer=w.setTimeout(()=>{if(transformation===committed)discardTransformation();},Math.max(1,1000-(Date.now()-ticket.created)));return true;
}
function transformPart(parent,cls,p,center,source){
 const el=d.createElement(source?'img':'span');el.className=cls;el.setAttribute('aria-hidden','true');
 if(source){el.src=source;el.alt='';}
 const size=Math.min(1,230/p.width,330/p.height);
 Object.assign(el.style,{left:(p.left+p.width/2-center.x)+'px',top:(p.top+p.height/2-center.y)+'px',width:(p.width*size)+'px',height:(p.height*size)+'px'});
 el.style.setProperty('--transform-dx',(center.x-p.left-p.width/2)+'px');el.style.setProperty('--transform-dy',(center.y-p.top-p.height/2)+'px');parent.append(el);return el;
}
function paintTransformation(receipt,actor,host){
 if(!receipt||blocked()||scene!==receipt.state||!receipt.form.alive||receipt.form.hp<=0||!actor?.isConnected||Date.now()-receipt.created>1000)return false;
 const img=actor.querySelector('.new-enemy-img');if(!img?.complete||!img.naturalWidth)return false;
 stopActorMotion(img);const actual=w.TowerboundMobMotion?.ghostBounds?.(actor)||box(actor),src=img.currentSrc||img.src;if(!actual?.width||!actual.height||!src)return false;const p={...actual,src};
 if(transformNode)remove(transformNode);
 const center={x:p.left+p.width/2,y:p.top+p.height/2},duration=receipt.state.fastBattle?340:460,color=receipt.kind==='fusion'?'#dca2ff':'#8de1b8';
 const node=add('transformation',center,{ms:duration,color});if(!node)return false;transformNode=node;
 node.dataset.transformKind=receipt.kind;node.dataset.transformSource=String(receipt.source.index);node.dataset.transformTarget=String(receipt.target.index);node.dataset.transformForm=String(receipt.form.index);
 for(const origin of receipt.origins){const part=transformPart(node,'tb-transform-origin',origin,center,origin.src);part.dataset.transformActor=String(origin.index);}
 const form=transformPart(node,'tb-transform-form',p,center,p.src);form.dataset.transformActor=String(receipt.form.index);
 const sealSize=Math.max(42,Math.min(p.width*.8,108)),seal=transformPart(node,'tb-transform-seal',{left:center.x-sealSize/2,top:p.top+p.height*.92-sealSize/2,width:sealSize,height:sealSize},center,null);seal.style.setProperty('--transform-tint',color);
 // The original stays in DOM and keeps its status/geometry. Hide only this
 // exact, already-decoded art while its matching transition owns the pixels.
 transformArt={img,host,actor,src};img.classList.add('tb-transform-concealed');
 stats[receipt.kind]++;return true;
}
function presentTransformation(receipt,actor,host){
 if(paintTransformation(receipt,actor,host)){discardTransformation();return;}
 const img=actor?.querySelector('.new-enemy-img');
 if(!img||transformWaiting.has(img)||blocked()||receipt.state!==scene)return;
 transformWaiting.add(img);const src=img.src;
 const retry=()=>{if(transformation!==receipt||scene!==receipt.state||arena()!==host||!actor.isConnected||img.src!==src||receipt.state.paused||Date.now()-receipt.created>1000)return;if(paintTransformation(receipt,actor,host))discardTransformation();};
 if(typeof img.decode==='function')img.decode().then(retry,()=>{});else img.addEventListener('load',retry,{once:true});
}
function reaction(actor,kind,amount){
 if(!isActive()||n(amount)<=0)return false;
 if(kind==='block')rememberArmorContact(actor);
 if(kind==='evade'&&!blocked()&&actor?.querySelector?.('.new-hero-stage-img')){
  // The actual resolver has accepted the evade. Wait for the next DOM commit,
  // then animate the current art only; a changed encounter invalidates the ticket.
  const ticket=++evadeSerial,encounter=scene;w.requestAnimationFrame(()=>{if(ticket===evadeSerial&&scene===encounter&&!blocked()){const img=arena()?.querySelector('.new-hero-stage-img');if(img?.isConnected&&rig()?.evade(img))stats.evade++;}});
 }
 const b=box(actor);if(!b)return false;const c=colors[kind]||colors.physical;
 return !!add(kind==='evade'?'evade':'ring',b,{color:c,width:kind==='block'?62:48,height:kind==='block'?62:48,ms:420});
}
function stopActorMotion(img){
 if(!img)return;
 rig()?.stopActor?.(img);w.TowerboundMobMotion?.stopActor?.(img);w.TowerboundBossMotion?.stopActor?.(img);
}
// These IDs are generated by the accepted resolver, not animation observers.
// A draw/render may replay actor poses but never the accepted impact bundle.
function claimImpact(receipt){
 const id=receipt?.impactId;if(!Number.isSafeInteger(id)||id<=0)return null;
 if(impactReceipts.has(id)){stats.impactDuplicates++;return false;}
 impactReceipts.add(id);if(impactReceipts.size>96)impactReceipts.delete(impactReceipts.values().next().value);
 stats.impact++;return id;
}
function tagImpact(node,id,kind){if(node&&id){node.dataset.cineImpact=String(id);node.dataset.cineImpactKind=kind;node.dataset.cineImpactAt=String(w.performance?.now?.()??Date.now());}return node;}
function impactStyle(amount,max,crit=false,fatal=false,blockedHit=false,fast=false){
 const strong=!!(!blockedHit&&(crit||fatal||max>0&&amount/max>=.12));return {strong,sparks:blockedHit?2:strong?5:3,holdMs:fast?strong?38:22:strong?60:42,shake:strong&&!fast};
}
function contactSparks(node,id,style){
 if(!node||!id||blocked())return;
 // Every contact shares its existing effect root; the global spark budget
 // stays bounded even for multi-target cards and rapid accepted actions.
 const flash=d.createElement('i');flash.className='tb-cine-contact-flash';flash.style.setProperty('--cine-hold',style.holdMs+'ms');node.append(flash);
 const count=[...live.keys()].reduce((sum,x)=>sum+(Number(x.dataset.cineSparkCount)||0),0),limit=Math.min(style.sparks,Math.max(0,12-count));
 node.dataset.cineSparkCount=String(limit);node.dataset.cineHoldMs=String(style.holdMs);
 for(let i=0;i<limit;i++){
  const spark=d.createElement('i'),angle=(i*2.399963+id*.43),dist=12+(i*7)%17;spark.className='tb-cine-contact-spark';
  spark.style.setProperty('--cine-spark-x',Math.round(Math.cos(angle)*dist)+'px');spark.style.setProperty('--cine-spark-y',Math.round(Math.sin(angle)*dist)+'px');
  spark.style.setProperty('--cine-spark-angle',Math.round(angle*180/Math.PI)+'deg');node.append(spark);
 }
}
function queueCamera(id,style){if(!style.shake||blocked()||w.TowerboundRework?.state?.account?.settings?.disable_screen_shake===true)return;zoom=Date.now();cameraImpact={id,at:zoom,painted:false};}
function paintCameraImpact(host){if(!host)return;if(cameraImpact&&!cameraImpact.painted&&Date.now()-cameraImpact.at<350&&!blocked()&&w.TowerboundRework?.state?.account?.settings?.disable_screen_shake!==true){if(cameraTimer)w.clearTimeout(cameraTimer);cameraHost?.classList.remove('tb-cine-zoom');cameraHost=host;cameraImpact.painted=true;host.classList.add('tb-cine-zoom');if(cameraImpact.id)host.dataset.cineCameraReceipt=String(cameraImpact.id);cameraTimer=w.setTimeout(()=>{host.classList.remove('tb-cine-zoom');delete host.dataset.cineCameraReceipt;if(cameraHost===host)cameraHost=null;cameraTimer=0;},470);}}
function blockImpact(actor,amount,fast,receipt){
 if(!isActive()||n(amount)<=0)return false;const b=box(actor);if(!b)return false;const id=claimImpact(receipt);if(id===false)return false;
 rememberArmorContact(actor);stats.blockImpact++;const style=impactStyle(amount,0,false,false,true,fast);
 const root=tagImpact(add('ring',b,{color:colors.block,width:60,height:60,ms:fast?230:420,receiptContact:!!id}),id,'contact');contactSparks(root,id,style);
 tagImpact(add('number',{x:b.x,y:b.top+b.height*.27},{text:'БЛОК '+Math.ceil(amount),color:colors.block,ms:fast?420:670,static:blocked()}),id,'number');return true;
}
function hit(actor,amount,type,fatal,fast,crit,max,receipt,deferPaint=null){
 if(!isActive()||n(amount)<=0)return false;const id=claimImpact(receipt);if(id===false)return false;
 if(transformArt?.actor===actor||transformArt?.img===actor)clearTransformation();
 // End the live segmented pose before capturing a genuine fatal ghost.
 // Otherwise the old rig and the collapse could both show in the same frame.
 if(fatal){const img=actor?.matches?.('img')?actor:actor?.querySelector?.('.new-enemy-img');stopActorMotion(img);}
 rememberArmorContact(actor);let b=box(actor);if(!b)return false;
 const color=receipt?.player?'#ff7b82':colors[type]||colors.physical;stats.hit++;lastArenaAt=Date.now();
 const style=impactStyle(amount,max,crit,fatal,false,fast),strong=style.strong;
 const climax=climaxProfile(scene?.enemies,Number(actor?.dataset?.target),type,fatal,fast,receipt);
 const boss=!!actor?.classList?.contains('tb-boss-enemy'),finish=finishProfile(fatal,boss,receipt);
 // Claim impact / armor contact immediately; only the nonfatal visual
 // bundle may wait for an already accepted, current authored swing.
 let painted=false,deferred=false,prepared=false;
 const prepare=()=>{if(prepared)return;prepared=true;if(!fatal&&actor?.dataset?.target!=null){const current=arena()?.querySelector('.new-enemy-item[data-target="'+n(actor.dataset.target)+'"]');if(current)b=box(current)||b;}};
 const paint=()=>{
 if(painted)return false;painted=true;prepare();
 if(strong){queueCamera(id,style);if(deferred)paintCameraImpact(arena());}
 if(crit&&id&&!receipt?.player)illuminate('critical',color,fast?215:410);
 if(fatal&&!blocked()&&b.src){
  stats.ghost++;const p={x:b.left+b.width/2,y:b.top+b.height/2},duration=fast?420:boss?1060:finish==='execution'?900:800;
  let ghost=null;const bossRig=w.TowerboundBossMotion;
  if(boss&&bossRig?.supports(b.src)){
   const exact=bossRig.ghostBounds?.(actor)||b,size=Math.min(1,260/exact.width,390/exact.height);
   ghost=add('ghost',{x:exact.left+exact.width/2,y:exact.top+exact.height/2},{width:exact.width*size,height:exact.height*size,ms:duration,color});
   if(ghost&&!bossRig.decorateDeath(ghost,b.src,fast,actor.querySelector?.('.new-enemy-img')?.dataset.bossPartState)){remove(ghost);ghost=null;}
  }
  if(!ghost&&!boss){
   const mob=w.TowerboundMobMotion,identity=actor?.dataset?.enemyId,profile=mob?.profileFor(b.src,identity);
   if(profile){const exact=mob.ghostBounds?.(actor)||b,size=Math.min(1,260/exact.width,390/exact.height);
    ghost=add('ghost',{x:exact.left+exact.width/2,y:exact.top+exact.height/2},{width:exact.width*size,height:exact.height*size,ms:duration,color});
    if(ghost&&!mob.decorateDeath(ghost,b.src,identity,fast)){remove(ghost);ghost=null;}
   }
  }
  if(!ghost)ghost=add('ghost',p,{src:b.src,width:Math.min(b.width,260),height:Math.min(b.height,390),ms:duration,color});
  if(ghost){tagImpact(ghost,id,'death');ghost.dataset.cineFinish=fast?'normal':finish;if(!boss&&finish==='normal'&&!ghost.classList.contains('tb-mob-motion-death')){const p=w.TowerboundMobMotion?.profileFor(b.src,actor?.dataset?.enemyId);if(p)ghost.dataset.cineMobDeath=p.death;}}
  const executionFx=finish==='execution'?showSpecializationFinisher(ghost,b,receipt,fast):null;
  if(executionFx){tagImpact(executionFx,id,'finisher');if(climax)ghost.dataset.cineFinale=climax.kind;}
  else if(climax)tagImpact(showClimax(ghost,b,climax),id,'finisher');
  if(climax&&ghost){if(climax.kind==='boss'&&lastBoss)lastBoss.defeated=true;illuminate('finish',climax.color,climax.kind==='boss'?940:640);}
 }
 let impact=null;
 if(!blocked()&&crit&&!fatal){const p=criticalProfile(type),size=fast?52:Math.round(clamp(Math.min(b.width,b.height)*.68,54,94));impact=add('critical',b,{color:p.color,width:size,height:size,ms:fast?240:530,receiptContact:!!id});if(impact){impact.dataset.cineCritical=p.shape;stats.critical++;}}
 else if(!blocked()&&(!fatal||id))impact=add(type==='physical'||type==='bleed'?'slash':'ring',b,{color,width:strong?74:46,height:type==='physical'||type==='bleed'?6:strong?74:46,ms:fast?230:430,receiptContact:!!id});
 tagImpact(impact,id,'contact');contactSparks(impact,id,style);
 if(finish==='execution')stats.execution++;
 tagImpact(add('number',{x:b.x,y:b.top+b.height*.27},{text:(finish==='execution'?'КАЗНЬ ':crit?'КРИТ ':'')+'−'+Math.ceil(amount)+(n(receipt?.absorbed)>0?' · БЛОК '+Math.ceil(receipt.absorbed):''),color:finish==='execution'?'#ffbd91':crit?'#ffdd8b':color,ms:fast?420:670,static:blocked()}),id,'number');return true;
 };
 if(!fatal&&typeof deferPaint==='function'){paint.prepare=prepare;deferred=deferPaint(paint);if(deferred)return true;}
 return paint();
}
function banner(text,kind='combo',color='#eac78b'){if(!isActive()||!text)return false;const r=arena().querySelector('.new-battle-middle')?.getBoundingClientRect();if(!r)return false;const ms=kind==='intro'?1300:kind==='phase'?1100:900;return !!add(kind,{x:r.left+r.width/2,y:kind==="combo"?r.bottom-32:r.top+r.height*.22},{text,color,ms,static:blocked()});}
function log(text,color){if(!/^КОМБО · |^РЕЗОНАНС · |^РЕЗОНАНС СТИХИЙ|^ТАЙНАЯ СВЯЗКА · /i.test(String(text)))return false;stats.combo++;return banner(text,'combo',color);}
function capture(node,owner,targetIndex,support){if(!isActive()||blocked()||!node)return null;const origin=center(node),target=center(support?arena().querySelector('.new-hero-stage-img'):arena().querySelector('.new-enemy-item[data-target="'+n(targetIndex)+'"] .new-enemy-img')),img=node.querySelector('.card-image');if(!origin)return null;return {origin,target,owner,src:img?.currentSrc||img?.src||'',name:node.querySelector('.card-name')?.textContent||'',rarity:[...node.classList].find(s=>s.startsWith('rarity-'))?.slice(7)||'',serial:++serial};}
// A distinct glyph/path per class, with branch colour and approved symbol art.
// This runs only for committed card receipts; it cannot change combat timing.
function classEffect(ticket,target,stage,color){
 const style=rig()?.effectProfile(ticket.owner,stage?.dataset.heroBranch||'');if(!style||!target)return false;
 const node=add('class-mark',target,{width:74,height:74,color:style.color,ms:520});
 if(!node)return false;node.dataset.cineClass=ticket.owner;node.dataset.cineShape=style.kind;
 const img=d.createElement('img');img.src='./assets/ui/visual210/symbols/'+style.symbol+'.webp';img.alt='';img.decoding='async';node.append(img);stats.classFx++;return true;
}
function bossEntrance(host,boss,field){
 if(blocked()||!field||!boss)return false;
 const r=field.getBoundingClientRect(),actor=host.querySelector('.tb-boss-enemy .new-enemy-img')||host.querySelector('.new-enemy-item[data-target="'+n(boss.index)+'"] .new-enemy-img');
 const image=actor?.currentSrc||actor?.src;
 if(!image||!r.width||r.height<100)return false;
 const theme=airTint[host.dataset.cineWeather]||'#f5cd91';const node=add('boss-card',{x:r.left+r.width/2,y:r.top+r.height*.36},{color:theme,ms:1250,width:Math.min(r.width*.7,252)});
 if(!node)return false;const img=d.createElement('img');img.src=image;img.alt='';img.decoding='async';const title=d.createElement('strong'),label=actor.closest('.new-enemy-item')?.querySelector('.new-enemy-name');title.textContent=String(label?.title||label?.textContent?.trim()||boss.name||'Страж башни').slice(0,70);const cap=d.createElement('small');cap.textContent='СТРАЖ БАШНИ';node.append(img,cap,title);stats.bossCinematic++;return true;
}
function accepted(ticket,pile,element){if(!ticket||!isActive()||blocked())return false;let color=colors[element]||classColors[ticket.owner]||colors.physical;
 if(ticket.serial>castSerial){castSerial=ticket.serial;if(element!=='physical'&&Object.hasOwn(colors,element))illuminate('spell',color,scene?.fastBattle?270:560);}
 const target=ticket.target||center(arena().querySelector('.new-hero-stage-img'));if(ticket.src&&target){add('card',ticket.origin,{src:ticket.src,to:target,width:44,height:56,color,ms:420});stats.card++;}const stage=arena().querySelector('.new-hero-stage');if(stage){stage.dataset.cineIlluminated='true';stage.style.setProperty('--cine-hero-light',color);setTimeout(()=>{if(stage.isConnected)delete stage.dataset.cineIlluminated;},480);}
 const special=['legendary','epic','mythic','godlike'].includes(ticket.rarity);
 if(special&&target){const key=symbols[ticket.owner]||'arcane',src=ticket.owner==='duelist'?'./assets/ui/main-menu/v2/swords-crossed.png':'./assets/ui/visual210/symbols/'+key+'.webp';add('legend',{x:target.x,y:target.y},{src,width:64,height:64,color:classColors[ticket.owner],ms:650});banner(ticket.name,'combo',classColors[ticket.owner]);}
 // The class glyph replaces the redundant per-card pile spark, not another layer.
 // Actual discard/exhaust changes and end-turn pile receipts remain untouched.
 const marked=classEffect(ticket,target,stage,color);
 if(!marked&&(pile==='discard'||pile==='exhaust')){const to=pile==='discard'?center(arena().querySelector('.tb-console-discard')):target;if(to)add('pile',ticket.origin,{to,color,ms:350});}
 return true;
}
function endTurn(receipt,piles){if(!receipt||!isActive()||blocked())return false;const seen=new Set(),destination=center(arena().querySelector('.tb-console-discard'));for(const {index,pile} of piles||[]){if(seen.has(pile))continue;const from=receipt.hand?.[index];if(!from)continue;seen.add(pile);const to=pile==='discard'?destination:{x:from.x,y:from.y-35};if(to)add('pile',from,{to,color:pile==='exhaust'?'#f0a45f':'#e2ca96',ms:350});if(seen.size===2)break;}return true;}
function forecast(actor,target,row){if(!actor)return;clearForecast(actor);const seg=lossSegment(target?.hp,target?.maxHp,row);if(!seg)return;let bar=actor.querySelector('.new-enemy-hp-bar');if(!bar)return;const marker=d.createElement('i');marker.className='tb-cine-loss';marker.style.left=seg.left+'%';marker.style.width=seg.width+'%';marker.setAttribute('aria-hidden','true');bar.append(marker);actor.classList.add('tb-cine-target-preview');}
function clearForecast(actor){for(const x of (actor?[actor]:[...d?.querySelectorAll('.tb-cine-target-preview')||[]])){x.classList.remove('tb-cine-target-preview');x.querySelectorAll('.tb-cine-loss').forEach(n=>n.remove());}}
function detail(actor,enemy){if(!actor||!enemy||!isActive())return false;d.querySelector('.tb-cine-target-dialog')?.remove();const el=d.createElement('div');el.className='tb-cine-target-dialog';const panel=d.createElement('section');panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Противник');const raid=actor.dataset.guildRaid==='true',title=d.createElement('h2'),renderedName=actor.querySelector('.new-enemy-img')?.getAttribute('alt')||enemy.name||'Враг';title.textContent=raid?(w.TowerboundLocale?.text?.(enemy.name)||enemy.name||'Враг'):(w.TowerboundLocale?.text?.(renderedName)||renderedName);const img=d.createElement('img');img.src=actor.querySelector('.new-enemy-img')?.src||'';img.alt=title.textContent;const hp=d.createElement('p');hp.textContent='Здоровье: '+Math.ceil(n(enemy.hp))+' / '+Math.ceil(n(enemy.maxHp))+' · Броня '+Math.ceil(n(enemy.shield));const intent=d.createElement('p'),node=actor.querySelector('.new-enemy-intent');intent.textContent=raid?(node?.title||node?.innerText||'Босс не атакует в рейде гильдии.'):'Следующее действие: '+(node?.title||node?.innerText||enemy.intent?.label||'Не объявлено');const statuses=d.createElement('p');statuses.textContent='Состояния: '+(['poison','bleed','burn','weak','vulnerable','stunned','reflectTurns'].filter(k=>n(enemy[k])>0).map(k=>({poison:'Яд',bleed:'Кровотечение',burn:'Горение',weak:'Слабость',vulnerable:'Уязвимость',stunned:'Оглушение',reflectTurns:'Отражение'}[k])+' '+n(enemy[k])).join(' · ')||'Нет');const card=actor.querySelector('.tb-announced-card b')?.textContent;if(card){const p=d.createElement('p');p.textContent="Подготовленная карта · "+card;panel.append(title,img,hp,intent,statuses,p);}else panel.append(title,img,hp,intent,statuses);
 // The compact arena stores complete rule text in accessible metadata. Keep
 // the direct target modal consistent with the separate selected disclosure.
 for(const selector of ['.new-enemy-threat','.new-enemy-tactic','.new-enemy-countdown','.tb-boss-phase','.tb-boss-break-meter']){
  const source=actor.querySelector(selector),text=source&&(source.getAttribute('aria-label')||source.getAttribute('title')||source.textContent)?.trim();
  if(text){const line=d.createElement('p');line.className='tb-cine-target-rule';line.textContent=text;panel.append(line);}
 }
 // Champion rules are independent of numeric status stacks. Preserve the full
 // accessible wording even when the arena chip uses its compact copy.
 for(const source of actor.querySelectorAll('.new-enemy-statuses>span.new-enemy-status')){
  const text=(source.getAttribute('aria-label')||source.title||source.textContent)?.trim();if(text){const line=d.createElement('p');line.className='tb-cine-target-rule';line.textContent=text;panel.append(line);}
 }
 w.TowerboundBossIdentity?.detail(actor,enemy,panel,scene);if(enemy.type==='boss'){try{w.TowerboundSpeech?.mountBoss?.(panel,enemy.name||title.textContent,enemy.phase)}catch(_){}}const close=d.createElement('button');close.type='button';close.textContent='ЗАКРЫТЬ';close.addEventListener('click',()=>el.remove());panel.append(close);el.append(panel);el.addEventListener('click',e=>{if(e.target===el)el.remove();e.stopPropagation();});el.addEventListener('keydown',e=>{if(e.key==='Escape')el.remove()});d.body.append(el);close.focus({preventScroll:true});return true;}
function alignWound(actor,p,r){
 let mark=actor.querySelector('.tb-cine-wound-mark');
 if(actor.dataset.cineWound==='healthy'||!p?.src){mark?.remove();return;}
 if(!mark){mark=d.createElement('i');mark.className='tb-cine-wound-mark';mark.setAttribute('aria-hidden','true');actor.append(mark);}
 Object.assign(mark.style,{left:(p.left-r.left)+'px',top:(p.top-r.top)+'px',width:p.width+'px',height:p.height+'px'});
 const url='url("'+String(p.src).replace(/["\\\r\n]/g,'')+'")';mark.style.maskImage=url;mark.style.webkitMaskImage=url;
}
function sync(host,b,c,maxHp,src,chapter){
 if(!host||!b){resetAir();clearCamera();const finalGhost=[...live.keys()].filter(n=>n.classList.contains('tb-cine-ghost')).at(-1);for(const node of allFx())if(node.dataset.cineImpact&&node.dataset.cineImpact!==finalGhost?.dataset.cineImpact)remove(node);clearTransformation();rig()?.sync(null);w.TowerboundMobMotion?.sync(null);w.TowerboundBossMotion?.sync(null,null);scene=null;roster.clear();hand.clear();armor.clear();armorContacts.clear();evadeSerial++;bossPhase=0;syncProtectedFx(null,null);return;}
 rig()?.sync(host,b);
 const fresh=scene!==b,oldRoster=roster,oldHand=hand,phaseBefore=bossPhase;
 if(fresh){clear();scene=b;bossPhase=0;zoom=0;lastBoss=null;oldRoster.clear();oldHand.clear();armor.clear();}
 if(blocked()||b.paused){clearTransformation();}
 if(transformNode&&(!transformArt?.img.isConnected||transformArt.host!==host||transformArt.src!==(transformArt.img.currentSrc||transformArt.img.src)||!b.enemies.some(e=>e.index===Number(transformNode.dataset.transformForm)&&e.alive&&e.hp>0)))remove(transformNode);
 const transition=transformation;const form=transition?.form,transitionValid=transition&&transition.state===b&&b.enemies.includes(form)&&form.alive&&form.hp>0&&Date.now()-transition.created<=1000;
 lastBackground=String(src||'');lastArenaAt=Date.now();host.dataset.cineWeather=arenaWeather(host,src,chapter);host.dataset.cineLowHp=wound(c?.run?.playerHp,maxHp)==='critical'?'true':'false';
 const actors=[...host.querySelectorAll('.new-enemy-item[data-target]')],next=new Set(),nextArmor=new Map();
 const boss=(b.enemies||[]).find(e=>e.type==='boss'&&e.alive&&e.hp>0);
 if(boss)lastBoss={name:boss.name||'Страж башни',index:boss.index};
 const heroClass=c?.classId,identity=rig()?.effectProfile(heroClass,c?.branch);if(identity){host.dataset.cineVisualClass=heroClass;host.style.setProperty('--cine-class-color',identity.color);}
 const phase=Math.max(0,n(boss?.phase));host.dataset.cinePhase=String(phase);bossPhase=phase;
 const field=host.querySelector('.new-battle-middle');
 syncAir(host,field,b,boss);
 syncStacks(host,fresh);
 paintCameraImpact(host);
 if(fresh&&boss&&phase<=1){stats.intro++;illuminate('gate',airTint[host.dataset.cineWeather],1280);if(!blocked()){host.classList.add('tb-cine-intro-active');setTimeout(()=>host.classList.remove('tb-cine-intro-active'),1400);}if(!bossEntrance(host,boss,field))banner(host.querySelector('.tb-boss-enemy .new-enemy-name')?.title||boss.name||'Страж башни','intro','#f5cd91');}
 else if(!fresh&&boss&&phase>phaseBefore&&phaseBefore>0){stats.phase++;illuminate('gate','#e489bc',880);banner('ФАЗА '+phase+' · '+(b.phaseNotice?.split(' · ')[1]||boss.name||'Босс'),'phase','#e2a5d9');const p=box(host.querySelector('.tb-boss-enemy'));if(p&&!blocked())add('ring',p,{width:Math.min(160,p.width),height:Math.min(160,p.width),color:'#e2a5d9',ms:780});}
 // Read actor geometry in one phase, then perform style/DOM writes. Mixing a
 // geometry read with each status/icon insertion forced repeated arena layout.
 const shadow=new Map();for(const a of actors){const art=a.querySelector('.new-enemy-img');if(art?.complete&&art.naturalWidth){const p=box(a),r=a.getBoundingClientRect();if(p)shadow.set(a,{width:Math.max(28,p.width*.61),top:p.top+p.height-r.top-6,p,r});}}
 for(const a of actors){const e=b.enemies.find(v=>n(v.index)===n(a.dataset.target));if(!e)continue;const key=e.index+'|'+String(e.id||e.mobId||e.name||e.role);next.add(key);
  a.dataset.cineWound=wound(e.hp,e.maxHp);
  const align=()=>{if(!a.isConnected)return;const p=box(a),r=a.getBoundingClientRect();if(p){a.style.setProperty('--cine-shadow-width',Math.max(28,p.width*.61)+'px');a.style.setProperty('--cine-shadow-top',(p.top+p.height-r.top-6)+'px');alignWound(a,p,r);}};
  const art=a.querySelector('.new-enemy-img'),measured=shadow.get(a);if(measured){a.style.setProperty('--cine-shadow-width',measured.width+'px');a.style.setProperty('--cine-shadow-top',measured.top+'px');alignWound(a,measured.p,measured.r);}else if(!art?.complete)art?.addEventListener('load',align,{once:true});
  if(a.dataset.cineWound==='healthy')a.querySelector('.tb-cine-wound-mark')?.remove();
  const armorNow=armorState(e),breakKind=armorTransition(armor.get(key),armorNow,armorContacts.has(String(e.index)));nextArmor.set(key,armorNow);
  a.dataset.cineArmor=armorNow.plateBroken?'broken':armorNow.shield>0?'guarded':'none';
  if(breakKind){stats.armorBreak++;if(!blocked()&&measured?.p){const p=measured.p,size=Math.round(clamp(Math.min(p.width,p.height)*.72,44,96));const effect=add('armor-break',p,{color:breakKind==='plate'?'#e7c894':'#acd9ff',width:size,height:size,ms:480});if(effect)effect.dataset.cineBreak=breakKind;}}
  a.dataset.cineStatus=[e.poison>0?'poison':'',e.bleed>0?'bleed':'',e.burn>0?'burn':''].filter(Boolean).join(' ');
  let btn=a.querySelector('.tb-cine-target-info');if(!btn){btn=d.createElement('button');btn.className='tb-cine-target-info';btn.type='button';btn.textContent='i';btn.setAttribute('aria-label','Информация: '+(e.name||'противник'));btn.addEventListener('click',ev=>{ev.preventDefault();ev.stopPropagation();detail(a,e);});a.querySelector('.tb-perspective-enemy-plate')?.append(btn);}
  w.TowerboundBossIdentity?.decorate(a,e,b);const transformed=!fresh&&transitionValid&&e===form;if(transformed)presentTransformation(transition,a,host);
  if(!fresh&&!transformed&&!oldRoster.has(key)){const show=()=>{if(!a.isConnected||blocked())return;const p=box(a);if(p){stats.summon++;add('portal',{x:p.x,y:p.top+p.height*.85},{src:'./assets/ui/arena-tournament/timer.webp',width:100,height:100,color:'#c69af3',ms:750});a.classList.add('tb-cine-summoned');setTimeout(()=>a.classList.remove('tb-cine-summoned'),650);}};w.requestAnimationFrame(show);}
 }
 roster=next;armor=nextArmor;armorContacts.clear();w.TowerboundBossMotion?.sync(host,b);
 const nextHand=new Set(),cards=[...host.querySelectorAll('#cardHand [data-card-play]')];for(let i=0;i<cards.length;i++){const card=c?.hand?.[i],key=String(card?.instanceId||card?.uid||'')||String(card?.id||'')+'|'+i;nextHand.add(key);if(!fresh&&!oldHand.has(key)&&!blocked()){cards[i].classList.add('tb-cine-drawn');stats.draw++;}}
 hand=nextHand;
 w.TowerboundMobMotion?.sync(host);syncProtectedFx(host,b);
}
function heroDefeat(character,fast=false){
 if(!isActive()||blocked()||!character)return false;
 const img=arena()?.querySelector('.new-hero-stage-img'),motion=rig();
 if(!img?.complete||!img.naturalWidth||!motion?.decorateHeroDefeat)return false;
 stopActorMotion(img);const frozen=motion.freezeSource?.(img);const bounds=box(img);motion.thawSource?.(img,frozen);
 if(!bounds?.src)return false;
 const factor=Math.min(1,220/bounds.width,340/bounds.height);
 const node=add('hero-defeat',{x:bounds.left+bounds.width/2,y:bounds.top+bounds.height/2},{width:bounds.width*factor,height:bounds.height*factor,ms:fast?420:820,color:'#edb498'});
 if(!node||!motion.decorateHeroDefeat(node,bounds.src,character.classId,character.branch,fast)){if(node)remove(node);return false;}
 return true;
}
function victory(overlay){if(!overlay||!lastBackground||Date.now()-lastArenaAt>15000)return false;overlay.classList.add('tb-cine-victory','tb-aaa-victory');if(lastBoss)overlay.dataset.aaaBossVictory='true';stats.victoryReveal++;const modal=overlay.querySelector('.tb-victory-modal');if(modal){const crest=d.createElement('img');crest.className='tb-aaa-victory-crest';crest.src='./assets/ui/main-menu/v2/swords-crossed.png';crest.alt='';crest.setAttribute('aria-hidden','true');modal.prepend(crest);for(const li of modal.querySelectorAll('.tb-victory-loot li:not(.is-empty)')){li.dataset.aaaAward='true';}}overlay.style.setProperty('--cine-victory-bg','url("'+lastBackground.replace(/["\\]/g,'')+'")');const ghost=[...live.keys()].filter(n=>n.classList.contains('tb-cine-ghost')).at(-1),finisher=ghost?.dataset.cineFinisherReceipt?[...live.keys()].find(n=>n.classList.contains('tb-cine-finisher')&&n.dataset.cineFinisherReceipt===ghost.dataset.cineFinisherReceipt):null;const finalContact=ghost?.dataset.cineImpact?allFx().filter(n=>n.dataset.cineImpact===ghost.dataset.cineImpact&&['contact','number'].includes(n.dataset.cineImpactKind)):[];for(const node of allFx())if(node!==ghost&&node!==finisher&&!finalContact.includes(node))remove(node);if(ghost?.dataset.cineFinale&&finisher&&!blocked()){overlay.dataset.cineClimax=lastBoss?.defeated?'boss':ghost.dataset.cineFinale;overlay.style.setProperty('--cine-climax-color',finisher.style.getPropertyValue('--cine-color'));}if(ghost)overlay.append(ghost);if(finisher)overlay.append(finisher);finalContact.forEach(node=>overlay.append(node));pruneNumberLayer();pruneProtectedFx();lastArenaAt=0;return true;}
function noteCast(){stats.cast++;}
function resumeAir(){
 const host=arena();if(!scene||!host||blocked()||scene.paused)return;
 syncAir(host,host.querySelector('.new-battle-middle'),scene,scene.enemies?.find(e=>e.type==='boss'&&e.alive&&e.hp>0));
}
function status(){return {...stats,active:live.size,canvas:0,maxNodes:cap,numberActive:numberLive.size,numberPeak,maxNumberNodes:numberCap};}
if(d){d.addEventListener('tb:combat-animation',e=>{if(transformArt?.img===e.target)clearTransformation();},true);d.addEventListener('visibilitychange',()=>{if(d.hidden)clear();else resumeAir()});w.addEventListener?.('pagehide',clear);w.addEventListener?.('resize',clearTransformation,{passive:true});w.addEventListener?.('resize',()=>syncProtectedFx(arena(),scene),{passive:true});w.matchMedia?.('(prefers-reduced-motion: reduce)')?.addEventListener?.('change',()=>{if(blocked())clear();else resumeAir()});}
return Object.freeze({protectedFxClip,refreshProtectedFx,isActive,blocked,wound,criticalProfile,armorState,armorTransition,finishProfile,climaxProfile,specializationFinisher,lossSegment,atmosphere,hit,blockImpact,impactStyle,reaction,banner,log,capture,accepted,endTurn,forecast,clearForecast,sync,heroDefeat,victory,clear,status,detail,noteCast,captureTransformation,commitTransformation});
});
