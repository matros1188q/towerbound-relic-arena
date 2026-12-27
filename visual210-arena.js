/* Visual210 #31–40: aesthetic-only arena extension, no game state writes. */
(function(w){
 'use strict';
 if(w.__TB_VISUAL210_ARENA__)return;w.__TB_VISUAL210_ARENA__=true;
 const d=w.document,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),tau=Math.PI*2;
 // WebKit (including all iOS browsers) has especially tight compositor
 // memory limits while a large hero mesh, page layers and transient FX coexist.
 // Keep the same semantics, but one small raster surface and fewer particles.
 const ua=String(w.navigator?.userAgent||''),compact=/AppleWebKit/i.test(ua)&&(/iPhone|iPad|iPod/i.test(ua)||!/(Chrome|Chromium|Edg|OPR|Android)/i.test(ua));
 // Real WebKit multi-card/end-turn A/B demonstrated that the augmented
 // arena path can crash the page process even with DOM-only effects.
 // Preserve the previously verified arena implementation on iOS/WebKit.
 // Chromium retains the full new presentation. Do not wrap legacy hooks here.
 if(compact){
  // CSS can style original nodes without mounting any new effect.
  if(d.documentElement)d.documentElement.dataset.v210ArenaNative='true';
  w.TowerboundVisual210Arena=Object.freeze({attach:()=>true,stats:()=>({compact:true,safeFallback:true,activeJobs:0,timers:0,layer:false,depth:false,peakCanvasPixels:0}),palette:()=>['#d6c2a0','#8a8795']});
  return;
 }
 const maxJobs=9;
 const neutral=Object.freeze(['#d6c2a0','#8a8795']);
 const paletteCache=new Map();
 let backdropObserver=null,paletteSource='',currentPalette=neutral;
 function colors(data){
  let rr=0,gg=0,bb=0,total=0;
  for(let i=0;i<data.length;i+=4){const r=data[i],g=data[i+1],b=data[i+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b);if(data[i+3]<128||hi<25||lo>210)continue;const weight=(hi-lo+12)*Math.min(1,hi/120);rr+=r*weight;gg+=g*weight;bb+=b*weight;total+=weight}
  if(!total)return neutral;
  const rgb=[rr/total,gg/total,bb/total],hex=(base,mix)=>'#'+rgb.map((v,i)=>Math.round(Math.max(0,Math.min(255,v*mix+base[i]*(1-mix)))).toString(16).padStart(2,'0')).join('');
  return [hex([235,219,198],.47),hex([145,144,158],.65)];
 }
 function applyPalette(value){currentPalette=value;for(const node of [field,depth])if(node){node.style.setProperty('--v210-rim-color',value[0]);node.style.setProperty('--v210-fog-color',value[1]);}}
 function sampleBackdrop(){
  if(compact)return;
  const backdrop=field?.closest('.new-battle-wrap')?.querySelector(':scope > .tb-arena-bg-layer')||field?.querySelector(':scope > .tb-arena-bg-layer');
  const css=backdrop?.style.backgroundImage||'',match=css.match(/^url\(["']?(.*?)["']?\)$/);if(!match)return;
  let src;try{const u=new URL(match[1],w.location.href);if(u.origin!==w.location.origin||!/^https?:$/.test(u.protocol))return;src=u.href}catch(_){return}
  if(src===paletteSource)return;paletteSource=src;
  if(paletteCache.has(src)){applyPalette(paletteCache.get(src));return;}applyPalette(neutral);
  const expected=scene,expectedField=field,img=new w.Image();
  img.onload=()=>{if(scene!==expected||field!==expectedField||paletteSource!==src)return;
   try{const c=d.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,16,16);const value=colors(x.getImageData(0,0,16,16).data);if(paletteCache.size>=8)paletteCache.delete(paletteCache.keys().next().value);paletteCache.set(src,value);applyPalette(value);}catch(_){}};
  img.src=src;
 }
 function watchBackdrop(next){backdropObserver?.disconnect();backdropObserver=null;paletteSource='';applyPalette(neutral);if(compact)return;
  const arena=next.closest('.new-battle-wrap')||next;
  if(w.MutationObserver){const watchLayer=()=>{const bg=arena.querySelector(':scope > .tb-arena-bg-layer');if(bg)backdropObserver.observe(bg,{attributes:true,attributeFilter:['style']});sampleBackdrop()};backdropObserver=new w.MutationObserver(watchLayer);backdropObserver.observe(arena,{childList:true});watchLayer();}
  sampleBackdrop();
 }
 const elements=Object.freeze({physical:'#e9d8b4',bleed:'#f27b8b',fire:'#ff9e54',ice:'#a9e9ff',frost:'#a9e9ff',water:'#80d6ef',earth:'#d5b576',poison:'#a5d86d',dark:'#bba0ef',arcane:'#c7a6ff',magic:'#c7a6ff',holy:'#ffdf86',light:'#ffdf86',lightning:'#a8ddff'});
 const motion=w.matchMedia?.('(prefers-reduced-motion: reduce)'),reduced=()=>!!motion?.matches||d.body?.classList.contains('tbp-low-effects')||d.body?.classList.contains('tbv2199-low')||w.TowerboundRework?.state?.account?.settings?.disable_particles===true,visible=()=>!d.hidden;
 const actorArt=actor=>actor?.matches?.('img')?actor:actor?.querySelector?.('.new-enemy-img,.new-hero-stage-img');
 const activeActor=(art)=>art?.closest?.('.new-enemy-item,.new-hero-stage')||null;
 const strong=intent=>!!intent&&(intent.bossFatal||intent.phaseSurge||['boss_heavy','boss_double','boss_quake','heavy','strong_hit'].includes(String(intent.type)));
 let originalArena=null,originalAnim=null,scene=null,field=null,depth=null,shadows=new WeakMap(),introShown=false,lastThreat='',resizeRaf=0,actorRaf=0,actorObserver=null,actorLoadListener=null,actorRetries=0;
 let canvas=null,ctx=null,layer=null,origin=null,raf=0,expiry=0,lastFrame=0,jobs=[],timers=new Set(),ephemera=new Set(),fatalActors=new WeakSet(),lastNumber=null,lastImpact=null;
 const stats={compact,compactCasts:0,compactSupportCasts:0,compactImpacts:0,compactFatal:0,peakCanvasPixels:0,mounts:0,hits:0,criticals:0,heavy:0,disintegrations:0,tiles:0,intros:0,threats:0,peakJobs:0,frames:0};
 const clock=()=>w.performance?.now?.()||Date.now();
 const defer=(fn,ms)=>{let id=w.setTimeout(()=>{timers.delete(id);fn()},Math.max(0,ms));timers.add(id);return id};
 function removeNode(node){if(!node)return;node.remove?.();ephemera.delete(node)}
 function releaseCanvas(){if(canvas){canvas.remove();if(compact){canvas.width=1;canvas.height=1;}}canvas=ctx=null;lastFrame=0;}
 function resetFx(){
  if(raf)w.cancelAnimationFrame(raf);raf=0;if(expiry)w.clearTimeout(expiry);expiry=0;
  for(const id of timers)w.clearTimeout(id);timers.clear();
  for(const node of ephemera)node.remove?.();ephemera.clear();
  jobs.length=0;releaseCanvas();layer?.remove();layer=origin=null;lastNumber=lastImpact=null;fatalActors=new WeakSet();
 }
 function clearScene(){resetFx();stopActorWatch();backdropObserver?.disconnect();backdropObserver=null;paletteSource='';currentPalette=neutral;if(field){delete field.dataset.v210Arena;field.style.removeProperty('--v210-rim-color');field.style.removeProperty('--v210-fog-color');}if(resizeRaf)w.cancelAnimationFrame(resizeRaf);resizeRaf=0;depth?.remove();depth=null;shadows=new WeakMap();field=null;scene=null;introShown=false;lastThreat='';}
 function bounds(){
  if(!field?.isConnected)return null;const b=field.getBoundingClientRect(),hud=field.querySelector('.new-hero-side')?.getBoundingClientRect();
  const top=Math.max(0,b.top),left=Math.max(0,b.left),right=Math.min(w.innerWidth,b.right),bottom=Math.min(w.innerHeight,b.bottom,hud&&hud.top>top?hud.top:b.bottom);
  if(!(right-left>15&&bottom-top>15))return null;return {left,top,width:right-left,height:bottom-top,right,bottom};
 }
 function rectOf(img){
  if(!img)return null;const r=img.getBoundingClientRect();if(!(r.width>1&&r.height>1))return null;
  // Real object-fit:contain anchor, not the transparent element's rectangular padding.
  const ratio=Number(img.naturalWidth)/Number(img.naturalHeight),scale=Number.isFinite(ratio)&&ratio>0?Math.min(r.width/img.naturalWidth,r.height/img.naturalHeight):0;
  const width=scale?img.naturalWidth*scale:r.width,height=scale?img.naturalHeight*scale:r.height;
  return {left:r.left+(r.width-width)/2,top:r.bottom-height,width,height,right:r.left+(r.width+width)/2,bottom:r.bottom};
 }
 function ensureLayer(){
  const b=bounds();if(!b)return false;
  if(layer?.isConnected&&origin&&Math.abs(origin.left-b.left)<2&&Math.abs(origin.top-b.top)<2&&Math.abs(origin.width-b.width)<3&&Math.abs(origin.height-b.height)<3)return true;
  resetFx();origin=b;layer=d.createElement('div');layer.className='v210-arena-fx';if(compact)layer.dataset.v210Compact='true';layer.setAttribute('aria-hidden','true');Object.assign(layer.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px'});d.body.appendChild(layer);
  return true;
 }
 function ensureCanvas(){
  if(compact)return false;
  if(!ensureLayer())return false;if(canvas&&ctx)return true;
  const c=d.createElement('canvas'),scale=compact?Math.min(.75,Math.sqrt(120000/Math.max(1,origin.width*origin.height))):Math.min(1.5,Math.max(1,w.devicePixelRatio||1));c.className='v210-arena-canvas';c.width=Math.ceil(origin.width*scale);c.height=Math.ceil(origin.height*scale);stats.peakCanvasPixels=Math.max(stats.peakCanvasPixels,c.width*c.height);c.style.width=origin.width+'px';c.style.height=origin.height+'px';
  let x;try{x=c.getContext('2d',compact?{alpha:true}:{alpha:true,desynchronized:true})||c.getContext('2d')}catch(_){return false}if(!x)return false;
  x.scale(scale,scale);layer.prepend(c);canvas=c;ctx=x;return true;
 }
 function renderFrame(now){
  raf=0;if(!scene||!field?.isConnected||!visible()||reduced()||!ctx){resetFx();return;}
  if(compact&&lastFrame&&now-lastFrame<30){raf=w.requestAnimationFrame(renderFrame);return;}lastFrame=now;
  ctx.clearRect(0,0,origin.width,origin.height);stats.frames++;
  for(let i=jobs.length-1;i>=0;i--){const j=jobs[i],t=clamp((now-j.start)/j.duration);if(t>=1){jobs.splice(i,1);continue;}ctx.save();try{ctx.translate(-origin.left,-origin.top);j.paint(ctx,t)}catch(_){jobs.splice(i,1)}finally{ctx.restore()}}
  if(jobs.length)raf=w.requestAnimationFrame(renderFrame);else{if(expiry)w.clearTimeout(expiry);expiry=0;releaseCanvas();if(!ephemera.size){layer?.remove();layer=origin=null;}}
 }
 function paintJob(duration,paint){
  if(compact||reduced()||!visible()||!ensureCanvas())return false;
  if(jobs.length>=maxJobs)jobs.shift();jobs.push({start:clock(),duration,paint});stats.peakJobs=Math.max(stats.peakJobs,jobs.length);
  if(expiry)w.clearTimeout(expiry);expiry=w.setTimeout(()=>{if(raf)w.cancelAnimationFrame(raf);raf=0;jobs.length=0;releaseCanvas();expiry=0;if(!ephemera.size){layer?.remove();layer=origin=null}},Math.max(...jobs.map(j=>j.start+j.duration))-clock()+180);
  if(!raf)raf=w.requestAnimationFrame(renderFrame);return true;
 }
 function softGlow(x,y,r,color){const g=ctx.createRadialGradient(x,y,0,x,y,Math.max(2,r));g.addColorStop(0,'#fff9e8');g.addColorStop(.25,color);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);}
 function number(p,amount,crit,fast){
  if(!ensureLayer()||!visible())return null;const n=d.createElement('span');n.className='v210-damage-value';n.dataset.v210Critical=crit?'true':'false';n.textContent='−'+Math.ceil(amount);n.setAttribute('aria-hidden','true');
  n.style.left=clamp(p.x-origin.left,42,Math.max(42,origin.width-42))+'px';n.style.top=clamp(p.y-origin.top-p.h*.22,20,Math.max(20,origin.height-30))+'px';
  n.style.setProperty('--v210-number-ms',(fast?480:780)+'ms');if(reduced())n.classList.add('v210-damage-static');
  layer.appendChild(n);ephemera.add(n);lastNumber={node:n,at:clock(),x:p.x,y:p.y,critical:crit};
  const cap=Array.from(ephemera).filter(el=>el.matches?.('.v210-damage-value'));if(cap.length>(compact?3:7))removeNode(cap[0]);
  defer(()=>{removeNode(n);if(!ephemera.size&&!jobs.length){layer?.remove();layer=origin=null}},reduced()?620:fast?540:860);return n;
 }
 function compactMark(kind,x,y,color,ms,extra={},angle=null){
  if(!visible()||reduced()||!ensureLayer())return false;
  const n=d.createElement('i');n.className='v210-compact-mark v210-compact-'+kind;n.setAttribute('aria-hidden','true');
  Object.assign(n.style,{left:(x-origin.left)+'px',top:(y-origin.top)+'px',...extra});n.style.setProperty('--v210-mark-color',color);n.style.setProperty('--v210-mark-ms',ms+'ms');if(angle!==null)n.style.setProperty('--v210-mark-angle',angle);
  const existing=Array.from(ephemera).filter(el=>el.matches?.('.v210-compact-mark'));while(existing.length>=2)removeNode(existing.shift());
  layer.appendChild(n);ephemera.add(n);defer(()=>{removeNode(n);if(!ephemera.size&&!jobs.length){layer?.remove();layer=origin=null}},ms+60);return true;
 }
 const classColors={assassin:'#f27b8b',bishop:'#ffdf86',dragonkin:'#ff9e54',destroyer:'#e9d8b4',duelist:'#a9e9ff',elemental:'#bba0ef',shaman:'#a5d86d'};
 function cast(actor,id,fx,fast,support,supportKind){
  if(!compact)return originalArena.cast?.(actor,id,fx,fast,support,supportKind);
  if(!scene||!field?.isConnected||reduced())return;
  const a=rectOf(field.querySelector('.new-hero-stage-img')),b=support?a:rectOf(actorArt(actor));if(!a||!b)return;
  const color=support?'#a8d8ef':elements[String(fx||'')]||classColors[String(id||'')]||elements.physical;
  const x=a.left+a.width*.62,y=a.top+a.height*.52,tx=b.left+b.width*.5,ty=b.top+b.height*.48;
  let drawn;if(support){drawn=compactMark('ring',tx,ty,color,fast?270:500,{width:'56px',height:'56px'});}
  else{const dx=tx-x,dy=ty-y,len=Math.max(8,Math.hypot(dx,dy));drawn=compactMark('trail',x,y,color,fast?180:300,{width:len+'px',height:'7px'},Math.atan2(dy,dx)+'rad');}
  if(drawn){stats.compactCasts++;if(support)stats.compactSupportCasts++;}
 }
 function sameImpact(rect){return !!(lastImpact&&rect&&clock()-lastImpact.at<80&&['left','top','width','height'].every(k=>Math.abs(rect[k]-lastImpact.rect[k])<3));}
 function compactHit(rect,from,opts,critical,fast){
  if(!compact)return originalAnim.hitFx?.(rect,from,opts,critical,fast);
  if(reduced()||!rect||sameImpact(rect))return;
  const color=elements[String(opts?.type||'physical')]||elements.physical;
  if(compactMark('ring',rect.left+rect.width*.5,rect.top+rect.height*.5,color,fast?230:360,{width:critical?'70px':'42px',height:critical?'70px':'42px'}))stats.compactImpacts++;
 }
 function compactDeath(rect){
  if(!compact)return originalAnim.deathBurst?.(rect);
  if(reduced()||!rect||(sameImpact(rect)&&lastImpact.fatal))return;
  compactMark('ring',rect.left+rect.width*.5,rect.top+rect.height*.5,'#e9d8b4',400,{width:'70px',height:'70px'});
 }
 function captureSilhouette(img,r){
  if(compact)return null;
  if(!img?.complete||!img.naturalWidth||!img.naturalHeight)return null;
  try{const tex=d.createElement('canvas'),ratio=r.width/r.height;tex.width=Math.max(24,Math.min(compact?72:120,Math.round((compact?56:90)*Math.sqrt(ratio))));tex.height=Math.max(24,Math.min(compact?88:156,Math.round(tex.width/ratio)));const c=tex.getContext('2d',{willReadFrequently:true});if(!c)return null;c.drawImage(img,0,0,tex.width,tex.height);const data=c.getImageData(0,0,tex.width,tex.height).data,tiles=[];const nx=compact?4:6,ny=compact?6:9,sw=tex.width/nx,sh=tex.height/ny;
   for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){let found=false;for(let a=0;a<3&&!found;a++)for(let b=0;b<3&&!found;b++){const px=Math.min(tex.width-1,Math.floor((x+(a+.5)/3)*sw)),py=Math.min(tex.height-1,Math.floor((y+(b+.5)/3)*sh));found=data[(py*tex.width+px)*4+3]>35;}if(found)tiles.push({x,y,sw,sh});}
   if(!tiles.length)return null;return {tex,tiles,nx,ny};
  }catch(_){return null}
 }
 function burst(actor,amount,type,fatal,fast){
  // Called only after damage actually dealt. Current mounted scene is exact same
  // object used by the resolver; animCrit is the real roll, never guessed from damage.
  if(!scene||!field?.isConnected||!Number.isFinite(Number(amount))||Number(amount)<=0||!visible())return;
  const art=actorArt(actor),r=rectOf(art);if(!r)return;const p={x:r.left+r.width*.5,y:r.top+r.height*.48,h:r.height},crit=!!scene.animCrit;
  const index=Number(activeActor(art)?.dataset.target),target=Number.isInteger(index)?scene.enemies?.find(e=>Number(e.index)===index):null;
  const heavy=crit||!!fatal||!!(Number(target?.maxHp)>0&&Number(amount)/Number(target.maxHp)>=.20),col=elements[String(type||'physical')]||elements.physical;
  stats.hits++;if(crit)stats.criticals++;if(heavy)stats.heavy++;
  number(p,Number(amount),crit,!!fast);if(reduced())return;
  if(compact){
   // iOS/desktop WebKit: only DOM marks; never allocate a hit/ash raster.
   // One real lethal receipt gets an actor-sized ash fade, no cloned sprite.
   const k=fatal?'ash':(heavy?'ring':(type==='physical'||type==='bleed'||!type?'slash':'ring'));
   const size=fatal?clamp(r.width*.78,42,130):heavy?70:42;
   const painted=compactMark(k,p.x,p.y,col,fast?290:fatal?630:heavy?460:310,{width:size+'px',height:(fatal?clamp(r.height*.65,48,190):k==='slash'?5:size)+'px'});
   if(painted){const rect=art.getBoundingClientRect();lastImpact={rect:{left:rect.left,top:rect.top,width:rect.width,height:rect.height},at:clock(),fatal:!!fatal};stats.compactImpacts++;
    if(fatal){stats.compactFatal++;const node=activeActor(art);if(node)fatalActors.add(node);}
   }
   return;
  }
  const ash=fatal?captureSilhouette(art,r):null,slash=type==='physical'||type==='bleed'||!type;
  const count=compact?(fatal?12:heavy?9:6):(fatal?26:heavy?18:10),particles=Array.from({length:count},(_,i)=>{const angle=i*2.39996,dist=(heavy?48:25)+(i*17%43);return {vx:Math.cos(angle)*dist,vy:Math.sin(angle)*dist-(fatal?35:15),size:1+(i%3)*.5};});
  const ms=(fatal?900:heavy?680:410)*(fast?.66:1);
  const started=paintJob(ms,(c,t)=>{
   if(ash){const tileW=r.width/ash.nx,tileH=r.height/ash.ny;c.globalCompositeOperation='source-over';for(const tile of ash.tiles){const delay=(ash.ny-tile.y)*.025+(tile.x%3)*.018,u=clamp((t-delay)/.67),dx=(tile.x-(ash.nx-1)*.5)*7*u*u+(Math.sin(tile.x*13+tile.y)*22)*u,dy=-u*u*(24+(tile.y*11+tile.x*7)%45),scale=1-u*.42;c.globalAlpha=(1-u)*.85;c.drawImage(ash.tex,tile.x*tile.sw,tile.y*tile.sh,tile.sw,tile.sh,r.left+tile.x*tileW+dx,r.top+tile.y*tileH+dy,tileW*scale,tileH*scale);}}
   c.globalCompositeOperation=compact?'source-over':'lighter';const f=Math.max(0,1-t*2.7);c.globalAlpha=f*(heavy?.30:.19);if(f>0)softGlow(p.x,p.y,Math.min(100,25+p.h*.17)*(1+t*.8),col);
   if(slash){const u=clamp(t/.42),a=Math.sin(Math.PI*u)*.9;if(a>0){const len=Math.min(160,Math.max(58,r.width*.82+(heavy?25:0))),w0=heavy?7:4,dx=len*.55;c.globalAlpha=a*.36;c.strokeStyle=col;c.lineWidth=w0*2;c.lineCap='round';c.beginPath();c.moveTo(p.x-dx,p.y+len*.29);c.quadraticCurveTo(p.x,p.y-len*.38,p.x+dx*u,p.y-len*.24);c.stroke();c.globalAlpha=a;c.strokeStyle='#fff6dc';c.lineWidth=w0*.47;c.stroke();}}
   if(heavy){for(let i=0;i<(compact?1:2);i++){const u=clamp((t-i*.10)/.85);if(u<=0||u>=1)continue;c.globalAlpha=(1-u)*(.55-i*.12);c.strokeStyle=i?col:'#ffe9b3';c.lineWidth=2.1-u;c.beginPath();c.ellipse(p.x,p.y,(14+u*95),(10+u*47),-.19,0,tau);c.stroke();}}
   c.globalAlpha=(1-t)*.78;c.strokeStyle=col;for(const q of particles){const x=p.x+q.vx*t,y=p.y+q.vy*t+24*t*t;c.lineWidth=q.size*(1-t*.4);c.beginPath();c.moveTo(x,y);c.lineTo(x-q.vx*.07,y-q.vy*.07);c.stroke();}
  });
  if(started&&ash){stats.disintegrations++;stats.tiles+=ash.tiles.length;const node=activeActor(art);if(node)fatalActors.add(node);}
 }
 function attachDepth(next){
  depth?.remove();shadows=new WeakMap();depth=d.createElement('div');depth.className='v210-arena-depth';if(compact)depth.dataset.v210Compact='true';depth.setAttribute('aria-hidden','true');
  for(const cls of ['v210-far-rays','v210-horizon-fog','v210-ground-plane','v210-actor-shadows','v210-rim-plane','v210-front-vignette','v210-danger-veil']){const n=d.createElement('div');n.className=cls;depth.appendChild(n)}
  next.dataset.v210Arena='true';next.prepend(depth);applyPalette(currentPalette);watchBackdrop(next);
  updateDepth();watchActorLayout(next);
 }
 function stopActorWatch(){if(actorRaf)w.cancelAnimationFrame(actorRaf);actorRaf=0;actorRetries=0;actorObserver?.disconnect();actorObserver=null;if(field&&actorLoadListener)field.removeEventListener?.('load',actorLoadListener,true);actorLoadListener=null;}
 function scheduleActorLayout(){if(actorRaf||!field?.isConnected)return;actorRaf=w.requestAnimationFrame(()=>{actorRaf=0;if(!field?.isConnected||!depth?.isConnected)return;updateDepth();const expected=field.querySelectorAll('.new-hero-stage,.new-enemy-item').length,actual=depth.querySelectorAll('.v210-shadow').length;if(actual<expected&&actorRetries++<(compact?1:8))scheduleActorLayout();else if(compact&&actual>=expected&&actorLoadListener){field.removeEventListener?.('load',actorLoadListener,true);actorLoadListener=null;}});}
 function watchActorLayout(next){if(actorRaf)w.cancelAnimationFrame(actorRaf);actorRaf=0;actorRetries=0;actorObserver?.disconnect();actorObserver=null;if(compact&&depth?.querySelectorAll('.v210-shadow').length>=next.querySelectorAll('.new-hero-stage,.new-enemy-item').length)return;actorLoadListener=()=>{if(!compact)actorRetries=0;scheduleActorLayout()};next.addEventListener?.('load',actorLoadListener,true);if(!compact&&w.ResizeObserver){actorObserver=new w.ResizeObserver(()=>{actorRetries=0;scheduleActorLayout()});actorObserver.observe(next);for(const img of next.querySelectorAll('.new-hero-stage-img,.new-enemy-img'))actorObserver.observe(img);}scheduleActorLayout();}
 function updateDepth(){
  if(!field?.isConnected||!depth?.isConnected)return;
  const b=depth.getBoundingClientRect(),h=field.querySelector('.new-hero-side')?.getBoundingClientRect();
  // The absolute layer is anchored to the actual first grid row (arena actors),
  // not a cached viewport height. Keep local coordinates correct under transforms.
  const sx=depth.offsetWidth>0?b.width/depth.offsetWidth:1,sy=depth.offsetHeight>0?b.height/depth.offsetHeight:1;
  const height=Math.max(0,(h&&h.top>b.top?Math.min(b.height,h.top-b.top):b.height)/(sy||1));
  const shade=depth.querySelector('.v210-actor-shadows'),rim=depth.querySelector('.v210-rim-plane');if(!compact){shade.replaceChildren();rim.replaceChildren();shadows=new WeakMap();}
  for(const actor of field.querySelectorAll('.new-hero-stage,.new-enemy-item')){const img=actorArt(actor),r=rectOf(img);if(!r)continue;
   const s=compact&&shadows.get(actor)||d.createElement('i');s.className='v210-shadow';s.dataset.v210Actor=actor.matches('.new-hero-stage')?'hero':String(actor.dataset.target??'enemy');Object.assign(s.style,{left:((r.left+r.width*.5-b.left)/(sx||1))+'px',top:clamp((r.bottom-b.top)/(sy||1)-2,3,Math.max(3,height-2))+'px',width:clamp(r.width/(sx||1)*.66,28,156)+'px',height:clamp(r.height/(sy||1)*.12,9,25)+'px'});if(!s.isConnected)shade.appendChild(s);shadows.set(actor,s);
   if(compact){s.style.setProperty('--v210-halo-w',Math.max(25,r.width/(sx||1))+'px');s.style.setProperty('--v210-halo-h',Math.max(25,r.height/(sy||1)*.8)+'px');continue;}
   const src=img?.currentSrc||img?.src;if(!src)continue;let u;try{u=new URL(src,w.location.href);if(u.origin!==w.location.origin||!/^https?:$/.test(u.protocol))continue}catch(_){continue}
   // Alpha-sized halo behind visible artwork. No filter/transform is applied to
   // original hero/enemy nodes; rig, status glows, attack pose remain unchanged.
   const halo=d.createElement('i');halo.className='v210-silhouette-light';Object.assign(halo.style,{left:(r.left-b.left)/(sx||1)+'px',top:(r.top-b.top)/(sy||1)+'px',width:r.width/(sx||1)+'px',height:r.height/(sy||1)+'px'});if(!compact)halo.style.setProperty('--v210-silhouette','url("'+u.href.replace(/["\\\n\r]/g,'')+'")');rim.appendChild(halo);
  }
 }
 function announceThreat(){
  if(!scene||!field)return;const foe=(scene.enemies||[]).find(e=>e?.alive&&Number(e.hp)>0&&strong(e.intent));
  const key=foe?String(scene.round||1)+':'+foe.index+':'+String(foe.intent?.type||'')+':'+String(foe.intent?.turn??foe.turnsTaken??0)+':'+Number(!!foe.intent?.phaseSurge)+':'+Number(!!foe.intent?.bossFatal):'';
  if(!foe){delete depth.dataset.v210Danger;lastThreat='';return;}
  depth.dataset.v210Danger='true';if(key!==lastThreat){lastThreat=key;stats.threats++;const veil=depth.querySelector('.v210-danger-veil');if(!compact&&!reduced()&&visible()&&veil?.animate)try{veil.animate([{opacity:.2},{opacity:.8,offset:.3},{opacity:.38}],{duration:630,easing:'ease-out'});}catch(_){} }
 }
 function intro(name){
  if(!scene||!field?.isConnected||introShown||!visible()||!name||!ensureLayer())return;introShown=true;stats.intros++;const card=d.createElement('section');card.className='v210-boss-intro';card.setAttribute('aria-hidden','true');
  const kicker=d.createElement('small'),title=d.createElement('b'),sigil=d.createElement('i');kicker.textContent='СТРАЖ БАШНИ';title.textContent=String(name).slice(0,160);sigil.textContent='◆';card.append(sigil,kicker,title);layer.appendChild(card);ephemera.add(card);
  if(reduced())card.classList.add('v210-intro-static');defer(()=>{removeNode(card);if(!ephemera.size&&!jobs.length){layer?.remove();layer=origin=null}},reduced()?950:1350);
 }
 function mount(next,battle){
  try{originalArena.mount?.(next,battle)}catch(error){console.warn('[visual210] original arena mount skipped',error)}
  if(!next||!battle||next.closest(".tb-perspective-pve")){clearScene();return;}if(scene!==battle){clearScene();scene=battle;}
  if(field!==next)stopActorWatch();field=next;stats.mounts++;if(!depth?.isConnected||depth.parentElement!==next)attachDepth(next);else if(!compact)updateDepth();announceThreat();
  if(!introShown&&Number(battle.round||1)<=1){const boss=next.querySelector('.tb-boss-enemy .new-enemy-img'),name=boss?.alt||boss?.closest('.tb-boss-enemy')?.querySelector('.new-enemy-name')?.title;if(name)intro(name);}
 }
 function shadowMotion(event){
  if(reduced()||!scene||!field||!visible())return;const actor=activeActor(event.target);if(!actor||!field.contains(actor))return;const s=shadows.get(actor);if(!s?.animate)return;const cls=String(event.detail?.className||''),hit=/hit|flinch|crit/i.test(cls),attack=/attack|lunge/i.test(cls);if(!hit&&!attack)return;
  if(compact){if(!s.classList.contains('v210-shadow-pulse')){s.classList.add('v210-shadow-pulse');defer(()=>s.classList.remove?.('v210-shadow-pulse'),420);}return;}
  try{s.getAnimations?.().forEach(a=>a.cancel());s.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:.86},{transform:'translate(-50%,-50%) translateX('+(attack?(actor.matches('.new-hero-stage')?11:-9):4)+'px) scale(1.16,.72)',opacity:.64,offset:.34},{transform:'translate(-50%,-50%) scale(1)',opacity:.86}],{duration:Math.min(500,Number(event.detail?.duration)||350),easing:'ease-out'});}catch(_){}
 }
 function attach(){
  if(!w.TowerboundArena||!w.TowerboundAnim)return false;if(originalArena)return true;
  originalArena=w.TowerboundArena;originalAnim=w.TowerboundAnim;
  w.TowerboundArena={...originalArena,mount,cast,burst,clearFx(){try{originalArena.clearFx?.()}finally{resetFx()}}};
  w.TowerboundAnim=Object.freeze({...originalAnim,hitFx:compactHit,deathBurst:compactDeath,bossIntro(name){if(scene&&field){intro(name);return;}return originalAnim.bossIntro?.(name);},defeatGhost(actor,...args){if(actor&&fatalActors.has(actor)){fatalActors.delete(actor);return;}return originalAnim.defeatGhost?.(actor,...args);}});
  // Non-bubbling animation events still traverse the capture phase.
  d.addEventListener('tb:combat-animation',shadowMotion,true);return true;
 }
 function onResize(){resetFx();if(resizeRaf)w.cancelAnimationFrame(resizeRaf);resizeRaf=w.requestAnimationFrame(()=>{resizeRaf=0;if(field?.isConnected){updateDepth();scheduleActorLayout()}});}
 motion?.addEventListener?.('change',()=>{resetFx();if(field?.isConnected)updateDepth()});let previousReduced=reduced();if(w.MutationObserver&&d.body)new w.MutationObserver(()=>{const active=reduced();if(active&&!previousReduced)resetFx();previousReduced=active;}).observe(d.body,{attributes:true,attributeFilter:['class']});w.addEventListener('resize',onResize);d.addEventListener('visibilitychange',()=>{if(!visible())resetFx()});w.addEventListener('pagehide',clearScene);
 if(!attach())d.addEventListener('DOMContentLoaded',attach,{once:true});
 w.TowerboundVisual210Arena=Object.freeze({attach,stats:()=>({...stats,activeJobs:jobs.length,timers:timers.size,layer:!!layer?.isConnected,depth:!!depth?.isConnected,shadows:depth?.querySelectorAll('.v210-shadow').length||0,activeRaf:!!raf,activeExpiry:!!expiry}),palette:()=>currentPalette.slice(),strong:intent=>!!strong(intent)});
})(window);
