// TowerBound: short-lived light, weapon trails and falling ash in viewport coordinates.
(function(w){
 'use strict';
 const d=w.document, tau=2*Math.PI, clamp=x=>Math.min(1,Math.max(0,x));
 const colors={water:'#30c8de',earth:'#c79b61',arcane:'#ad84ff',light:'#ffe489',frost:'#78eaff',assassin:'#fa3855',bishop:'#ffd36c',dragonkin:'#ff7626',destroyer:'#ffad58',duelist:'#a4ddff',elemental:'#9c8bff',shaman:'#4fffc1',fire:'#ff7626',ice:'#78eaff',poison:'#8cdc4b',dark:'#bd70ff',bleed:'#ed3053',holy:'#ffe489',lightning:'#9ee8ff'};
 const low=()=>d.body?.classList?.contains("tbp-low-effects")||d.body?.classList?.contains("tbv2199-low")||w.TowerboundRework?.state?.account?.settings?.disable_particles===true;
 const reduce=w.matchMedia('(prefers-reduced-motion: reduce)');
 const art=el=>el?.matches('img')?el:el?.querySelector('.new-enemy-img,.new-hero-stage-img');
 const hero=()=>d.querySelector('#tbRpg .new-hero-stage-img');
 const jobs=[];
 let canvas,ctx,raf,origin,scene,mist,expiry;
 function reset(){
  clearTimeout(expiry);
  cancelAnimationFrame(raf);raf=0;jobs.length=0;canvas?.remove();canvas=ctx=null;d.querySelectorAll(".tb-strike-value,.tb-rear-cast-effect").forEach(n=>n.remove());
 }
 function point(el){
  const r=art(el)?.getBoundingClientRect();
  if(!r?.width||!r.height)return null;
  return {x:r.left+r.width*.5,y:r.top+r.height*.54,w:r.width,h:r.height};
 }
 // Start visual time on the first frame, not during the synchronous card
 // resolver/redraw. WebKit's software rig can delay that frame beyond the
 // whole spell duration. Keep the wait bounded even if frames never run.
 const FIRST_FRAME_GRACE=2000;
 function armExpiry(){
  clearTimeout(expiry);
  if(!jobs.length)return;
  const end=Math.max(...jobs.map(j=>(j.start===null?j.created+FIRST_FRAME_GRACE:j.start)+j.duration));
  expiry=setTimeout(reset,Math.max(0,end-performance.now())+200);
 }
 function frame(now){
  raf=0;
  if(!d.body.classList.contains('tb-battle-lock')||reduce.matches||low()||d.hidden){reset();return;}
  ctx.clearRect(0,0,origin.width,origin.height);
  let started=false;
  for(let i=0;i<jobs.length;){
   const j=jobs[i];
   if(j.start===null){
    const late=Math.max(0,now-j.created);
    // On slow frames, show a brief real flash instead of extending a stale
    // effect by the full duration and competing with the character rig.
    if(late>150)j.duration=Math.min(j.duration,Math.max(180,j.duration-late));
    j.start=now;started=true;
   }
   const t=clamp((now-j.start)/j.duration);
   if(t>=1){jobs.splice(i,1);continue;}
   ctx.save();
   try{j.paint(t)}catch(e){jobs.splice(i,1);ctx.restore();continue}
   ctx.restore();i++;
  }
  if(jobs.length){if(started)armExpiry();raf=requestAnimationFrame(frame);}else reset();
 }
 function run(duration,paint){
  if(reduce.matches||low()||d.hidden)return;
  if(!canvas){
   const field=d.querySelector('#tbRpg .new-battle-middle');
   if(!field)return;
   const box=field.getBoundingClientRect(),scale=Math.min(2,w.devicePixelRatio||1);
   origin={x:box.left,y:box.top,width:box.width,height:box.height};
   canvas=d.createElement('canvas');canvas.id='tbStrikeLight';canvas.setAttribute('aria-hidden','true');
   canvas.width=Math.ceil(box.width*scale);canvas.height=Math.ceil(box.height*scale);
   canvas.style.cssText='position:fixed;pointer-events:none;z-index:1000010;left:'+box.left+'px;top:'+box.top+'px;width:'+box.width+'px;height:'+box.height+'px';
   ctx=canvas.getContext('2d');ctx.scale(scale,scale);d.body.appendChild(canvas);
  }
  if(jobs.length>=18)jobs.shift();
  jobs.push({start:null,created:performance.now(),duration,paint(t){ctx.translate(-origin.x,-origin.y);paint(t)}});
  armExpiry();
  if(!raf)raf=requestAnimationFrame(frame);
 }
 function glow(x,y,r,color,strength){
  if(r<1)return;
  ctx.save();ctx.globalAlpha*=clamp(strength);
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fff9db');g.addColorStop(.18,color);g.addColorStop(1,color+'00');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore();
 }
 function stroke(color,width,alpha=1){
  ctx.save();ctx.globalAlpha*=clamp(alpha);ctx.lineJoin='round';ctx.lineCap='round';
  for(const [factor,a,ink] of [[4,.15,color],[1.7,.64,color],[.58,1,'#fffbea']]){
   ctx.save();ctx.globalAlpha*=a;ctx.strokeStyle=ink;ctx.lineWidth=width*factor;ctx.stroke();ctx.restore();
  }
  ctx.restore();
 }
 function seal(x,y,r,t,color){
  ctx.save();ctx.translate(x,y);ctx.rotate(t);
  ctx.beginPath();
  for(const radius of [r,r*.75]){ctx.moveTo(radius,0);ctx.arc(0,0,radius,0,tau)}
  for(let i=0;i<12;i++){
   ctx.rotate(tau/12);ctx.moveTo(r*.84,0);ctx.lineTo(r*(i%3?1:1.28),0);
   if(i%3===0){ctx.lineTo(r*.87,r*.13);ctx.lineTo(r*.72,0);ctx.lineTo(r*.87,-r*.13);ctx.lineTo(r*1.28,0)}
  }
  stroke(color,1.3);ctx.restore();
 }
 function cast(actor,id,fx,fast,support,supportKind){
  const a=point(hero()),b=support?a:point(actor);if(!a||!b||reduce.matches)return false;
  const kind=['heal','ward','buff'].includes(supportKind)?supportKind:'',c=support?({heal:'#83e7b0',ward:'#93d7ff',buff:'#f5d28e'}[kind]||'#7ddbff'):colors[fx]||colors[id]||'#f9ce83';
  // Perspective mode uses a short native light trail instead of a second
  // full-scene raster on top of the new large central character artwork.
  // This method is called only after the actual played-card receipt.
  if(hero()?.closest('.tb-perspective-pve')){
   if(low()||d.hidden)return false;
   // Only the accepted support-card receipt reaches this path, after actual effects.
   if(support)w.TowerboundAAASpriteMotion?.support?.(hero(),supportKind,fast);
   w.TowerboundPveCinema?.noteCast();const node=d.createElement('i');node.className='tb-rear-cast-effect '+(support?'tb-rear-support'+(kind?' tb-rear-support-'+kind:''):'tb-rear-trail');
   // Only existing magical caster attacks receive the soft plume; melee and support retain their authored trails.
   if(!support&&['elemental','shaman','bishop'].includes(id)&&['water','earth','arcane','light','frost','fire','ice','poison','dark','holy','lightning','magic','burn'].includes(fx))node.classList.add('tb-rear-magic');
   node.setAttribute('aria-hidden','true');node.style.setProperty('--rear-cast-color',c);
   const fromX=a.x,fromY=a.y-a.h*.05,toX=b.x,toY=b.y,dx=toX-fromX,dy=toY-fromY;
   if(support){node.style.left=toX+'px';node.style.top=toY+'px';node.style.width=kind==='ward'?'66px':'54px';node.style.height=kind==='ward'?'76px':'54px';}
   else{node.style.left=fromX+'px';node.style.top=fromY+'px';node.style.width=Math.max(16,Math.hypot(dx,dy))+'px';node.style.height='8px';node.style.setProperty('--rear-cast-angle',Math.atan2(dy,dx)+'rad');}
   const duration=fast?300:620;node.style.setProperty('--rear-cast-duration',duration+'ms');node.style.animation='none';node.style.opacity='.8';node.style.transform=support?'translate(-50%,-50%) scale(.8)':'rotate('+Math.atan2(dy,dx)+'rad) scaleX(.35)';d.body.append(node);
   while(d.querySelectorAll('.tb-rear-cast-effect').length>1)d.querySelector('.tb-rear-cast-effect')?.remove();
   // Slow WebKit can spend the whole trail duration redrawing the articulated
   // hero before a single frame is shown. Begin on the next painted frame,
   // with a hard lifetime bound and the same one-node cap.
   const hardExpiry=setTimeout(()=>node.remove(),FIRST_FRAME_GRACE+duration+100);
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(!node.isConnected||d.hidden||low()||reduce.matches){clearTimeout(hardExpiry);node.remove();return;}
    node.style.removeProperty('animation');node.style.removeProperty('opacity');node.style.removeProperty('transform');clearTimeout(hardExpiry);setTimeout(()=>node.remove(),duration+100);
   }));
   return true;
  }
  const ms=fast?100:220,tail=fast?200:370;
  const x=a.x+a.w*.18,y=a.y,dx=b.x-x,dy=b.y-y;
  run(ms+tail,t=>{
   const time=t*(ms+tail),u=clamp(time/ms),v=clamp((time-ms)/tail),fade=1-v;
   ctx.globalCompositeOperation='lighter';ctx.globalAlpha=fade;
   glow(x,y,12+u*18,c,.75*(1-u));
   if(support){seal(b.x,b.y,18+u*22+v*9,v*.6,c);glow(b.x,b.y,57,c,.22);return}
   if(id==='bishop'){
    seal(b.x,b.y,12+u*24,-v,c);
    ctx.beginPath();ctx.moveTo(b.x,b.y-180);ctx.lineTo(b.x,b.y-180*(1-u)+v*40);stroke(c,2+u*3);
   }else if(id==='destroyer'){
    const floor=b.y+b.h*.39;
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+dx*.6,y-100,b.x,floor-155*(1-u));stroke(c,3);
    if(v>0){ctx.beginPath();ctx.ellipse(b.x,floor,8+v*92,4+v*16,0,0,tau);stroke(c,2)}
   }else if(id==='duelist'){
    for(let i=0;i<3;i++){
     const p=clamp(u*1.5-i*.25),s=clamp(p-.55+v);
     if(p<=s)continue;
     ctx.beginPath();ctx.moveTo(x+dx*s,y+dy*s);ctx.lineTo(x+(dx+18)*p,y+dy*p+(i-1)*11);stroke(c,i===1?2.8:1.2);
    }
   }else if(id==='elemental'){
    const p=x+dx*u,q=y+dy*u;seal(p,q,10+u*9+v*21,t*2,c);
    ctx.beginPath();ctx.moveTo(x,y);
    for(let i=1;i<=13;i++)ctx.lineTo(x+dx*u*i/13,y+dy*u*i/13+(i===13?0:Math.sin(i*37+Math.floor(time/45))*9));
    stroke(c,2,1-v*2);
   }else if(id==='shaman'||id==='dragonkin'){
    const n=id==='shaman'?2:5;
    for(let i=0;i<n;i++){
     const curve=h=>Math.sin(Math.PI*h)*(i-(n-1)/2)*(n===2?76:19)-Math.sin(h*6)*6;
     const h=clamp(u+v*.45),s=clamp(u-.35+v*.95);
     ctx.beginPath();
     for(let j=0;j<=12;j++){const f=s+(h-s)*j/12;ctx.lineTo(x+dx*f,y+dy*f+curve(f))}
     stroke(c,n===2?2:3,.65);glow(x+dx*h,y+dy*h+curve(h),n===2?13:18,c,.67);
    }
   }else{
    for(const dir of [-1,1]){
     const p=clamp(u*1.35-(dir>0?.35:0)+v*.42);
     ctx.beginPath();
     for(let j=0;j<=20;j++){
      const f=clamp(p-(1-j/20)*.69*(1-v));
      ctx.lineTo(x+(dx+20)*f,y+dy*f+dir*(Math.sin(f*Math.PI)*43-14*f));
     }
     stroke(c,2.4);
    }
   }
   if(v>0)glow(b.x,b.y,45+v*22,c,fade*.56);
  });
 }
 function damageValue(p,amount,fatal,fast,staticOnly){
  const n=d.createElement('span');n.className='tb-strike-value';n.textContent='−'+Math.ceil(amount);n.setAttribute('aria-hidden','true');
  n.style.left=p.x+'px';n.style.top=(p.y-p.h*.25)+'px';n.style.color=fatal?'#ffbf74':'#fff4cd';
  d.body.appendChild(n);
  if(staticOnly||!n.animate){n.style.transform='translate(-50%,0)';setTimeout(()=>n.remove(),620);return;}
  const anim=n.animate([{opacity:0,transform:'translate(-50%,8px) scale(.7)'},{opacity:1,transform:'translate(-50%,-6px) scale(1.2)',offset:.18},{opacity:1,transform:'translate(-50%,-14px)',offset:.6},{opacity:0,transform:'translate(-50%,-35px)'}],{duration:fast?460:770});
  anim.onfinish=anim.oncancel=()=>n.remove();setTimeout(()=>n.remove(),fast?660:970);
 }
 function burst(actor,amount,type,fatal,fast){if(w.TowerboundPveCinema?.isActive()){w.TowerboundPveCinema.hit(actor,amount,type,fatal,fast,false,0);return;}
  if(d.hidden||!Number.isFinite(Number(amount))||Number(amount)<=0)return;
  const p=point(actor),img=art(actor);if(!p)return;
  if(reduce.matches||low()){damageValue(p,amount,fatal,fast,true);return;}
  const c=colors[type]||'#ffb85b',box=img.getBoundingClientRect();
  // Capture before the model removes dead opponents. Split the silhouette into ash.
  let ash;
  if(fatal&&img.naturalWidth){
   ash=d.createElement('canvas');ash.width=144;ash.height=Math.max(1,Math.round(144*box.height/box.width));
   ash.getContext('2d').drawImage(img,0,0,ash.width,ash.height);
  }
  const particles=Array.from({length:fatal?32:10},(_,i)=>{
   const angle=i*2.39996,s=22+(i*19)%57;
   return [Math.cos(angle)*s,Math.sin(angle)*s-26];
  });
  run((fatal?880:650)*(fast?.72:1),t=>{
   if(ash&&t<.8){
    const sw=ash.width/8,sh=ash.height/13;
    for(let i=0;i<104;i++){
     const col=i%8,row=i>>3,f=clamp((t-.015*row-.07*Math.sin(i*4))/.55);
     ctx.globalAlpha=(1-f)*.94;
     ctx.drawImage(ash,col*sw,row*sh,sw,sh,box.left+col*box.width/8+f*f*(14+Math.sin(i)*28),box.top+row*box.height/13-f*f*(38+28*Math.cos(i*13)),box.width/8*(1-f),box.height/13*(1-f));
    }
   }
   ctx.globalAlpha=1-t;ctx.globalCompositeOperation='lighter';
   for(const [vx,vy] of particles){
    const dx=p.x+vx*t,dy=p.y+vy*t+44*t*t;
    ctx.beginPath();ctx.moveTo(dx,dy);ctx.lineTo(dx+vx*.065,dy+(vy+88*t)*.065);ctx.strokeStyle=c;ctx.lineWidth=1.6;ctx.stroke();
   }
  });
  damageValue(p,amount,fatal,fast,false);
 }
 function recoil(actor,attack){
  const img=art(actor);if(!img||reduce.matches||low()||d.hidden||!img.animate)return;
  const fast=actor.closest('.tb-fast-battle'),dx=attack?-12:6;
  img.style.transformOrigin='50% 92%';
  img.animate([{translate:'0px',rotate:'0deg'},{translate:dx+'px',rotate:(attack?-7:6)+'deg',offset:attack?.38:.16},{translate:-dx*.16+'px',rotate:'-1deg',offset:.72},{translate:'0px',rotate:'0deg'}],{duration:(attack?500:325)*(fast?.58:1),easing:'ease-out'});
 }
 // One engraved dial per scene. No per-frame SVG mutations.
 function dial(){
  const ring=Array.from({length:48},(_,i)=>{
   const tick=i%4===0?'M0 -71 L-3 -78 0 -89 3 -78Z M0 -91V-98':'M0 -77V-82';
   return '<path transform="rotate('+i*7.5+')" d="'+tick+'"/>';
  }).join('');
  return '<svg viewBox="-101 -101 202 202" fill="none" stroke="#f8d39a" stroke-width=".76">'+
   '<circle r="84"/><circle r="74"/><circle r="70"/><circle r="47"/>'+ring+
   '<path d="M0 -70 49 49 -70 0 49 -49 0 70 -49 -49 70 0 -49 49Z"/>'+
   '<path d="M0 -46 7 -8 46 0 7 8 0 46 -7 8 -46 0 -7 -8Z" fill="#fcda9726"/></svg>';
 }
 const engraving=dial();
 function mount(field,battle){
  const changed=scene!==battle;
  if(changed){if(scene)releaseMeshes();reset();scene=battle;d.querySelectorAll('.tb-strike-value').forEach(n=>n.remove())}
  if(!field){mist=null;return}if(field.closest(".tb-perspective-pve")){mist?.remove();mist=null;return}
  field.style.setProperty('--aura',colors[field.querySelector('.new-hero-stage')?.dataset.heroClass]||'#ec9246');
  // The actual actor CSS already owns its grounded idle cycle. Never layer a
  // second infinite Web Animation on it on every renderer mount.
  field.querySelectorAll('.new-enemy-img').forEach(img=>img.getAnimations?.().filter(a=>a.id==='tbBreath').forEach(a=>a.cancel()));
  if(!changed&&mist){field.prepend(mist);return}
  const motes=d.createElement('div');motes.className='tb-vault-light';motes.setAttribute('aria-hidden','true');
  motes.innerHTML=engraving;
  for(let i=0;i<17;i++){
   const ember=d.createElement('i');
   ember.style.cssText='left:'+(i*47%98)+'%;bottom:'+(i*23%64)+'%;animation-delay:-'+(i*.83)+'s;animation-duration:'+(5+i%5)+'s';
   motes.appendChild(ember);
  }
  mist=motes;field.prepend(motes);
 }
 reduce.addEventListener?.('change',()=>{
  const img=hero();
  if(reduce.matches){
   reset();
   if(img){
    img.__tbRig?.restore();img.__tbAssassinRig?.restore();
    img.__tbRig=null;img.__tbAssassinRig=null;
   }
   d.querySelectorAll('#tbRpg .new-enemy-img').forEach(n=>n.getAnimations().filter(a=>a.id==='tbBreath').forEach(a=>a.cancel()));
  }else{
   w.TowerBoundAssassinRig?.scan();w.TowerBoundClassRigs?.scan();
  }
 });
 w.addEventListener('resize',reset);
 d.addEventListener('visibilitychange',()=>{if(d.hidden)reset()});
 let wasLow=low();if(w.MutationObserver&&d.body)new MutationObserver(()=>{const active=low();if(active&&!wasLow)reset();wasLow=active;}).observe(d.body,{attributes:true,attributeFilter:['class']});
 // Shared mesh pipeline. Texture coordinates and triangle indices change only on
 // hero swaps. Submit the deformed character in one indexed draw per frame.
 let device=null,initialized=false;
 function gpu(){
  const target=d.createElement('canvas');
  target.width=target.height=512;
  const gl=target.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false});
  if(!gl)return null;
  const program=gl.createProgram(),buffers=[];let textureHandle=null,released=false;
  const release=()=>{if(released)return;released=true;for(const b of buffers)gl.deleteBuffer(b);if(textureHandle)gl.deleteTexture(textureHandle);gl.deleteProgram(program);try{const ext=gl.getExtension('WEBGL_lose_context');if(!gl.isContextLost())ext?.loseContext();}catch(_){};};
  try{
  function shader(kind,source){
   const shader=gl.createShader(kind);
   try{gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
   }finally{gl.deleteShader(shader);}
  }
  shader(gl.VERTEX_SHADER,'attribute vec2 p;attribute vec2 uv;varying vec2 v;void main(){v=uv;gl_Position=vec4(p.x/256.-1.,1.-p.y/256.,0.,1.);}');
  shader(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D hero;varying vec2 v;void main(){gl_FragColor=texture2D(hero,v);}');
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Mesh program unavailable');
  gl.useProgram(program);
  function attribute(name){
   const b=gl.createBuffer(),loc=gl.getAttribLocation(program,name);buffers.push(b);
   gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(loc);
   gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
   return b;
  }
  const pos=attribute('p'),uv=attribute('uv');
  const elements=gl.createBuffer();buffers.push(elements);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
  textureHandle=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,textureHandle);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  let texture,textureKey,gridKey,triKey,vertices;
  const draw=(ctx,tex,grid,tri,pts,key)=>{
   if(released||gl.isContextLost())return false;
   if(texture!==tex||textureKey!==key){
    texture=tex;textureKey=key;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tex);
   }
   if(gridKey!==grid||triKey!==tri||vertices?.length!==2*pts.length){
    gridKey=grid;triKey=tri;
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(tri.flat()),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,uv);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(grid.flatMap(v=>v.p.map(n=>n/512))),gl.STATIC_DRAW);
    vertices=new Float32Array(2*pts.length);
    // Reserve once for this topology; update the identical positions in-place.
    gl.bindBuffer(gl.ARRAY_BUFFER,pos);gl.bufferData(gl.ARRAY_BUFFER,vertices.byteLength,gl.STREAM_DRAW);
   }
   for(let i=0;i<pts.length;i++){vertices[i*2]=pts[i][0];vertices[i*2+1]=pts[i][1]}
   gl.bindBuffer(gl.ARRAY_BUFFER,pos);gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);
   gl.clear(gl.COLOR_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,tri.length*3,gl.UNSIGNED_SHORT,0);
   ctx.drawImage(target,0,0);return true;
  };
  draw.release=release;return draw;
  }catch(error){release();throw error;}
 }
 // Software fallback for WebKit without WebGL. Rasterize the same triangles
 // directly instead of clipping hundreds of full-size canvases on each frame.
 function software(ctx,tex,grid,tri,pts,key){
  const edge=tex.width;
  let cache=tex.__mesh;
  if(!cache||cache.key!==key){
   const image=ctx.createImageData(edge,edge);
   cache=tex.__mesh={key,image,out:new Uint32Array(image.data.buffer),
    src:new Uint32Array(tex.getContext('2d').getImageData(0,0,edge,edge).data.buffer)};
  }
  const {out,src,image}=cache;
  out.fill(0);
  for(const [a,b,c] of tri){
   const [x,y]=pts[a],[x1,y1]=pts[b],[x2,y2]=pts[c];
   const dx=x1-x,dy=y1-y,ex=x2-x,ey=y2-y,det=dx*ey-dy*ex;
   if(Math.abs(det)<.001)continue;
   const [u,v]=grid[a].p,[u1,v1]=grid[b].p,[u2,v2]=grid[c].p;
   const l=Math.max(0,Math.floor(Math.min(x,x1,x2))),r=Math.min(edge,Math.ceil(Math.max(x,x1,x2)));
   const top=Math.max(0,Math.floor(Math.min(y,y1,y2))),bot=Math.min(edge,Math.ceil(Math.max(y,y1,y2)));
   for(let j=top;j<bot;j++){
    const ty=j+.5-y;
    for(let i=l;i<r;i++){
     const tx=i+.5-x,s=(tx*ey-ty*ex)/det,t=(ty*dx-tx*dy)/det;
     if(s<-.00001||t<-.00001||s+t>1.00001)continue;
     const px=Math.min(edge-1,(u+s*(u1-u)+t*(u2-u))|0),py=Math.min(edge-1,(v+s*(v1-v)+t*(v2-v))|0);
     out[j*edge+i]=src[py*edge+px];
    }
   }
  }
  ctx.putImageData(image,0,0);return true;
 }
 function mesh(...args){
  if(!initialized){initialized=true;try{device=gpu()}catch{device=null}}
  if(device){try{if(device(...args))return true}catch(_){}device.release?.();device=null;}
  try{return software(...args)}catch{return false}
 }
 // Independent texture binding keeps the hero and enemy atlases resident.
 let partyDevice;
 function partySize(){
  if(partyDevice===undefined){try{partyDevice=gpu()}catch{partyDevice=null}}
  return partyDevice?512:320;
 }
 function partyMesh(...args){
  if(partyDevice){try{if(partyDevice(...args))return true}catch(_){}partyDevice.release?.();partyDevice=null;}
  try{return software(...args)}catch{return false}
 }
 function releaseMeshes(){device?.release?.();partyDevice?.release?.();device=null;initialized=false;partyDevice=undefined;}
 w.TowerboundArena={mount,cast,burst,recoil,mesh,partyMesh,partySize,clearFx:reset};
})(window);
