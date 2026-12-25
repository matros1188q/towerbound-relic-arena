/* TowerBound Assassin 2D skeletal mesh rig v1.
 * Deforms the original transparent character texture as a weighted triangle mesh.
 * No generated replacement art, external runtime, or gameplay-state mutation.
 */
(function(root){
 "use strict";
 const doc=root.document;
 if(!doc || root.__TB_ASSASSIN_RIG_V1__) return;
 root.__TB_ASSASSIN_RIG_V1__=true;
 const TEXC=new Map(),registry=new Set(),failed=new WeakMap();const W=512,H=512, COLS=16,ROWS=22,FRAME_MS=1000/30;
 const SRC="./assets/characters/heroes/image-Photoroom.png";
 const STYLE=`
 .tb-assassin-rig-canvas{position:absolute;display:block;pointer-events:none;z-index:3;overflow:visible}
 .tb-assassin-rig-source{opacity:0!important;visibility:hidden!important;pointer-events:none!important}
 .tb-assassin-rig-wrap{position:absolute;inset:auto;pointer-events:none;overflow:visible;z-index:3}
 @media(prefers-reduced-motion:reduce){.tb-assassin-rig-canvas{display:none!important}.tb-assassin-rig-source{opacity:1!important;visibility:visible!important}}
 `;
 const st=doc.createElement("style");st.id="tb-assassin-rig-style-v1";st.textContent=STYLE;doc.head.appendChild(st);
 const bones=[
  {id:"root",p:null,pivot:[245,300],a:[245,300],b:[245,300],r:90},
  {id:"torso",p:"root",pivot:[245,300],a:[245,300],b:[245,165],r:66},
  {id:"head",p:"torso",pivot:[245,160],a:[245,160],b:[245,66],r:49},
  {id:"leftUpperArm",p:"torso",pivot:[205,158],a:[205,158],b:[178,226],r:48},
  {id:"leftForearm",p:"leftUpperArm",pivot:[178,226],a:[178,226],b:[168,266],r:35},
  {id:"leftHand",p:"leftForearm",pivot:[168,266],a:[168,266],b:[180,278],r:27},
  {id:"rightUpperArm",p:"torso",pivot:[290,158],a:[290,158],b:[318,225],r:48},
  {id:"rightForearm",p:"rightUpperArm",pivot:[318,225],a:[318,225],b:[329,264],r:35},
  {id:"rightHand",p:"rightForearm",pivot:[329,264],a:[329,264],b:[342,276],r:27},
  {id:"leftThigh",p:"root",pivot:[220,310],a:[220,310],b:[193,405],r:45},
  {id:"leftShin",p:"leftThigh",pivot:[193,405],a:[193,405],b:[181,466],r:32},
  {id:"leftFoot",p:"leftShin",pivot:[181,466],a:[181,466],b:[160,472],r:25},
  {id:"rightThigh",p:"root",pivot:[270,310],a:[270,310],b:[292,405],r:45},
  {id:"rightShin",p:"rightThigh",pivot:[292,405],a:[292,405],b:[304,466],r:32},
  {id:"rightFoot",p:"rightShin",pivot:[304,466],a:[304,466],b:[329,472],r:25},
  {id:"cloak",p:"torso",pivot:[245,178],a:[245,178],b:[245,448],r:68},
  {id:"leftDagger",p:"leftHand",pivot:[180,278],a:[180,278],b:[280,250],r:26},
  {id:"rightDagger",p:"rightHand",pivot:[342,276],a:[342,276],b:[425,365],r:26}
 ];
 const byId=Object.fromEntries(bones.map(b=>[b.id,b]));
 const parentChain=b=>{const a=[];for(let x=b;x;x=x.p?byId[x.p]:null)a.unshift(x);return a};
 const chains=Object.fromEntries(bones.map(b=>[b.id,parentChain(b)]));
 const distSeg=(p,a,b)=>{const vx=b[0]-a[0],vy=b[1]-a[1],d=vx*vx+vy*vy||1,t=Math.max(0,Math.min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy)/d));return Math.hypot(p[0]-a[0]-t*vx,p[1]-a[1]-t*vy)};
 const grid=[],triangles=[];
 for(let y=0;y<=ROWS;y++)for(let x=0;x<=COLS;x++){
  const p=[W*x/COLS,H*y/ROWS],scores=[];
  for(const b of bones){if(b.id==="root")continue;const d=distSeg(p,b.a,b.b),q=Math.max(0,1-d/b.r);if(q>0)scores.push([b.id,q*q]);}
  scores.sort((a,b)=>b[1]-a[1]);const top=scores.slice(0,3),sum=top.reduce((s,v)=>s+v[1],0);
  grid.push({p,weights:sum?top.map(v=>[v[0],v[1]/sum]):[]});
 }
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){const a=y*(COLS+1)+x,b=a+1,c=a+COLS+1,d=c+1;triangles.push([a,b,d],[a,d,c]);}
 const rotate=(p,o,a)=>{const c=Math.cos(a),s=Math.sin(a),x=p[0]-o[0],y=p[1]-o[1];return [o[0]+x*c-y*s,o[1]+x*s+y*c]};
 function deform(p,b,angles){let q=p;for(const node of chains[b.id]){const angle=angles[node.id]||0;if(angle){let pivot=node.pivot;for(const parent of chains[node.id].slice(0,-1)){const pa=angles[parent.id]||0;if(pa)pivot=rotate(pivot,parent.pivot,pa)}q=rotate(q,pivot,angle)}}return q}
 function posePoint(v,angles){if(!v.weights.length)return v.p;let x=0,y=0,s=0;for(const [id,w] of v.weights){const q=deform(v.p,byId[id],angles);x+=q[0]*w;y+=q[1]*w;s+=w}return s?[x/s,y/s]:v.p}
 function affine(src,dst){const [p0,p1,p2]=src,[q0,q1,q2]=dst;const den=p0[0]*(p1[1]-p2[1])+p1[0]*(p2[1]-p0[1])+p2[0]*(p0[1]-p1[1]);if(Math.abs(den)<1e-5)return null;const a=(q0[0]*(p1[1]-p2[1])+q1[0]*(p2[1]-p0[1])+q2[0]*(p0[1]-p1[1]))/den;const c=(q0[0]*(p2[0]-p1[0])+q1[0]*(p0[0]-p2[0])+q2[0]*(p1[0]-p0[0]))/den;const e=(q0[0]*(p1[0]*p2[1]-p2[0]*p1[1])+q1[0]*(p2[0]*p0[1]-p0[0]*p2[1])+q2[0]*(p0[0]*p1[1]-p1[0]*p0[1]))/den;const b=(q0[1]*(p1[1]-p2[1])+q1[1]*(p2[1]-p0[1])+q2[1]*(p0[1]-p1[1]))/den;const d=(q0[1]*(p2[0]-p1[0])+q1[1]*(p0[0]-p2[0])+q2[1]*(p1[0]-p0[0]))/den;const f=(q0[1]*(p1[0]*p2[1]-p2[0]*p1[1])+q1[1]*(p2[0]*p0[1]-p0[0]*p2[1])+q2[1]*(p0[0]*p1[1]-p1[0]*p0[1]))/den;return [a,b,c,d,e,f]}
 const lerp=(a,b,t)=>a+(b-a)*t, ease=t=>t*t*(3-2*t);
 function clipPose(name,t){
  const a={},set=(id,v)=>a[id]=v;
  if(name==="idle"){set("torso",.009*Math.sin(t*2*Math.PI/2.5));set("head",-.012*Math.sin(t*2*Math.PI/2.5+.7));set("cloak",.018*Math.sin(t*2*Math.PI/3.2)+.012*Math.sin(t*2*Math.PI/1.6));set("leftUpperArm",.016*Math.sin(t*2*Math.PI/2.2));set("rightUpperArm",-.016*Math.sin(t*2*Math.PI/2.4+.5));set("leftForearm",.012*Math.sin(t*2*Math.PI/2.8));set("rightForearm",-.012*Math.sin(t*2*Math.PI/2.6));set("leftDagger",.008*Math.sin(t*2));set("rightDagger",-.008*Math.sin(t*2+.4));}
  if(name==="attack"){
   const u=t/.76;
   if(u<.28){const k=ease(u/.28);set("torso",-.16*k);set("leftUpperArm",-.28*k);set("leftForearm",-.34*k);set("rightUpperArm",-.24*k);set("rightForearm",-.18*k);set("leftDagger",-.12*k);set("rightDagger",.12*k);set("cloak",-.14*k);}
   else if(u<.66){const k=ease((u-.28)/.38);set("torso",lerp(-.16,.18,k));set("leftUpperArm",lerp(-.28,.88,k));set("leftForearm",lerp(-.34,-.66,k));set("rightUpperArm",lerp(-.24,-.72,k));set("rightForearm",lerp(-.18,.88,k));set("leftDagger",lerp(-.12,.34,k));set("rightDagger",lerp(.12,-.38,k));set("leftThigh",.07*k);set("rightThigh",-.045*k);set("cloak",lerp(-.14,.22,k));}
   else{const k=1-ease((u-.66)/.34);set("torso",.18*k);set("leftUpperArm",.88*k);set("leftForearm",-.66*k);set("rightUpperArm",-.72*k);set("rightForearm",.88*k);set("leftDagger",.34*k);set("rightDagger",-.38*k);set("leftThigh",.07*k);set("rightThigh",-.045*k);set("cloak",.22*k);}
  }
  if(name==="hit"){const k=t<.12?ease(t/.12):1-ease((t-.12)/.3);set("torso",-.16*k);set("head",.19*k);set("leftUpperArm",-.18*k);set("rightUpperArm",.16*k);set("leftForearm",.12*k);set("rightForearm",-.14*k);set("cloak",-.30*k);set("leftDagger",-.12*k);set("rightDagger",.14*k);}
  if(name==="death"){const k=ease(Math.min(1,t/1.05));set("torso",.56*k);set("head",-.24*k);set("leftUpperArm",-.55*k);set("rightUpperArm",.62*k);set("leftForearm",-.38*k);set("rightForearm",.46*k);set("leftThigh",.27*k);set("rightThigh",-.22*k);set("leftShin",-.28*k);set("rightShin",.24*k);set("cloak",.58*k);set("leftDagger",-.28*k);set("rightDagger",.32*k);}
  if(name==="victory"){const k=t<.38?ease(t/.38):1-ease((t-.38)/.87)*.24;set("torso",-.035*k);set("head",-.055*k);set("leftUpperArm",-.38*k);set("leftForearm",-.22*k);set("rightUpperArm",.28*k);set("rightForearm",-.18*k);set("cloak",.12*Math.sin(t*3)*k);}
  return a;
 }
 function Rig(img,stage){
  this.img=img;this.stage=stage;this.mode="idle";this.rate=1;this.started=performance.now();this.last=0;this.dead=false;this.canvas=doc.createElement("canvas");this.canvas.className="tb-assassin-rig-canvas";this.canvas.width=W;this.canvas.height=H;this.ctx=this.canvas.getContext("2d",{alpha:true,desynchronized:true});this.texture=doc.createElement("canvas");this.texture.width=W;this.texture.height=H;this.tctx=this.texture.getContext("2d",{alpha:true});this.loaded=false;this.frameReady=false;this.source=img.currentSrc||img.src||SRC;
  if(!this.ctx||!this.tctx)throw Error("Rig canvas unavailable");
  this.wrap=doc.createElement("div");this.wrap.className="tb-assassin-rig-wrap";this.wrap.appendChild(this.canvas);
  const cs=root.getComputedStyle(stage);if(cs.position==="static")stage.style.position="relative";
  stage.appendChild(this.wrap);registry.add(this);
  this.image=new Image();this.image.onload=()=>{if(this.dead)return;this.tctx.clearRect(0,0,W,H);this.tctx.drawImage(this.image,0,0,W,H);try{const k=doc.createElement("canvas");k.width=W;k.height=H;k.getContext("2d").drawImage(this.texture,0,0);TEXC.set(this.source,k);if(TEXC.size>12)TEXC.delete(TEXC.keys().next().value)}catch(e){}this.loaded=true;this.resize();};this.image.onerror=()=>{failed.set(this.img,this.source);this.restore();};{const hit=TEXC.get(this.source);if(hit){this.tctx.drawImage(hit,0,0,W,H);this.loaded=true}else this.image.src=this.source}
  this.resize();this.ro=typeof ResizeObserver!=="undefined"?new ResizeObserver(()=>this.resize()):null;if(this.ro)this.ro.observe(this.img);this.mo=new MutationObserver(()=>{this.checkClasses()});this.mo.observe(img,{attributes:true,attributeFilter:["class","src","data-hero-class"]});this.onCombatAnimation=e=>this.playFromClass(e.detail&&e.detail.className,true);img.addEventListener("tb:combat-animation",this.onCombatAnimation);this.onImageLoad=()=>this.resize();img.addEventListener("load",this.onImageLoad);this.checkClasses();this.tick=this.tick.bind(this);this.raf=requestAnimationFrame(this.tick);
 }
 Rig.prototype.resize=function(){if(this.dead)return false;const r=this.img.getBoundingClientRect(),p=this.stage.getBoundingClientRect();if(!r.width||!r.height||!p.width||!p.height||!this.img.naturalWidth||!this.img.naturalHeight){this.wrap.style.visibility="hidden";this.img.classList.remove("tb-assassin-rig-source");return false;}this.wrap.style.left=(r.left-p.left+this.stage.scrollLeft)+"px";this.wrap.style.top=(r.top-p.top+this.stage.scrollTop)+"px";this.wrap.style.width=r.width+"px";this.wrap.style.height=r.height+"px";const ratio=this.img.naturalWidth/this.img.naturalHeight||W/H;let fw=r.width,fh=fw/ratio;if(fh>r.height){fh=r.height;fw=fh*ratio;}this.canvas.style.width=fw+"px";this.canvas.style.height=fh+"px";this.canvas.style.left=((r.width-fw)/2)+"px";this.canvas.style.top=(r.height-fh)+"px";this.canvas.style.filter=root.getComputedStyle(this.img).filter;this.wrap.style.visibility=this.frameReady?"visible":"hidden";if(this.frameReady)this.img.classList.add("tb-assassin-rig-source");return true;};
 Rig.prototype.play=function(name){if(!({idle:1,attack:1,hit:1,death:1,victory:1})[name])return;if(this.deathResetTimer){clearTimeout(this.deathResetTimer);this.deathResetTimer=0;}this.rate=name==="attack"?(this.img.closest(".tb-fast-battle")?4.7:2.13):1;this.mode=name;this.started=performance.now();this.canvas.style.opacity="1";this.canvas.style.transform="";this.canvas.dataset.clip=name;this.attackPainted=0;};
 Rig.prototype.playFromClass=function(cls,force){const map={"tb-attack-assassin":"attack","tb-hero-hit-react":"hit","tb-flinch":"hit","tb-actor-death":"death","tb-hero-victory-pose":"victory"};const mode=map[cls];if(mode&&(force||this.activeClass!==cls)){this.activeClass=cls;this.play(mode);}};
 Rig.prototype.checkClasses=function(){const c=this.img.classList;if(c.contains("tb-actor-death"))this.playFromClass("tb-actor-death");else if(c.contains("tb-attack-assassin"))this.playFromClass("tb-attack-assassin");else if(c.contains("tb-hero-hit-react"))this.playFromClass("tb-hero-hit-react");else if(c.contains("tb-flinch"))this.playFromClass("tb-flinch");else if(c.contains("tb-hero-victory-pose"))this.playFromClass("tb-hero-victory-pose");
  if(!c.contains("tb-actor-death")&&!c.contains("tb-attack-assassin")&&!c.contains("tb-hero-hit-react")&&!c.contains("tb-flinch")&&!c.contains("tb-hero-victory-pose")){this.activeClass="";if(this.mode==="dead"&&!this.deathResetTimer)this.deathResetTimer=setTimeout(()=>{if(!this.dead&&this.mode==="dead"){this.mode="idle";this.rate=1;this.started=performance.now();this.canvas.style.opacity="1";this.canvas.style.transform="";this.canvas.dataset.clip="idle";}this.deathResetTimer=0;},450);}
  const source=this.img.currentSrc||this.img.src||SRC;if(source&&source!==this.source){this.source=source;this.mode="idle";this.rate=1;this.started=performance.now();this.canvas.style.opacity="1";this.canvas.style.transform="";this.tctx.clearRect(0,0,W,H);this.loaded=false;this.frameReady=false;this.wrap.style.visibility="hidden";this.img.classList.remove("tb-assassin-rig-source");this.image.src=source;}
 };
 Rig.prototype.tick=function(now){if(this.dead)return;if(!this.img.isConnected||motionBlocked()){this.restore();return}if(!this.loaded){this.raf=requestAnimationFrame(this.tick);return;}if(now-this.last<(this.mode==="idle"?FRAME_MS:1000/60)-1){this.raf=requestAnimationFrame(this.tick);return;}this.last=now;let t=(now-this.started)*(this.rate||1)/1000,clip=this.mode,duration=({attack:.76,hit:.42,death:1.05,victory:1.25})[clip]||Infinity;
  if(clip==="attack"&&this.attackPainted<2){const sample=root.TowerboundVisual210RigDirection?.attackSample(t,this.attackPainted);if(sample){if(sample.time!==t)this.started=now-sample.time*1000/(this.rate||1);t=sample.time;this.attackPainted=sample.painted;}}
  if(t>=duration){if(clip==="death"){t=duration;this.mode="dead";this.canvas.dataset.clip="dead";}else{this.mode="idle";this.rate=1;this.started=now;t=0;clip="idle";this.canvas.dataset.clip="idle";}}
  const baseAngles=clipPose(clip,t),angles=root.TowerboundVisual210RigDirection?.direct(baseAngles,"assassin",this.stage.dataset.heroBranch,clip,t,false,this.img.dataset.tbTechnique)||baseAngles,points=grid.map(v=>posePoint(v,angles)),ctx=this.ctx;ctx.clearRect(0,0,W,H);
  if(!root.TowerboundArena?.mesh(ctx,this.texture,grid,triangles,points,this.source))for(const tri of triangles){const s=tri.map(i=>grid[i].p),d=tri.map(i=>points[i]),m=affine(s,d);if(!m)continue;ctx.save();ctx.beginPath();ctx.moveTo(d[0][0],d[0][1]);ctx.lineTo(d[1][0],d[1][1]);ctx.lineTo(d[2][0],d[2][1]);ctx.closePath();ctx.clip();ctx.setTransform(m[0],m[1],m[2],m[3],m[4],m[5]);ctx.drawImage(this.texture,0,0,W,H);ctx.restore();}
  if(!this.frameReady){this.frameReady=true;this.resize();}
  if(clip==="death"){this.canvas.style.opacity="1";this.canvas.style.transform="translateY("+Math.min(18,t*18)+"px) scale("+(1-.14*t/1.05)+")";}else{this.canvas.style.opacity="1";this.canvas.style.transform="";}
  if(this.mode!=="dead")this.raf=requestAnimationFrame(this.tick);
 };
 Rig.prototype.restore=function(){if(this.dead)return;this.dead=true;registry.delete(this);if(this.deathResetTimer)clearTimeout(this.deathResetTimer);cancelAnimationFrame(this.raf);if(this.mo)this.mo.disconnect();if(this.ro)this.ro.disconnect();this.img.removeEventListener("tb:combat-animation",this.onCombatAnimation);this.img.removeEventListener("load",this.onImageLoad);this.image.onload=this.image.onerror=null;this.img.classList.remove("tb-assassin-rig-source");if(this.wrap)this.wrap.remove();if(this.img.__tbAssassinRig===this)this.img.__tbAssassinRig=null;};
 const motion=root.matchMedia?.("(prefers-reduced-motion: reduce)");
 function motionBlocked(){return doc.hidden||motion?.matches||doc.body?.classList?.contains('tbp-low-effects')||doc.body?.classList?.contains('tbv2199-low')||root.TowerboundRework?.state?.account?.settings?.disable_particles===true;}
 function eligible(img){const stage=img.closest(".new-hero-stage"),cls=stage?.dataset?.heroClass||img.dataset?.heroClass||"";return !!stage&&stage.dataset?.heroRear!=="true"&&stage.dataset?.heroGender!=="female"&&(cls==="assassin"||/image-Photoroom/i.test(img.getAttribute("src")||""));}
 function mount(img){if(img.__tbAssassinRig||failed.get(img)===(img.currentSrc||img.src||SRC))return;const stage=img.closest(".new-hero-stage");if(!stage)return;try{const rig=new Rig(img,stage);if(!rig.dead)img.__tbAssassinRig=rig;}catch(_){failed.set(img,img.currentSrc||img.src||SRC);for(const rig of registry)if(rig.img===img)rig.restore();img.classList.remove("tb-assassin-rig-source");}}
 function scan(){if(motionBlocked()){for(const rig of [...registry])rig.restore();return;}for(const rig of [...registry])if(!rig.img.isConnected||!eligible(rig.img))rig.restore();doc.querySelectorAll("#tbRpg .new-hero-stage-img").forEach(img=>{if(eligible(img))mount(img);});}
 const observer=new MutationObserver(scan);observer.observe(doc.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:["src","data-hero-class","data-hero-gender"]});
 motion?.addEventListener?.("change",scan);doc.addEventListener("visibilitychange",scan);let previousBlocked=motionBlocked();if(doc.body)new MutationObserver(()=>{const blocked=motionBlocked();if(blocked!==previousBlocked){previousBlocked=blocked;scan();}}).observe(doc.body,{attributes:true,attributeFilter:["class"]});
 if(doc.readyState==="loading")doc.addEventListener("DOMContentLoaded",scan,{once:true});else scan();
 root.TowerBoundAssassinRig={scan,play(name){const img=doc.querySelector("#tbRpg .new-hero-stage-img");if(img?.__tbAssassinRig)img.__tbAssassinRig.play(name);}};
})(window);
