/* TowerBound Visual Evolution: lightweight 2.5D depth and arena VFX. */
(()=> {
'use strict';
if(window.__TB_VISUAL_EVOLUTION_V1__) return;
window.__TB_VISUAL_EVOLUTION_V1__=true;
const reduced=()=>window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const getRoot=()=>document.querySelector('#tbRpg .tb-v2');
const getArena=()=>getRoot()?.querySelector('.new-battle-wrap')||getRoot()?.querySelector('.tb-arena');
const layers=new WeakMap();
const colors=['#d99b52','#f4d18a','#c65d45','#8e6eaf'];
function makeLayer(arena){
 // The modern perspective scene has its own bounded cinematic presentation.
 // Do not create a full-screen canvas or resize observer in that scene.
 if(!arena||arena.classList.contains('tb-perspective-pve')||layers.has(arena)||reduced()||arena.querySelector(".tb-vault-light"))return;
 const canvas=document.createElement('canvas');
 canvas.className='tb-ve-particles';
 canvas.setAttribute('aria-hidden','true');
 const ctx=canvas.getContext('2d',{alpha:true,desynchronized:true});
 if(!ctx)return;
 arena.appendChild(canvas);
 const s={w:1,h:1,dpr:1,particles:[],bursts:[],raf:0,last:0,alive:true};
 function particle(initial){
  return {x:Math.random()*s.w,y:initial?Math.random()*s.h:s.h+6,r:.7+Math.random()*1.7,vx:(Math.random()-.5)*.2,vy:-.12-Math.random()*.32,a:.16+Math.random()*.35,phase:Math.random()*6.28,color:colors[Math.floor(Math.random()*colors.length)]};
 }
 function resize(){
  const r=arena.getBoundingClientRect();s.w=Math.max(1,r.width);s.h=Math.max(1,r.height);s.dpr=Math.min(1.5,devicePixelRatio||1);
  canvas.width=Math.round(s.w*s.dpr);canvas.height=Math.round(s.h*s.dpr);canvas.style.width=s.w+'px';canvas.style.height=s.h+'px';ctx.setTransform(s.dpr,0,0,s.dpr,0,0);
  s.particles=Array.from({length:Math.min(34,Math.max(18,Math.round(s.w/16)))},()=>particle(true));
 }
 function burst(x,y,power){
  const count=Math.round(12*Math.max(.5,Math.min(1.8,power||1)));
  for(let i=0;i<count;i++){const a=Math.PI*2*i/count+Math.random()*.2,v=.8+Math.random()*2;s.bursts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1,life:1,decay:.02+Math.random()*.018,r:1+Math.random()*2,color:colors[i%colors.length]});}
  if(s.bursts.length>70)s.bursts.splice(0,s.bursts.length-70);
 }
 function draw(now){
  if(!arena.isConnected){s.alive=false;ro.disconnect();layers.delete(arena);return}if(!s.alive)return;s.raf=requestAnimationFrame(draw);if(document.hidden||now-s.last<34)return;s.last=now;ctx.clearRect(0,0,s.w,s.h);
  for(const p of s.particles){p.x+=p.vx+Math.sin(now*.0005+p.phase)*.1;p.y+=p.vy;if(p.y<-8||p.x<-8||p.x>s.w+8)Object.assign(p,particle(false));ctx.globalAlpha=p.a*(.72+.28*Math.sin(now*.001+p.phase));ctx.fillStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=9;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();}
  for(let i=s.bursts.length-1;i>=0;i--){const p=s.bursts[i];p.x+=p.vx;p.y+=p.vy;p.vx*=.985;p.vy=p.vy*.985+.025;p.life-=p.decay;if(p.life<=0){s.bursts.splice(i,1);continue;}ctx.globalAlpha=p.life;ctx.fillStyle=p.color;ctx.shadowColor=p.color;ctx.shadowBlur=12;ctx.beginPath();ctx.arc(p.x,p.y,p.r*p.life,0,Math.PI*2);ctx.fill();}
  ctx.globalAlpha=1;ctx.shadowBlur=0;
 }
 const ro=new ResizeObserver(resize);ro.observe(arena);resize();s.raf=requestAnimationFrame(draw);s.burst=burst;layers.set(arena,s);
}
function getPoint(el){
 const a=getArena();if(!a)return null;const ar=a.getBoundingClientRect(),r=el?.getBoundingClientRect?.();
 return r?{x:Math.max(0,Math.min(ar.width,r.left+r.width/2-ar.left)),y:Math.max(0,Math.min(ar.height,r.top+r.height/2-ar.top))}:{x:ar.width/2,y:ar.height/2};
}
function burst(el,power){
 const a=getArena();if(!a||a.classList.contains('tb-perspective-pve'))return;makeLayer(a);const s=layers.get(a),p=getPoint(el);if(p)s?.burst(p.x,p.y,power);
}
function decorate(){
 const r=getRoot();if(!r||r.querySelector('.tb-perspective-pve'))return;
 r.querySelectorAll('.new-battle-wrap,.tb-arena').forEach(a=>{if(a.matches('.tb-arena')&&a.closest('.new-battle-wrap'))return;makeLayer(a);if(a.dataset.tbVePointer)return;a.dataset.tbVePointer='1';
  a.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||reduced())return;const b=a.getBoundingClientRect();a.style.setProperty('--tb-ve-px',((e.clientX-b.left)/b.width-.5)*7+'px');a.style.setProperty('--tb-ve-py',((e.clientY-b.top)/b.height-.5)*5+'px');},{passive:true});
  a.addEventListener('pointerleave',()=>{a.style.setProperty('--tb-ve-px','0px');a.style.setProperty('--tb-ve-py','0px');},{passive:true});
 });
 r.querySelectorAll('.new-hero-side,.new-enemy-item').forEach(el=>el.classList.add('tb-ve-depth'));
}
function shake(){
 const a=getArena();if(!a||a.classList.contains('tb-perspective-pve')||reduced())return;a.classList.remove('tb-ve-impact');void a.offsetWidth;a.classList.add('tb-ve-impact');
 a.addEventListener('animationend',()=>a.classList.remove('tb-ve-impact'),{once:true});
}
function hook(){
 const api=window.TowerboundAnim;if(!api||api.__tbVisualEvolution)return;
 const copy={...api};
 ['hitFx','impact','critPunch','bossPhase','deathBurst','healFx','blockFx'].forEach(name=>{
  if(typeof api[name]!=='function')return;const original=api[name];
  copy[name]=function(...args){const result=original.apply(api,args);if(['hitFx','impact','critPunch','bossPhase','deathBurst'].includes(name))shake();burst(getArena(),['critPunch','bossPhase','deathBurst'].includes(name)?1.5:.85);return result;};
 });
 Object.defineProperty(copy,'__tbVisualEvolution',{value:true});window.TowerboundAnim=Object.freeze(copy);
}
document.addEventListener('tb:combat-status',()=>burst(getArena(),1));
document.addEventListener('tb:ancient-relic-proc',e=>{const r=getRoot(),i=Number(e.detail?.targetIndex),el=Number.isInteger(i)?r?.querySelector('.new-enemy-item[data-target="'+i+'"]'):r?.querySelector('.new-hero-side');burst(el||getArena(),1.5);});
document.addEventListener('tb:ancient-relic-victory',()=>{burst(getArena(),1.8);shake();});
const observer=new MutationObserver(records=>{let changed=false;for(const m of records){if(m.type==='childList'&&m.addedNodes.length)changed=true;if(m.type==='attributes'&&m.target instanceof Element){const e=m.target;if(e.matches('.new-enemy-item.tb-telegraph,.new-enemy-item.defeated,.new-enemy-item.tb-ancient-target-proc'))burst(e,e.classList.contains('tb-telegraph') ? 0.7 : 1.1);}}if(changed)decorate();hook();});
function start(){decorate();hook();const r=document.querySelector('#tbRpg');if(r)observer.observe(r,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();