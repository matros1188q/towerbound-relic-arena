/* Lira's authored portraits: a bounded local 2D skinning rig.
   No new artwork, network audio, game state, layout changes, transforms of
   the full image, WebGL, or perpetual animation outside an open dialogue. */
(function(root,factory){
 'use strict';
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.TowerboundLiraLive=api;
})(typeof window!=='undefined'?window:globalThis,function(w){
 'use strict';
 // All approved images are 576 x 768; landmarks are independently calibrated.
 // [x, y, rx, ry, tilt radians, inner half aperture] in authored pixels.
 const PROFILES=Object.freeze({
  smirk:{eyes:[[264,195,29,17,.18,6.3],[329,218,23,16,.27,6.8]],mouth:[296,256,37,30,.20,5.4],jaw:[300,286,33,20,.20,0],cheek:[296,261,53,18,.20,0],torso:[322,532,216,192],secondary:[323,551,164,122],shoulders:[239,398,198,90],cape:[[68,655,68,105]],hair:[[54,435,48,88]]},
  laugh:{eyes:[[256,192,29,17,.20,6.8],[321,214,25,17,.31,7.2]],mouth:[288,257,43,34,.31,13],jaw:[291,294,35,20,.31,0],cheek:[288,263,58,18,.31,0],torso:[310,526,217,190],secondary:[314,550,166,123],shoulders:[228,403,199,86],cape:[[68,655,68,105]],hair:[[54,435,48,88]],laugh:true},
  annoyed:{eyes:[[285,223,27,18,.16,7.4],[350,226,25,17,-.28,7.0]],mouth:[312,291,28,29,.09,5.9],jaw:[314,315,31,20,.09,0],cheek:[312,293,46,16,.09,0],torso:[348,531,213,192],secondary:[348,546,165,120],shoulders:[251,415,198,78],cape:[[72,641,70,111]],hair:[[73,435,62,92],[479,456,45,77]]},
  flirt:{eyes:[[288,157,26,15,.20,5.7],[347,168,22,15,.27,5.8]],mouth:[325,210,29,29,.13,5.3],jaw:[326,244,28,20,.13,0],cheek:[325,215,46,16,.13,0],torso:[275,489,173,175],secondary:[267,498,109,110],shoulders:[275,364,158,88],cape:[[100,659,74,103],[497,633,63,118]],hair:[[76,450,54,94],[487,443,47,83]]}
 });
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 const TAU=Math.PI*2;
 function moodFromSource(src){
  const m=String(src||'').split(/[?#]/)[0].match(/(?:^|\/)assets\/lira\/(smirk|laugh|annoyed|flirt)\.jpg$/);
  return m?.[1]||null;
 }
 function idleMotion(ms,phaseOverride){
  const slow=ms/1000,phase=Number.isFinite(phaseOverride)?phaseOverride:slow/4.55+.023*Math.sin(slow*.39);
  // A quiet breath has a shorter inspiration, longer expiration, and a
  // brief rest at the bottom. Each join has continuous zero velocity.
  const cycle=p=>{const t=((p%1)+1)%1;return t<.40?.5-.5*Math.cos(Math.PI*t/.40):t<.94?.5+.5*Math.cos(Math.PI*(t-.40)/.54):0;};
  const breath=cycle(phase);
  const lag=cycle(phase-.39/TAU);
  return {breath,sway:(lag-breath)*1.15+.19*lag};
 }
 // Secondary garment motion obeys a damped spring coupled to the rib cage.
 // Semi-implicit substeps are capped to keep the response stable on slow phones.
 function stepSpring(state,target,seconds){
  let remaining=clamp(seconds,0,.1);
  const omega=5.6,damping=.86;
  while(remaining>0){
   const dt=Math.min(remaining,1/120);remaining-=dt;
   state.v+=(omega*omega*(target-state.x)-2*damping*omega*state.v)*dt;
   state.x+=state.v*dt;
  }
  state.x=clamp(state.x,-.04,1.04);
  return state.x;
 }
 function blinkAmount(ms){
  if(ms<0||ms>=210)return 0;
  // The closing reflex is quick; opening is slower and controlled.
  if(ms<65){const t=ms/65;return t*t*(3-2*t);}
  if(ms<87)return 1;
  const t=(ms-87)/123;return 1-t*t*(3-2*t);
 }
 function soft(x,y,rx,ry){
  const d=(x/rx)**2+(y/ry)**2;
  return d<1?(1-d)**2:0;
 }
 function bounds(cx,cy,rx,ry,width,height){
  const x=Math.max(0,Math.floor(cx-rx)-2),y=Math.max(0,Math.floor(cy-ry)-2);
  const r=Math.min(width,Math.ceil(cx+rx)+3),b=Math.min(height,Math.ceil(cy+ry)+3);
  return {x,y,w:r-x,h:b-y};
 }
 function patch(kind,b){
  return {...b,kind,out:new Uint8ClampedArray(b.w*b.h*4)};
 }
 function bodyPatch(profile,width,height,sx,sy){
  const fields=[profile.torso,profile.secondary,profile.shoulders,...profile.cape,...profile.hair].map(([x,y,rx,ry])=>[x*sx,y*sy,rx*sx,ry*sy]);
  const x0=Math.min(...fields.map(f=>f[0]-f[2])),y0=Math.min(...fields.map(f=>f[1]-f[3]));
  const x1=Math.max(...fields.map(f=>f[0]+f[2])),y1=Math.max(...fields.map(f=>f[1]+f[3]));
  const p=patch('body',bounds((x0+x1)/2,(y0+y1)/2,(x1-x0)/2,(y1-y0)/2,width,height));
  const n=p.w*p.h;
  p.dx=new Float32Array(n);p.dy=new Float32Array(n);p.sx=new Float32Array(n);p.sy=new Float32Array(n);p.cx=new Float32Array(n);p.cy=new Float32Array(n);p.clothDx=new Float32Array(n);p.clothDy=new Float32Array(n);p.hairDx=new Float32Array(n);p.hairDy=new Float32Array(n);
  const [a,b,c]=fields,cloths=fields.slice(3,3+profile.cape.length),hairs=fields.slice(3+profile.cape.length);
  for(let j=0,i=0;j<p.h;j++)for(let k=0;k<p.w;k++,i++){
   const x=p.x+k,y=p.y+j,A=soft(x-a[0],y-a[1],a[2],a[3]),B=soft(x-b[0],y-b[1],b[2],b[3]),C=soft(x-c[0],y-c[1],c[2],c[3]);
   // Inhalation raises the rib cage and shoulders, with mild outward expansion.
   // The fitted garment follows that motion with secondary inertia; neckline,
   // armor detail and silhouette all warp through continuous falloff.
   p.dx[i]=(x-a[0])*.047*A+(x-b[0])*.018*B;
   p.dy[i]=-(13.0*A+2.4*B)*sy;
   p.cx[i]=(x-c[0])*.025*C;p.cy[i]=-7.0*sy*C;
   p.sx[i]=(x-b[0])*.012*B;
   p.sy[i]=-4.6*sy*B;
   // Separate cape folds carry the garment spring outside the rib-cage field.
   // The edge attenuation keeps every cropped silhouette boundary fixed.
   const rim=clamp(x/(12*sx))*clamp((width-1-x)/(12*sx))*clamp((height-1-y)/(12*sy));
   for(const f of cloths){const F=soft(x-f[0],y-f[1],f[2],f[3])*rim;
    p.clothDx[i]+=2.8*sx*(f[0]<width/2?-1:1)*F;p.clothDy[i]+=5.2*sy*F;
   }
   // Only the lower loose locks: no head, hairline, eye or mouth movement.
   for(const f of hairs){const H=soft(x-f[0],y-f[1],f[2],f[3])*rim;
    p.hairDx[i]+=3.4*sx*(f[0]<width/2?-1:1)*H;p.hairDy[i]+=-2.3*sy*H;
   }
  }
  return p;
 }
 function facePatch(kind,feature,width,height,sx,sy,laugh=false){
  const [cx0,cy0,rx0,ry0,angle,inner0]=feature,cx=cx0*sx,cy=cy0*sy,rx=rx0*sx,ry=ry0*sy;
  const c=Math.cos(angle),s=Math.sin(angle);
  const p=patch(kind,bounds(cx,cy,Math.abs(c)*rx+Math.abs(s)*ry,Math.abs(s)*rx+Math.abs(c)*ry,width,height));
  p.cos=c;p.sin=s;p.rx=rx;p.ry=ry;p.inner=inner0*sy;p.laugh=laugh;
  const n=p.w*p.h;p.localX=new Float32Array(n);p.localY=new Float32Array(n);
  for(let j=0,i=0;j<p.h;j++)for(let k=0;k<p.w;k++,i++){
   const x=p.x+k-cx,y=p.y+j-cy;
   p.localX[i]=c*x+s*y;p.localY[i]=-s*x+c*y;
  }
  return p;
 }
 function makeRig(mood,width,height,base){
  const profile=PROFILES[mood];if(!profile||!width||!height||!base||base.length!==width*height*4)return null;
  const sx=width/576,sy=height/768;
  return {width,height,base,patches:[bodyPatch(profile,width,height,sx,sy),...profile.eyes.map(e=>facePatch('eye',e,width,height,sx,sy)),facePatch('mouth',profile.mouth,width,height,sx,sy,!!profile.laugh)],jaw:facePatch('jaw',profile.jaw,width,height,sx,sy),cheek:facePatch('cheek',profile.cheek,width,height,sx,sy)};
 }
 // Piecewise linear inverse mapping: preserves the surrounding skin and
 // does not create a seam at the outer patch boundary.
 function mapAxis(value,inner,outer,dest){
  const sign=value<0?-1:1,v=Math.abs(value);
  if(v>=outer)return value;
  const d=clamp(dest,.15,outer-.15);
  return sign*(v<d?v*inner/d:inner+(v-d)*(outer-inner)/(outer-d));
 }
 function sample(out,index,rig,x,y){
  const W=rig.width,H=rig.height,src=rig.base;
  x=clamp(x,0,W-1);y=clamp(y,0,H-1);
  const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y;
  const a=(Y*W+X)*4,b=(Y*W+Math.min(W-1,X+1))*4,c=(Math.min(H-1,Y+1)*W+X)*4,d=(Math.min(H-1,Y+1)*W+Math.min(W-1,X+1))*4;
  if(u===0&&v===0){out[index]=src[a];out[index+1]=src[a+1];out[index+2]=src[a+2];out[index+3]=src[a+3];return;}
  const z=(1-u)*(1-v),z2=u*(1-v),z3=(1-u)*v,z4=u*v;
  out[index]=src[a]*z+src[b]*z2+src[c]*z3+src[d]*z4;
  out[index+1]=src[a+1]*z+src[b+1]*z2+src[c+1]*z3+src[d+1]*z4;
  out[index+2]=src[a+2]*z+src[b+2]*z2+src[c+2]*z3+src[d+2]*z4;
  out[index+3]=src[a+3]*z+src[b+3]*z2+src[c+3]*z3+src[d+3]*z4;
 }
 function renderBodyRows(p,rig,motion,rowStart,rowEnd){
  const out=p.out,breath=clamp(motion.breath||0),sway=clamp(motion.sway||0,-1,1),shoulder=clamp(motion.shoulder??breath),hair=clamp(motion.hair||0,-1,1);
  if(!p.activeOffsets){
   const active=[],offsets=new Uint32Array(p.h+1),W=rig.width;
   for(let j=0;j<p.h;j++){offsets[j]=active.length;const start=((p.y+j)*W+p.x)*4;out.set(rig.base.subarray(start,start+p.w*4),j*p.w*4);
    for(let k=0,i=j*p.w;k<p.w;k++,i++)if(p.dx[i]||p.dy[i]||p.sx[i]||p.sy[i]||p.cx[i]||p.cy[i]||p.clothDx[i]||p.clothDy[i]||p.hairDx[i]||p.hairDy[i])active.push(k);
   }
   offsets[p.h]=active.length;p.activeOffsets=offsets;p.activeCols=Uint16Array.from(active);
  }
  for(let j=rowStart;j<rowEnd;j++){const y=p.y+j,start=j*p.w;
   for(let at=p.activeOffsets[j];at<p.activeOffsets[j+1];at++){const k=p.activeCols[at],i=start+k,x=p.x+k;
    const dx=-(p.dx[i]*breath+p.sx[i]*sway+p.cx[i]*shoulder+p.clothDx[i]*sway+p.hairDx[i]*hair),dy=-(p.dy[i]*breath+p.sy[i]*sway+p.cy[i]*shoulder+p.clothDy[i]*sway+p.hairDy[i]*hair);
    sample(out,i*4,rig,x+dx,y+dy);
   }
  }return out;
 }
 function renderPatch(p,rig,motion,rowStart=0,rowEnd=p.h){
  if(p.kind==='body')return renderBodyRows(p,rig,motion,rowStart,rowEnd);
  const dest=p.out,breath=clamp(motion.breath||0),sway=clamp(motion.sway||0,-1,1),blink=clamp(motion.blink||0),mouth=clamp(motion.mouth||0),spread=clamp(motion.spread||0,-1,1);
  const speaking=!!motion.speaking||mouth>.015,gaze=clamp(motion.gaze||0,-1,1),shoulder=clamp(motion.shoulder??breath),hair=clamp(motion.hair||0,-1,1),jaw=clamp(motion.jaw||0),cheek=clamp(motion.cheek||0,-1,1);
  for(let j=rowStart,i=rowStart*p.w;j<rowEnd;j++)for(let k=0;k<p.w;k++,i++){
   const x=p.x+k,y=p.y+j;let dx=0,dy=0,cavity=0;
   if(p.kind==='body'){
    dx=-(p.dx[i]*breath+p.sx[i]*sway+p.cx[i]*shoulder+p.clothDx[i]*sway+p.hairDx[i]*hair);
    dy=-(p.dy[i]*breath+p.sy[i]*sway+p.cy[i]*shoulder+p.clothDy[i]*sway+p.hairDy[i]*hair);
   }else{
    const X=p.localX[i],Y=p.localY[i];
    if(Math.abs(X)<p.rx&&Math.abs(Y)<p.ry){
     const edge=(1-(X/p.rx)**2)**2;
     let Y2=Y,X2=X;
     if(p.kind==='cheek'&&cheek){const C=soft(Math.abs(X)-p.rx*.62,Y,p.rx*.38,p.ry);X2=X-Math.sign(X)*2.8*(rig.width/576)*cheek*C;}
     if(p.kind==='jaw'&&jaw){Y2=Y-2.6*(rig.height/768)*jaw*soft(X,Y,p.rx,p.ry);}
     if(p.kind==='eye'&&gaze){X2=X-2.8*(rig.width/576)*gaze*(1-blink)*soft(X,Y,p.rx*.58,p.inner*.95);}
     if(p.kind==='eye'&&blink>0){
      // Real eyelids converge: the actual painted eye opening compresses
      // while nearby cheek and brow pixels follow the outer fixed boundary.
      const t=clamp((1-Math.abs(X)/p.rx)/.47),lid=t*t*(3-2*t);
      // The upper eyelid travels farther than the lower one. Shift the
      // closed seam downward while keeping the outer eye field fixed.
      const closing=blink*lid,dest=clamp(p.inner*(1-.94*closing),.15,p.ry-.15),offset=.34*p.inner*closing;
      const upper=offset-dest,lower=offset+dest;
      if(Y<upper)Y2=-p.ry+(Y+p.ry)*(p.ry-p.inner)/(upper+p.ry);
      else if(Y>lower)Y2=p.inner+(Y-lower)*(p.ry-p.inner)/(p.ry-lower);
      else Y2=-p.inner+(Y-upper)*p.inner/dest;
     }else if(p.kind==='mouth'&&speaking){
      const around=(1-(Y/p.ry)**2)**2;
      X2=X-X*.25*spread*edge*around;
      if(p.laugh){
       const factor=1+(.20+1.03*mouth-1)*edge;
       Y2=mapAxis(Y,p.inner,p.ry,p.inner*factor);
      }else{
       // Preserve lip thickness: separate the two painted edges and retain
       // the surrounding original skin rather than stretching the lipstick.
       const taper=Math.max(0,1-(X2/(p.rx*.76))**2)**1.35;
       const aperture=p.ry*.36*mouth*taper;
       const seam=-p.ry*.06;
       const up=seam-aperture*.35,down=seam+aperture*.65;
       if(aperture>.2&&Y>up&&Y<down){
        cavity=clamp(Math.min(Y-up,down-Y)/.8);
        Y2=seam;
       }else if(Y<=up){Y2=-p.ry+(Y+p.ry)*(seam+p.ry)/(up+p.ry);}
       else if(Y>=down){Y2=seam+(Y-down)*(p.ry-seam)/(p.ry-down);}
      }
      Y2-=p.ry*.08*mouth*soft(X,Y-p.ry*.52,p.rx*.83,p.ry*.39);
     }
     const localDx=X2-X,localDy=Y2-Y;
     dx=p.cos*localDx-p.sin*localDy;dy=p.sin*localDx+p.cos*localDy;
    }
   }
   sample(dest,i*4,rig,x+dx,y+dy);
   if(cavity>0){const z=i*4,mix=.92*cavity;dest[z]=dest[z]*(1-mix)+33*mix;dest[z+1]=dest[z+1]*(1-mix)+13*mix;dest[z+2]=dest[z+2]*(1-mix)+22*mix;}
  }
  return dest;
 }

 // Each row is authored from the exact original mouth textures. The
 // source portraits still provide the closed/idle fallback and all layout.
 const ATLAS_COLS='XABCDEFGHI',ATLAS_W=96,ATLAS_H=76;
 const ATLAS_POS=Object.freeze({smirk:[0,248,216],laugh:[1,238,220],annoyed:[2,266,250],flirt:[3,275,171]});
 let atlas=null,previewAtlas=null,atlasPending=null,fullPending=null,previewPending=null,transitions=null,transitionsRequested=false;
 const TRANSITIONS=[..."CDEFGHI"].map(k=>"B"+k).concat(["DG","GI","CG","CH","HI","DH","EG","EH"]);
 function loadTransitions(){if(transitionsRequested||typeof w.Image!=="function")return;transitionsRequested=true;const i=new w.Image();i.onload=()=>{if(i.naturalWidth===ATLAS_W*TRANSITIONS.length&&i.naturalHeight===ATLAS_H*4)transitions=i;};i.onerror=()=>{transitionsRequested=false;};i.src="./assets/lira/mouth-transitions-v2.webp?v=1";}
 function startFull(){
  if(atlas)return Promise.resolve(true);if(fullPending)return fullPending;
  fullPending=new Promise(resolve=>{const i=new w.Image();i.onload=()=>{if(i.naturalWidth===ATLAS_W*ATLAS_COLS.length&&i.naturalHeight===ATLAS_H*4){atlas=i;if(current&&!disabled(current))loadTransitions();resolve(true);}else resolve(false);};i.onerror=()=>resolve(false);i.src='./assets/lira/mouth-rig-v2.webp?v=1';}).finally(()=>fullPending=null);return fullPending;
 }
 function startPreview(){
  if(previewAtlas)return Promise.resolve(true);if(previewPending)return previewPending;
  previewPending=new Promise(resolve=>{const i=new w.Image();i.fetchPriority='high';i.onload=()=>{if(i.naturalWidth===ATLAS_W*ATLAS_COLS.length/2&&i.naturalHeight===ATLAS_H*2){previewAtlas=i;resolve(true);}else resolve(false);};i.onerror=()=>resolve(false);i.src='./assets/lira/mouth-rig-preview-v1.webp?v=1';}).finally(()=>previewPending=null);return previewPending;
 }
 function ready(){
  if(current&&disabled(current))return Promise.resolve(false);
  if(atlas){loadTransitions();return Promise.resolve(true);}
  if(atlasPending)return atlasPending;if(typeof w.Image!=='function')return Promise.resolve(false);
  const full=startFull();if(previewAtlas)return Promise.resolve(true);
  // The compact atlas is requested only if the detailed original is slow.
  // It uses the same authored pixels and all ten exact lip shapes.
  atlasPending=new Promise(resolve=>{let settled=false,timer;
   const finish=ok=>{if(settled)return;settled=true;w.clearTimeout(timer);resolve(ok);};
   const preview=()=>startPreview().then(ok=>ok?finish(true):full.then(finish));
   timer=w.setTimeout(preview,100);full.then(ok=>ok?finish(true):(w.clearTimeout(timer),preview()));
  }).finally(()=>atlasPending=null);return atlasPending;
 }
 function atlasRegion(r){
  const p=ATLAS_POS[r.mood],sx=r.canvas.width/576,sy=r.canvas.height/768;
  const x=p[1]*sx,y=p[2]*sy,w0=ATLAS_W*sx,h0=ATLAS_H*sy;
  const b={x:Math.floor(x),y:Math.floor(y),w:Math.ceil(x+w0)-Math.floor(x),h:Math.ceil(y+h0)-Math.floor(y)};
  return {p,x,y,w:w0,h:h0,...b,drawX:x,drawY:y,drawW:w0,drawH:h0,base:r.ctx.getImageData(b.x,b.y,b.w,b.h)};
 }
 function fallbackViseme(p){if(!p?.speaking)return null;if(p.kind!=='pcm')return 'X';return p.level>.64?'D':p.level>.32?'C':p.level>.08?'B':'X';}
 function paintAtlas(r,pose,blink,gaze,jaw,cheek,forceFace){
  const activeAtlas=atlas||previewAtlas;if(!activeAtlas||!r.atlasRegion)return false;
  const select=p=>{const sh=p?.speaking&&(ATLAS_COLS.includes(p.viseme||'?')?p.viseme:fallbackViseme(p));
   const mid=sh&&p?.kind==='phonetic'&&p.visemeAgeMs>=0&&p.visemeAgeMs<18&&p.visemeDurationMs>=60&&transitions?TRANSITIONS.indexOf([p.previousViseme,sh].sort().join('')):-1;
   return {mid,key:mid>=0?TRANSITIONS[mid]:sh||null,sheet:mid>=0?transitions:activeAtlas};};
  let {mid,key,sheet}=select(pose);
  if(r.lastAtlasImage===sheet&&r.lastAtlasShape===key&&blink===r.blink&&gaze===r.gaze&&jaw===r.lastJaw&&cheek===r.lastCheek&&!forceFace)return false;
  const b=r.atlasRegion;r.ctx.putImageData(b.base,b.x,b.y);
  if(cheek||r.lastCheek)paintFace(r,r.rig.cheek,{cheek},cheek);r.lastCheek=cheek;
  if(jaw||r.lastJaw)paintFace(r,r.rig.jaw,{jaw},jaw);r.lastJaw=jaw;
  // Recompose the overlapping face rectangles in layer order. The atlas has
  // transparent edges; painting whole eye ImageData last erases live lips.
  if(blink>0||r.blink>0||gaze||r.gaze){const motion={blink,gaze},key=blink+":"+gaze;paintFace(r,r.rig.patches[1],motion,key);paintFace(r,r.rig.patches[2],motion,key);}
  // The cheap final audio-clock sample comes after expensive secondary face
  // raster work. Never publish an expired phonetic key just because it was
  // current at the beginning of a long frame.
  if(pose?.source==='mfa-ru-v2'){try{const fresh=w.TowerboundSpeech?.getLiraSpeechPose?.(r.panel);if(fresh){({mid,key,sheet}=select(fresh));r.mouth=fresh.speaking?clamp(fresh.level||0):0;r.spread=fresh.speaking?clamp(fresh.spread||0,-1,1):0;r.speaking=!!fresh.speaking;r.viseme=fresh.viseme||null;}}catch(_){}}
  if(key){const col=mid>=0?mid:ATLAS_COLS.indexOf(key),w0=sheet===previewAtlas?ATLAS_W/2:ATLAS_W,h0=sheet===previewAtlas?ATLAS_H/2:ATLAS_H;if(col>=0)r.ctx.drawImage(sheet,col*w0,b.p[0]*h0,w0,h0,b.drawX,b.drawY,b.drawW,b.drawH);}
  r.lastAtlasImage=sheet;
  if(r.lastAtlasShape!==key)r.mouthPaints++;r.lastAtlasShape=key;return true;
 }
 let current=null;
 const isOpen=r=>r.panel.isConnected&&!r.panel.hidden&&r.panel.getAttribute('aria-hidden')!=='true'&&!r.panel.classList.contains('is-hidden')&&!r.panel.classList.contains('tb-aaa-campaign-open')&&!r.panel.classList.contains('is-leaving');
 function disabled(r){return !isOpen(r)||r.doc.hidden||r.media?.matches||r.doc.body?.classList.contains('tbp-low-effects');}
 function saveStyle(r){
  if(r.savedStyle)return;
  r.savedStyle=['animation','transform'].map(k=>[k,r.img.style.getPropertyValue(k),r.img.style.getPropertyPriority(k)]);
  for(const k of ['animation','transform'])r.img.style.setProperty(k,'none','important');
 }
 function restoreStyle(r){
  if(!r.savedStyle)return;
  for(const [k,v,p] of r.savedStyle){if(v)r.img.style.setProperty(k,v,p);else r.img.style.removeProperty(k);}
  r.savedStyle=null;
 }
 function layout(r){
  if(!r.canvas||!r.img.isConnected)return false;
  const s=w.getComputedStyle(r.img),num=k=>parseFloat(s[k])||0;
  let width=r.img.clientWidth-num('paddingLeft')-num('paddingRight'),height=r.img.clientHeight-num('paddingTop')-num('paddingBottom');
  if(width<1||height<1)return false;
  // The original image keeps its layout, border, alt text and fallback.
  // The absolutely-positioned canvas covers only its content box.
  Object.assign(r.canvas.style,{left:r.img.offsetLeft+num('borderLeftWidth')+num('paddingLeft')+'px',top:r.img.offsetTop+num('borderTopWidth')+num('paddingTop')+'px',width:width+'px',height:height+'px',objectFit:s.objectFit,objectPosition:s.objectPosition,borderRadius:s.borderRadius,pointerEvents:'none',zIndex:s.zIndex==='auto'?'1':s.zIndex});
  return true;
 }
 function pause(r){
  stopBodyWorker(r);r.bodyTask=null;
  if(r.raf){w.cancelAnimationFrame(r.raf);r.raf=0;}
  if(r.canvas)r.canvas.hidden=true;
  r.mouth=0;r.spread=0;r.speaking=false;r.blink=0;r.last=0;
 }
 function release(r){
  pause(r);restoreStyle(r);r.resize?.disconnect();r.resize=null;
  if(r.canvas){r.canvas.width=0;r.canvas.height=0;r.canvas.remove();}
  r.canvas=null;r.ctx=null;r.rig=null;r.mood=null;r.atlasRegion=null;r.lastAtlasShape=null;r.lastAtlasImage=null;
 }
 function build(r){
  if(r!==current||disabled(r)||!r.img.complete||!r.img.naturalWidth)return false;
  const mood=moodFromSource(r.img.currentSrc||r.img.src);
  if(!mood)return false;
  if(r.rig&&r.mood===mood)return true;
  release(r);
  const canvas=r.doc.createElement('canvas');
  canvas.className='tb-lira-live-portrait';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;
  canvas.width=Math.min(384,r.img.naturalWidth);canvas.height=Math.round(canvas.width*r.img.naturalHeight/r.img.naturalWidth);
  if(canvas.width<100||canvas.height>600)return false;
  Object.assign(canvas.style,{position:'absolute',display:'block',pointerEvents:'none',margin:'0',padding:'0',border:'0',maxWidth:'none',maxHeight:'none'});
  // hidden attribute takes precedence over inline display in UA defaults only
  // when explicitly styled; keep a hidden canvas invisible on all browsers.
  canvas.style.visibility='hidden';
  try{
   const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});if(!ctx)return false;
   ctx.drawImage(r.img,0,0,canvas.width,canvas.height);
   const original=ctx.getImageData(0,0,canvas.width,canvas.height);
   const rig=makeRig(mood,canvas.width,canvas.height,original.data);if(!rig)return false;
   r.canvas=canvas;r.ctx=ctx;r.rig=rig;r.mood=mood;r.atlasRegion=atlasRegion(r);r.lastAtlasShape=null;r.lastAtlasImage=null;ready();
   for(const p of [...rig.patches,rig.jaw,rig.cheek]){p.frame=ctx.createImageData(p.w,p.h);}
   r.holder.insertBefore(canvas,r.img.nextSibling);
   saveStyle(r);if(!layout(r)){release(r);return false;}
   if(w.ResizeObserver){r.resize=new w.ResizeObserver(()=>{if(r===current&&r.canvas)layout(r);});r.resize.observe(r.holder);r.resize.observe(r.img);}
   return true;
  }catch(_){release(r);return false;}
 }
 function paint(r,p,motion){
  const out=renderPatch(p,r.rig,motion);
  p.frame.data.set(out);
  r.ctx.putImageData(p.frame,p.x,p.y);
 }
 function paintFace(r,p,motion,key){
  if(p.faceCache===key){r.ctx.putImageData(p.frame,p.x,p.y);return;}
  paint(r,p,motion);p.faceCache=key;
 }
 // Body raster work moves off the audio/UI thread only after sustained missed
 // frame deadlines. Workers are optional; the same full-resolution sliced
 // renderer remains the fallback if unavailable. No worker survives hiding.
 function stopBodyWorker(r){
  if(r.bodyWorker){try{r.bodyWorker.terminate();}catch(_){}r.bodyWorker=null;}
  if(r.workerURL){try{w.URL.revokeObjectURL(r.workerURL);}catch(_){}r.workerURL=null;}
  r.workerReady=false;r.workerBusy=false;r.workerFrame=null;r.workerBuffer=null;
 }
 function startBodyWorker(r){
  if(r.bodyWorker||r.workerFailed||typeof w.Worker!=='function'||typeof w.Blob!=='function'||!w.URL?.createObjectURL)return;
  const rig=r.rig,p=rig.patches[0],source="const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));\n"+sample.toString()+"\n"+renderBodyRows.toString()+`\nlet rig,p;self.onmessage=e=>{const m=e.data;if(m.type==='init'){rig=m.rig;p=m.p;self.postMessage({type:'ready'});return;}if(m.type==='frame'){p.out=new Uint8ClampedArray(m.buffer||p.w*p.h*4);for(let j=0;j<p.h;j++){const start=((p.y+j)*rig.width+p.x)*4;p.out.set(rig.base.subarray(start,start+p.w*4),j*p.w*4);}renderBodyRows(p,rig,m.motion,0,p.h);self.postMessage({type:'frame',motion:m.motion,buffer:p.out.buffer},[p.out.buffer]);}};`;
  let url,worker;try{url=w.URL.createObjectURL(new w.Blob([source],{type:'text/javascript'}));r.workerURL=url;worker=new w.Worker(url);r.bodyWorker=worker;
   worker.onmessage=e=>{if(r!==current||r.bodyWorker!==worker||r.rig!==rig||disabled(r))return;if(e.data?.type==='ready'){r.workerReady=true;if(r.workerURL){w.URL.revokeObjectURL(r.workerURL);r.workerURL=null;}return;}if(e.data?.type==='frame'){r.workerBusy=false;r.workerFrame=e.data;}};
   worker.onerror=e=>{e.preventDefault?.();if(r.bodyWorker===worker){r.workerFailed=true;stopBodyWorker(r);}};
   const copy={kind:'body',x:p.x,y:p.y,w:p.w,h:p.h,activeOffsets:p.activeOffsets,activeCols:p.activeCols};for(const k of ['dx','dy','sx','sy','cx','cy','clothDx','clothDy','hairDx','hairDy'])copy[k]=p[k];
   worker.postMessage({type:'init',rig:{width:rig.width,height:rig.height,base:rig.base},p:copy});
  }catch(_){r.workerFailed=true;stopBodyWorker(r);}
 }
 // Finish body frames atomically, but share the CPU budget with the face.
 // All rows retain the exact same captured breathing pose. No reduced texture
 // resolution, seams or partly rendered torso ever reach the canvas.
 function paintBodyBudget(r){
  let painted=false;const p0=r.rig.patches[0];
  if(r.workerFrame){const f=r.workerFrame;r.workerFrame=null;r.workerBuffer=f.buffer;p0.frame.data.set(new Uint8ClampedArray(f.buffer));r.ctx.putImageData(p0.frame,p0.x,p0.y);r.breath=f.motion.breath;r.frames++;painted=true;}
  const task=r.bodyTask;if(!task)return painted;
  if(r.workerReady){if(r.workerBusy)return painted;const buffer=r.workerBuffer;r.workerBuffer=null;r.workerBusy=true;r.bodyTask=null;try{r.bodyWorker.postMessage({type:'frame',motion:task.motion,buffer},buffer?[buffer]:[]);}catch(_){r.workerFailed=true;stopBodyWorker(r);r.bodyTask=task;}return painted;}
  const p=r.rig.patches[0],now=()=>w.performance?.now?.()??Date.now(),start=now(),budget=6;
  do{const count=Math.min(p.h-task.row,r.bodyRows||16),t=now();
   renderPatch(p,r.rig,task.motion,task.row,task.row+count);task.row+=count;
   const cost=Math.max(.15,now()-t);r.bodyRows=Math.max(2,Math.min(96,Math.floor(count*3.5/cost)));
  }while(task.row<p.h&&now()-start<budget);
  if(task.row<p.h)return painted;
  p.frame.data.set(p.out);r.ctx.putImageData(p.frame,p.x,p.y);r.breath=task.motion.breath;r.frames++;r.bodyTask=null;return true;
 }
 function frame(r,ms){
  r.raf=0;
  if(r!==current)return;
  if(!r.panel.isConnected){unmount();return;}
  if(disabled(r)){pause(r);if(r.canvas)r.canvas.style.visibility='hidden';return;}
  if(!r.rig||moodFromSource(r.img.currentSrc||r.img.src)!==r.mood){release(r);sync(r);return;}
  // Use only the browser's frame clock; older WebKit/WPE environments
  // need not share performance.now()'s time origin with RAF timestamps.
  if(r.started==null){r.started=ms;r.nextPaint=ms;r.nextBlink=ms+1400+Math.random()*1400;r.gazeFrom=0;r.gazeTarget=0;r.gazeStart=ms;r.nextGaze=ms+700+Math.random()*600;}
  const dt=ms-(r.last||ms-42);
  let pose;try{pose=w.TowerboundSpeech?.getLiraSpeechPose?.(r.panel);}catch(_){}
  // Exact viseme cue boundaries use the audio clock directly on every RAF.
  // The larger torso surface still paints at 24 fps; a small mouth patch can
  // catch brief bilabial closures rather than a low-pass filter swallowing them.
  r.mouth=pose?.speaking?clamp(pose.level||0):0;
  r.spread=pose?.speaking?clamp(pose.spread||0,-1,1):0;
  r.speaking=!!pose?.speaking;r.viseme=pose?.viseme||null;
  try{
   // Blinks are slightly more likely at a conversational pause. Never hold
   // a blink longer than 360 ms waiting for a suitable speech boundary.
   const inWord=r.speaking&&r.viseme&&r.viseme!=='X';
   if(ms>=r.nextBlink&&(!inWord||ms-r.nextBlink>=360||r.doubleBlink)){
    r.blinkStart=ms;r.blinks++;
    // A rare pair of blinks is more human than a strictly periodic loop.
    // The pair is never recursive; a normal long interval always follows.
    if(!r.doubleBlink&&Math.random()<.12){r.doubleBlink=true;r.nextBlink=ms+380+Math.random()*80;}
    else{r.doubleBlink=false;r.nextBlink=ms+2400+Math.random()*3200;}
   }
   const blink=blinkAmount(r.blinkStart==null?210:ms-r.blinkStart);
   let bodyPainted=false;
   const gap=ms-(r.prevRaf||ms);r.prevRaf=ms;
   // Ignore the one-off image decoding/rig creation and mount burst.
   r.slowFrames=ms-r.started<700?0:Math.max(0,Math.min(8,r.slowFrames+(gap>26?1:-2)));
   if(r.slowFrames>=4)startBodyWorker(r);
   if(ms>=r.nextPaint&&!r.bodyTask&&!r.workerBusy){
    r.nextPaint=Math.max(ms-42,r.nextPaint+1000/24);
    // Speech uses expiratory airflow. Progress the existing phase smoothly:
    // a quicker preparation, then a longer exhale during a voiced phrase.
    const elapsed=ms-r.started,step=clamp(dt,0,100)/1000;
    if(r.respPhase==null)r.respPhase=0;
    else{
     const active=r.speaking&&r.viseme!=='X'?1:0;
     r.speechGate+=(active-r.speechGate)*(1-Math.exp(-step/.28));
     const phase=((r.respPhase%1)+1)%1,speed=phase<.40?1.65:phase<.94?.56:1.10;
     const irregular=1+.0408*Math.cos(elapsed/1000*.39);
     r.respPhase+=step/4.55*irregular*(1+(speed-1)*r.speechGate);
    }
    const motion=idleMotion(elapsed,r.respPhase);
    const lag=stepSpring(r.fabric,motion.breath,Math.min(100,Math.max(0,dt))/1000);
    motion.sway=(lag-motion.breath)*1.15+.19*lag;
    // The rib cage cannot follow individual phonemes. A continuous envelope
    // couples phrasing to respiration, while the lips retain exact audio cues.
    const speechTarget=r.speaking?(Number.isFinite(pose?.intensity)?clamp(pose.intensity):r.mouth):0;
    const tau=speechTarget>r.speechBreath?.17:.25;
    r.speechBreath+=(speechTarget-r.speechBreath)*(1-Math.exp(-clamp(dt,0,100)/1000/tau));
    motion.breath=clamp(motion.breath+r.speechBreath*.04);motion.blink=blink;
    // The upper shoulder girdle follows the rib cage with its own inertia.
    r.shoulder+=(motion.breath-r.shoulder)*(1-Math.exp(-step/.19));
    motion.shoulder=r.shoulder;
    r.hair+=(r.shoulder-r.hair)*(1-Math.exp(-step/.32));
    motion.hair=clamp((r.hair-r.shoulder)*2.1,-.5,.5);
    r.bodyTask={motion,row:0};r.last=ms;
   }
   bodyPainted=paintBodyBudget(r);
   // Sample exact audio time after the bounded body work, immediately before lips.
   try{pose=w.TowerboundSpeech?.getLiraSpeechPose?.(r.panel);}catch(_){}
   r.mouth=pose?.speaking?clamp(pose.level||0):0;r.spread=pose?.speaking?clamp(pose.spread||0,-1,1):0;r.speaking=!!pose?.speaking;r.viseme=pose?.viseme||null;
   if(ms>=r.nextGaze){r.gazeFrom=r.gaze;r.gazeTarget=(Math.random()-.5)*1.5;r.gazeStart=ms;r.nextGaze=ms+1800+Math.random()*2200;}
   const gt=clamp((ms-r.gazeStart)/140),gaze=Math.round((r.gazeFrom+(r.gazeTarget-r.gazeFrom)*gt*gt*(3-2*gt))*32)/32;
   const jawTarget=r.speaking?r.mouth:0,jawDt=clamp(ms-(r.lastFace||ms),0,100)/1000;
   r.lastFace=ms;r.jaw+=(jawTarget-r.jaw)*(1-Math.exp(-jawDt/.055));
   const jaw=Math.round(r.jaw*24)/24;
   r.cheek+=((r.speaking?r.spread:0)-r.cheek)*(1-Math.exp(-jawDt/.065));
   const cheek=Math.round(r.cheek*24)/24;
   const composited=paintAtlas(r,pose,blink,gaze,jaw,cheek,bodyPainted&&!!(jaw||r.lastJaw||cheek||r.lastCheek));
   if(!composited&&(blink!==r.blink||gaze!==r.gaze)){const motion={blink,gaze},key=blink+":"+gaze;paintFace(r,r.rig.patches[1],motion,key);paintFace(r,r.rig.patches[2],motion,key);}
   r.blink=blink;r.gaze=gaze;
  }catch(_){release(r);return;}
  r.raf=w.requestAnimationFrame(t=>frame(r,t));
 }
 function sync(r){
  if(r!==current)return;
  if(disabled(r)){pause(r);if(r.canvas)r.canvas.style.visibility='hidden';return;}
  if(!build(r))return;
  saveStyle(r);layout(r);
  if(!r.raf){
   r.started=null;r.bodyTask=null;r.bodyRows=16;r.slowFrames=0;r.prevRaf=0;r.workerFailed=false;r.fabric={x:0,v:0};r.last=0;r.nextPaint=0;r.nextBlink=0;r.blinkStart=null;r.doubleBlink=false;r.gaze=0;r.jaw=0;r.lastJaw=0;r.cheek=0;r.lastCheek=0;r.lastFace=0;r.speechBreath=0;r.respPhase=null;r.speechGate=0;r.shoulder=0;r.hair=0;r.blink=0;r.mouth=0;r.speaking=false;r.spread=0;
   // Repaint at neutral on each reactivation, so no frozen mid-blink frame.
   r.ctx.drawImage(r.img,0,0,r.canvas.width,r.canvas.height);r.lastAtlasShape=null;r.lastAtlasImage=null;
   for(const p of [...r.rig.patches,r.rig.jaw,r.rig.cheek])p.faceCache=null;
   for(const p of r.rig.patches)paint(r,p,{breath:0,sway:0,blink:0,mouth:0,spread:0,speaking:false});
   r.canvas.hidden=false;r.canvas.style.visibility='visible';
   r.raf=w.requestAnimationFrame(t=>frame(r,t));
  }
 }
 function unmount(){
  const r=current;if(!r)return false;current=null;
  release(r);r.observer?.disconnect();
  r.img.removeEventListener('load',r.changed);r.img.removeEventListener('error',r.failed);
  r.doc.removeEventListener('visibilitychange',r.changed);
  w.removeEventListener?.('pagehide',r.hide);
  if(r.media?.removeEventListener)r.media.removeEventListener('change',r.changed);else r.media?.removeListener?.(r.changed);
  return true;
 }
 function mount(panel){
  unmount();
  if(!panel?.matches?.('.tb-lira-pop')||!panel.isConnected||!w.requestAnimationFrame)return false;
  const img=panel.querySelector('.tb-lira-portrait img'),holder=img?.parentElement;
  if(!img||!holder)return false;
  const r={panel,img,holder,doc:panel.ownerDocument,media:w.matchMedia?.('(prefers-reduced-motion: reduce)'),frames:0,blinks:0,mouthPaints:0,raf:0,last:0,canvas:null,rig:null};
  current=r;r.changed=()=>sync(r);r.failed=()=>release(r);r.hide=()=>unmount();
  img.addEventListener('load',r.changed);img.addEventListener('error',r.failed);
  r.doc.addEventListener('visibilitychange',r.changed);w.addEventListener?.('pagehide',r.hide);
  if(r.media?.addEventListener)r.media.addEventListener('change',r.changed);else r.media?.addListener?.(r.changed);
  if(w.MutationObserver){
   r.observer=new w.MutationObserver(()=>sync(r));
   r.observer.observe(panel,{attributes:true,attributeFilter:['aria-hidden','hidden','class']});
   r.observer.observe(img,{attributes:true,attributeFilter:['src']});
   if(r.doc.body)r.observer.observe(r.doc.body,{attributes:true,attributeFilter:['class']});
  }
  sync(r);return true;
 }
 function status(){const r=current;return {mounted:!!r,running:!!r?.raf,mood:r?.mood||null,frames:r?.frames||0,blinks:r?.blinks||0,blink:r?.blink||0,gaze:r?.gaze||0,mouth:r?.mouth||0,speaking:!!r?.speaking,viseme:r?.viseme||null,breath:r?.breath||0,shoulder:r?.shoulder||0,jaw:r?.jaw||0,cheek:r?.cheek||0,atlasReady:!!(atlas||previewAtlas),atlasQuality:atlas?"full":previewAtlas?"preview":null,bodyWorker:!!r?.workerReady,mouthPaints:r?.mouthPaints||0,mouthShape:r?.lastAtlasShape||null};}
 return Object.freeze({PROFILES,moodFromSource,idleMotion,stepSpring,blinkAmount,makeRig,renderPatch,mount,unmount,status,ready});
});
