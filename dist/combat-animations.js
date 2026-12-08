// Combat animations: overlay effects that survive battle re-renders.
// Purely visual; no game state. Respects reduced motion and the screen-shake setting.
(function(root){
 "use strict";
 const doc=root.document;if(!doc)return;
 const STYLE=`
#tbAnimLayer{position:fixed;inset:0;z-index:2147483000;pointer-events:none;overflow:hidden}
#tbAnimLayer .fx{position:absolute;pointer-events:none;will-change:transform,opacity}
.fx-proj{width:46px;height:62px;border-radius:9px;background:linear-gradient(145deg,#f5dfa0,#8a6a2c);box-shadow:0 0 18px #ffd77a99;border:1px solid #fff6d0}
.fx-slash{width:120px;height:6px;border-radius:6px;background:linear-gradient(90deg,transparent,#fff,transparent);box-shadow:0 0 14px #fff,0 0 26px #9bd}
.fx-ring{border-radius:50%;border:3px solid #fff;box-shadow:0 0 18px currentColor}
.fx-dot{width:10px;height:10px;border-radius:50%}
.fx-flash{border-radius:50%;filter:blur(3px)}
.tb-lunge-r{animation:tbLungeR .34s cubic-bezier(.2,.8,.3,1)}
.tb-lunge-l{animation:tbLungeL .34s cubic-bezier(.2,.8,.3,1)}
.tb-lunge-d{animation:tbLungeD .34s cubic-bezier(.2,.8,.3,1)}
.tb-flinch{animation:tbFlinch .3s ease-out}
.tb-crit-hit{animation:tbCritHit .42s ease-out}
.tb-idle-breathe{animation:tbBreathe 3.2s ease-in-out infinite}
@keyframes tbLungeR{0%{transform:translateX(0)}40%{transform:translateX(26px) scale(1.06)}100%{transform:translateX(0)}}
@keyframes tbLungeL{0%{transform:translateX(0)}40%{transform:translateX(-26px) scale(1.06)}100%{transform:translateX(0)}}
@keyframes tbLungeD{0%{transform:translateY(0)}40%{transform:translateY(22px) scale(1.06)}100%{transform:translateY(0)}}
@keyframes tbFlinch{0%{transform:translateX(0)}25%{transform:translateX(-7px)}55%{transform:translateX(6px)}100%{transform:translateX(0)}}
@keyframes tbCritHit{0%{transform:scale(1)}30%{transform:scale(1.12);filter:brightness(2.2)}100%{transform:scale(1)}}
@keyframes tbBreathe{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
#tbRpg .new-enemy-item img,#tbRpg .new-hero-stage-img{animation:tbBreatheT 3.4s ease-in-out infinite}
#tbRpg .new-enemy-item:nth-child(2n) img{animation-delay:-1.1s}#tbRpg .new-enemy-item:nth-child(3n) img{animation-delay:-2.2s}
#tbRpg .new-enemy-item.tb-telegraph{animation:tbTelegraph .9s ease-in-out infinite}
@keyframes tbBreatheT{0%,100%{translate:0 0;scale:1}50%{translate:0 -3px;scale:1.015}}
@keyframes tbTelegraph{0%,100%{filter:none}50%{filter:drop-shadow(0 0 10px #ff3b3b) brightness(1.12)}}
@media(prefers-reduced-motion:reduce){#tbRpg .new-enemy-item img,#tbRpg .new-hero-stage-img,#tbRpg .new-enemy-item.tb-telegraph{animation:none!important}#tbAnimLayer{display:none}.tb-lunge-r,.tb-lunge-l,.tb-lunge-d,.tb-flinch,.tb-crit-hit,.tb-idle-breathe{animation:none!important}}`;
 const PALETTE={physical:["#ffffff","#bcd"],fire:["#ff9b3d","#ff4a1c"],ice:["#bfeaff","#5cc8ff"],frost:["#bfeaff","#5cc8ff"],poison:["#7dff9b","#2bdb75"],dark:["#c49bff","#6a2bd6"],holy:["#fff3b0","#ffd34e"],light:["#fff3b0","#ffd34e"],lightning:["#fff7a0","#8fd0ff"],arcane:["#e2b0ff","#8f5cff"],magic:["#e2b0ff","#8f5cff"],bleed:["#ff6577","#b0182d"],block:["#9dd8ff","#4a8fe0"],heal:["#9dffb5","#38c26a"]};
 let layer=null,style=null;
 const reduced=()=>{try{return root.matchMedia&&root.matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){return false;}};
 const ensure=()=>{
  if(!style){style=doc.createElement("style");style.id="tbAnimStyle";style.textContent=STYLE;doc.head.appendChild(style);}
  if(!layer||!layer.isConnected){layer=doc.createElement("div");layer.id="tbAnimLayer";layer.setAttribute("aria-hidden","true");doc.body.appendChild(layer);}
  return layer;
 };
 const speed=fast=>fast?.55:1;
 const center=r=>({x:r.left+r.width/2,y:r.top+r.height/2});
 function spawn(cls,x,y,w,h,keyframes,duration,extra){
  const l=ensure(),n=doc.createElement("div");n.className="fx "+cls;
  n.style.left=(x-w/2)+"px";n.style.top=(y-h/2)+"px";if(w)n.style.width=w+"px";if(h)n.style.height=h+"px";
  if(extra)Object.assign(n.style,extra);
  l.appendChild(n);
  try{const a=n.animate(keyframes,{duration,easing:"ease-out",fill:"forwards"});a.onfinish=()=>n.remove();}catch(_){n.remove();}
  setTimeout(()=>n.remove(),duration+200);
  return n;
 }
 // Card flying from the hand to the target.
 function projectile(fromRect,toRect,type,fast){
  if(reduced()||!fromRect||!toRect)return;
  const a=center(fromRect),b=center(toRect),c=(PALETTE[type]||PALETTE.physical)[1],d=Math.round(230*speed(fast));
  spawn("fx-proj",a.x,a.y,46,62,[{transform:"translate(0,0) scale(1) rotate(0deg)",opacity:1},{transform:`translate(${b.x-a.x}px,${b.y-a.y}px) scale(.55) rotate(260deg)`,opacity:.9}],d,{boxShadow:"0 0 20px "+c});
 }
 function burst(p,colors,count,dist,dur,size){
  for(let i=0;i<count;i++){
   const ang=Math.PI*2*i/count+Math.random()*.6,len=dist*(.5+Math.random()*.7),s=size*(.6+Math.random()*.8);
   spawn("fx-dot",p.x,p.y,s,s,[{transform:"translate(0,0) scale(1)",opacity:1},{transform:`translate(${Math.cos(ang)*len}px,${Math.sin(ang)*len+(colors.gravity||0)}px) scale(.2)`,opacity:0}],dur,{background:colors.c[i%colors.c.length],boxShadow:"0 0 8px "+colors.c[0]});
  }
 }
 // Impact effect on a target rect, by damage type.
 function impact(rect,type,critical,fast){
  if(reduced()||!rect)return;
  const p=center(rect),col=PALETTE[type]||PALETTE.physical,k=critical?1.6:1,s=speed(fast);
  spawn("fx-flash",p.x,p.y,40*k,40*k,[{transform:"scale(.3)",opacity:.7,background:col[0]},{transform:"scale(1.4)",opacity:0,background:col[1]}],Math.round(320*s));
  if(type==="physical"||type==="bleed"||!PALETTE[type]){
   const ang=(Math.random()*40-20)+(Math.random()<.5?-35:35);
   spawn("fx-slash",p.x,p.y,120*k,6,[{transform:`rotate(${ang}deg) scaleX(.1)`,opacity:1},{transform:`rotate(${ang}deg) scaleX(1)`,opacity:1,offset:.4},{transform:`rotate(${ang}deg) scaleX(1)`,opacity:0}],Math.round(300*s));
   if(type==="bleed")burst(p,{c:["#ff6577","#b0182d"],gravity:30},8,40,Math.round(520*s),6);
  }else if(type==="fire"){burst(p,{c:["#ffcf5a","#ff7a1c","#ff4a1c"],gravity:-20},10*k,48,Math.round(560*s),8);}
  else if(type==="ice"||type==="frost"){burst(p,{c:["#e6f7ff","#8fdcff"]},9*k,52,Math.round(480*s),7);}
  else if(type==="poison"||type==="dark"){burst(p,{c:col,gravity:-26},8*k,36,Math.round(760*s),11);}
  else{spawn("fx-ring",p.x,p.y,40,40,[{transform:"scale(.4)",opacity:1},{transform:"scale(2.2)",opacity:0}],Math.round(420*s),{color:col[1],borderColor:col[0]});}
  if(critical)spawn("fx-ring",p.x,p.y,50,50,[{transform:"scale(.3)",opacity:1},{transform:"scale(3.2)",opacity:0}],Math.round(520*s),{color:"#ffd34e",borderColor:"#ffd34e"});
 }
 function blockFx(rect,fast){if(reduced()||!rect)return;const p=center(rect);spawn("fx-ring",p.x,p.y,50,50,[{transform:"scale(.5)",opacity:1},{transform:"scale(2)",opacity:0}],Math.round(420*speed(fast)),{color:"#4a8fe0",borderColor:"#9dd8ff"});}
 function healFx(rect,fast){if(reduced()||!rect)return;const p=center(rect);burst(p,{c:PALETTE.heal,gravity:-34},8,34,Math.round(700*speed(fast)),8);}
 // CSS-class animation on a live element (re-triggerable).
 function classPlay(el,cls,ms){
  if(!el||reduced())return;
  el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);
  setTimeout(()=>el&&el.classList.remove(cls),ms||400);
 }
 const lunge=(el,dir)=>classPlay(el,dir==="left"?"tb-lunge-l":dir==="down"?"tb-lunge-d":"tb-lunge-r",360);
 const flinch=el=>classPlay(el,"tb-flinch",320);
 const critPunch=el=>classPlay(el,"tb-crit-hit",440);
 // Brief slow-motion feel: hold the arena for a moment on a critical hit.
 function hitStop(arena,ms){
  if(!arena||reduced())return;
  arena.style.transition="filter .08s";arena.style.filter="contrast(1.25) saturate(1.3)";
  setTimeout(()=>{arena.style.filter="";},ms||90);
 }
 function deathBurst(rect){if(reduced()||!rect)return;const p=center(rect);burst(p,{c:["#ffe9a8","#ffb347","#ff7a1c"],gravity:-10},16,70,700,7);spawn("fx-ring",p.x,p.y,50,50,[{transform:"scale(.4)",opacity:.9},{transform:"scale(3)",opacity:0}],520,{color:"#ffb347",borderColor:"#ffe9a8"});}
 const BANNER={enemy:["#ff8a7a","rgba(120,20,20,.55)"],player:["#ffe29a","rgba(40,60,110,.5)"],boss:["#ff5c4a","rgba(140,10,10,.6)"]};
 function banner(text,kind,ms){
  if(reduced())return;const l=ensure(),c=BANNER[kind]||BANNER.player,n=doc.createElement("div");n.className="fx fx-banner";n.textContent=text;
  Object.assign(n.style,{left:"0",right:"0",top:"38%",textAlign:"center",font:"1000 "+(kind==="boss"?34:26)+"px/1.1 system-ui,sans-serif",letterSpacing:".12em",color:c[0],textShadow:"0 2px 10px #000,0 0 22px "+c[0],background:"linear-gradient(90deg,transparent,"+c[1]+",transparent)",padding:"14px 0"});
  l.appendChild(n);const d=ms||(kind==="boss"?1300:800);
  try{const a=n.animate([{opacity:0,transform:"scale(1.35)"},{opacity:1,transform:"scale(1)",offset:.2},{opacity:1,transform:"scale(1)",offset:.75},{opacity:0,transform:"scale(.96)"}],{duration:d,easing:"ease-out",fill:"forwards"});a.onfinish=()=>n.remove();}catch(_){n.remove();}
  setTimeout(()=>n.remove(),d+200);
 }
 function bossPhase(text){
  if(reduced())return;const l=ensure(),f=doc.createElement("div");f.className="fx";Object.assign(f.style,{inset:"0",background:"radial-gradient(circle,rgba(255,60,40,.0) 30%,rgba(255,30,20,.55) 100%)"});l.appendChild(f);
  try{const a=f.animate([{opacity:0},{opacity:1,offset:.25},{opacity:0}],{duration:900,easing:"ease-out"});a.onfinish=()=>f.remove();}catch(_){f.remove();}
  setTimeout(()=>f.remove(),1100);banner(text+" · БОСС В ЯРОСТИ","boss",1400);
 }
 function bossIntro(name){
  if(reduced())return;const l=ensure(),v=doc.createElement("div");v.className="fx";Object.assign(v.style,{inset:"0",background:"radial-gradient(circle,rgba(0,0,0,0) 20%,rgba(0,0,0,.85) 100%)"});l.appendChild(v);
  try{const a=v.animate([{opacity:0},{opacity:1,offset:.2},{opacity:1,offset:.7},{opacity:0}],{duration:1700});a.onfinish=()=>v.remove();}catch(_){v.remove();}
  setTimeout(()=>v.remove(),1900);banner("☠ "+String(name).toUpperCase(),"boss",1600);
 }
 root.TowerboundAnim=Object.freeze({bossIntro,banner,bossPhase,deathBurst,projectile,impact,blockFx,healFx,lunge,flinch,critPunch,hitStop,reduced,PALETTE});
})(typeof window!=="undefined"?window:globalThis);
