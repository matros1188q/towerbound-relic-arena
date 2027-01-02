(()=>{'use strict';
if(window.__TBX__)return;window.__TBX__=true;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const root=document.documentElement;
try{if((navigator.deviceMemory&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4))root.classList.add('tbx-lite')}catch(e){}
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const num=t=>{const m=String(t).replace(/[\s\u00a0]/g,'').match(/-?\d+/);return m?Number(m[0]):null};
const fmt=n=>Math.round(n).toLocaleString('ru-RU');
/* ---- 9. Splash ---- */
if(!reduce){try{const s=document.createElement('div');s.id='tbxSplash';s.innerHTML='<img src="./assets/ui/sheet-v4/logo.png?v=2" alt=""><i></i>';(document.body||root).appendChild(s);
 const off=()=>{if(!s.isConnected)return;s.classList.add('out');setTimeout(()=>s.remove(),500)};
 let tries=0;const iv=setInterval(()=>{tries++;if($('.tb-v2 .tb-home-brand,.tb-v2[data-screen]')||tries>25){clearInterval(iv);setTimeout(off,250)}},120);setTimeout(off,3500)}catch(e){}}
/* ---- helpers ---- */
function burst(x,y,opts){if(reduce)return;const o=Object.assign({n:10,colors:['#ffd978','#ffb347','#fff3c4'],dist:70,size:6,dur:700},opts||{});
 for(let i=0;i<o.n;i++){const p=document.createElement('i');p.className='tbx-spark';const a=Math.random()*Math.PI*2,d=o.dist*(.5+Math.random()*.7),s=o.size*(.6+Math.random()*.8);
  p.style.cssText='left:'+x+'px;top:'+y+'px;width:'+s+'px;height:'+s+'px;background:'+o.colors[i%o.colors.length]+';box-shadow:0 0 6px '+o.colors[i%o.colors.length];(o.host||document.body).appendChild(p);
  const an=p.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:1},{transform:'translate(calc(-50% + '+Math.cos(a)*d+'px),calc(-50% + '+(Math.sin(a)*d+(o.gravity||0))+'px)) scale(.2)',opacity:0}],{duration:o.dur*(.8+Math.random()*.4),easing:'cubic-bezier(.2,.7,.3,1)'});an.onfinish=()=>p.remove()}}
function countUp(el,from,to,dur,prefix){if(reduce||from===to){return}
 const t0=performance.now();el.dataset.tbxCount='1';(function step(t){const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=(prefix||'')+fmt(from+(to-from)*e);if(k<1&&el.isConnected)requestAnimationFrame(step);else{el.textContent=(prefix||'')+fmt(to);delete el.dataset.tbxCount}})(t0)}
/* ---- 5. Currency counters ---- */
const wallet={};
function currencies(){$$('.tb-home-currency').forEach((c,i)=>{const b=$('b',c);if(!b||b.dataset.tbxCount)return;const v=num(b.textContent);if(v===null)return;const prev=wallet[i];wallet[i]=v;
 if(prev!==undefined&&prev!==v){countUp(b,prev,v,800);c.classList.remove('tbx-pulse');void c.offsetWidth;c.classList.add('tbx-pulse')}})}
/* ---- 1. Chest / treasure ---- */
function chest(){const ov=$('.tb-map-event-overlay[data-expedition-node-state="result"]');if(!ov||ov.dataset.tbxDone||ov.dataset.livingResult==='true')return;ov.dataset.tbxDone='1';const m=$('.tb-map-event-modal',ov);if(!m)return;
 const title=($('h2',m)||{}).textContent||'';if(!/клад|тайник|содержимое|порта|эликсир/i.test(title))return;ov.classList.add('tbx-chest');
 const b=document.createElement('div');b.className='tbx-chest-burst';b.innerHTML='<i></i><i></i><i></i><i></i><i></i><i></i>';m.prepend(b);
 setTimeout(()=>{const r=m.getBoundingClientRect();burst(r.left+r.width/2,r.top+30,{n:16,dist:110,dur:900,gravity:40})},250)}
/* ---- 4. Victory ---- */
function victory(){const ov=$('.tb-victory-overlay');if(!ov||ov.dataset.tbxDone||ov.classList.contains('tb-cine-victory'))return;ov.dataset.tbxDone='1';ov.classList.add('tbx-victory');
 const m=$('.tb-victory-modal',ov);if(m){const r=document.createElement('div');r.className='tbx-rays';m.prepend(r)}
 // The new XP receipt uses CSS emphasis without altering the settled value.
 // Reduced motion must never write +0: countUp returns early in that mode.
 if(!reduce)$$('.tb-victory-stats b',ov).forEach((b,i)=>{if(b.closest('[data-v210-xp="true"]'))return;const v=num(b.textContent)||0;b.textContent='+0';setTimeout(()=>countUp(b,0,v,900,'+'),350+i*150)});
 $$('.tb-victory-loot li',ov).forEach((li,i)=>{li.style.setProperty('--i',i);if(li.hasAttribute('data-v210-loot-rarity'))return;const t=li.textContent.toLowerCase();const r=/легенд|legend|миф|myth/.test(t)?'legendary':/эпич|epic/.test(t)?'epic':/редк|rare/.test(t)?'rare':'';if(r){li.dataset.tbxR=r;if(!reduce&&r!=='rare')setTimeout(()=>{if(!li.isConnected)return;const b=li.getBoundingClientRect();burst(b.left+b.width/2,b.top+b.height/2,{n:r==='legendary'?22:12,dist:r==='legendary'?110:70,size:6,colors:r==='legendary'?['#ffb347','#ffe08a','#fff3c4']:['#c78bff','#e6c8ff','#8f6bff'],dur:900,gravity:20})},700+i*120+300)}});
 setTimeout(()=>{if(!ov.isConnected||reduce)return;const w=$('.tb-home-currency')||null,tx=w?w.getBoundingClientRect().left+30:innerWidth-80,ty=w?w.getBoundingClientRect().top+14:30,sx=innerWidth/2,sy=innerHeight*.45;
  for(let i=0;i<9;i++){const c=document.createElement('i');c.className='tbx-coin';c.style.cssText='left:'+sx+'px;top:'+sy+'px';document.body.appendChild(c);
   const a=c.animate([{transform:'translate(-50%,-50%) scale(.4)',opacity:0},{transform:'translate(calc(-50% + '+((Math.random()-.5)*120)+'px),calc(-50% - '+(30+Math.random()*50)+'px)) scale(1)',opacity:1,offset:.3},{transform:'translate(calc(-50% + '+(tx-sx)+'px),calc(-50% + '+(ty-sy)+'px)) scale(.5)',opacity:.9}],{duration:900+i*70,delay:i*60,easing:'cubic-bezier(.5,0,.8,.6)',fill:'both'});a.onfinish=()=>c.remove()}},700)}
/* ---- 2. Refine feedback (toast) ---- */
let lastToast='';
function toast(){const t=$('.tb-toast.show');if(!t){lastToast='';return}const s=t.textContent;if(s===lastToast)return;lastToast=s;
 const ok=/Заточка успешна/.test(s),bad=/Заточка не удалась/.test(s);if(!ok&&!bad)return;
 const target=$('.tb-item-detail-overlay')||document.body,r=target.getBoundingClientRect(),x=innerWidth/2,y=Math.min(innerHeight*.4,r.top+r.height*.3||innerHeight*.4),host=$('dialog.tb-item-detail-overlay[open] .tb-item-detail-sheet')||document.body;
 if(ok){burst(x,y,{n:22,dist:120,size:7,dur:900,host});flash('gold',host)}else{burst(x,y,{n:12,dist:70,colors:['#8a8f98','#5b5f68','#c04a3a'],size:6,gravity:60,dur:800,host});flash('red',host)}}
function flash(kind,host=document.body){if(reduce)return;const f=document.createElement('div');f.className='tbx-flash '+kind;host.appendChild(f);setTimeout(()=>f.remove(),650)}
/* ---- 3. Enemy death ---- */
let enemies={};
function deaths(){if($('.tb-perspective-pve,.tb-cine-victory')){enemies={};return;}const inBattle=!!$('#cardHand')||!!$('.tb-victory-overlay');if(!inBattle&&!$('.new-enemy-item')){enemies={};return}const now={};$$('.new-enemy-item[data-target]').forEach(e=>{const k=e.dataset.enemyId||e.getAttribute('data-target');const r=e.getBoundingClientRect();now[k]={x:r.left+r.width/2,y:r.top+r.height/2,boss:e.classList.contains('tb-boss-enemy')}});
 if(inBattle)for(const k in enemies)if(!(k in now)){const e=enemies[k];burst(e.x,e.y,{n:e.boss?28:16,dist:e.boss?150:90,size:8,colors:['#ff6a3a','#ffd978','#3a2a2a','#fff3c4'],dur:850,gravity:30});const f=document.createElement('div');f.className='tbx-deathring';f.style.cssText='left:'+e.x+'px;top:'+e.y+'px';document.body.appendChild(f);setTimeout(()=>f.remove(),700);
  for(let i=0;i<(e.boss?5:3);i++){const c=document.createElement('i');c.className='tbx-coin small';c.style.cssText='left:'+e.x+'px;top:'+e.y+'px';document.body.appendChild(c);const dx=(Math.random()-.5)*90;c.animate([{transform:'translate(-50%,-50%) scale(.5)',opacity:1},{transform:'translate(calc(-50% + '+dx+'px),calc(-50% - 50px)) scale(1)',opacity:1,offset:.4},{transform:'translate(calc(-50% + '+dx*1.2+'px),calc(-50% + 20px)) scale(.8)',opacity:0}],{duration:900,delay:i*80,fill:'both'}).onfinish=()=>c.remove()}}
 enemies=now}
/* ---- 10. Node reveal + 7. tab transitions ---- */
let lastMapNode=null,lastTabs=null;
function reveal(){const nodes=$$('.tb-expedition-node');if(nodes.length&&nodes[0]!==lastMapNode&&!$('.tb-expedition-overlay[data-tbx]')){lastMapNode=nodes[0];const ov=$('.tb-expedition-overlay');if(ov&&!ov.dataset.tbx){ov.dataset.tbx='1';nodes.forEach((n,i)=>{n.style.setProperty('--tbx-i',i);n.classList.add('tbx-reveal')});setTimeout(()=>nodes.forEach(n=>n.classList.remove('tbx-reveal')),1800)}}
 const tabs=$('.tb-sheet-tabs');if(tabs&&tabs!==lastTabs){lastTabs=tabs;let n=tabs.nextElementSibling,i=0;while(n&&i<6){n.classList.add('tbx-enter');const el=n;setTimeout(()=>el.classList.remove('tbx-enter'),500);n=n.nextElementSibling;i++}}}
/* ---- 6. Lira typing ---- */
// Only the exact childList records created by our own textContent writes can
// bypass the global visual scanner. Unrelated or mixed mutations still run it.
const liraTypingWrites=new WeakMap();
function writeLiraTyping(el,text){const removed=[...el.childNodes];el.textContent=text;const added=[...el.childNodes];if(!removed.length&&!added.length)return;let queue=liraTypingWrites.get(el);if(!queue){queue=[];liraTypingWrites.set(el,queue);}queue.push({removed,added});}
function ownLiraTypingRecord(record){if(record.type!=='childList')return false;const queue=liraTypingWrites.get(record.target);if(!queue)return false;const same=(nodes,expected)=>nodes.length===expected.length&&expected.every((node,i)=>nodes[i]===node);const i=queue.findIndex(write=>same(record.removedNodes,write.removed)&&same(record.addedNodes,write.added));if(i<0)return false;queue.splice(i,1);if(!queue.length)liraTypingWrites.delete(record.target);return true;}
let lastTyped='';
function typing(){if(reduce)return;const rows=$$('.tb-lira-conversation .tb-lira-message.is-lira .tb-lira-bubble');const el=rows[rows.length-1];if(!el||el.dataset.tbxTyped||el.dataset.tbLiraStaticTranscript==='1')return;const full=el.textContent;if(!full||full===lastTyped||full.length>420)return;lastTyped=full;el.dataset.tbxTyped='1';
 let i=0;const box=el.closest('.tb-lira-conversation'),owner=el.closest('.tb-lira-pop'),intents=['pointerdown','touchstart','wheel','keydown'];let follow=!!box&&box.dataset.tbLiraManualScroll!=='1';const noteIntent=()=>{follow=false;if(box)box.dataset.tbLiraManualScroll='1';};const cleanup=()=>intents.forEach(type=>owner?.removeEventListener(type,noteIntent,true));intents.forEach(type=>owner?.addEventListener(type,noteIntent,{capture:true,once:true}));writeLiraTyping(el,'');if(follow){box.scrollTop=box.scrollHeight;}const iv=setInterval(()=>{if(!el.isConnected||!owner||owner.classList.contains('is-hidden')){clearInterval(iv);cleanup();return}if(follow&&box.dataset.tbLiraManualScroll==='1')follow=false;i+=2;writeLiraTyping(el,full.slice(0,i));if(follow){box.scrollTop=box.scrollHeight;}if(i>=full.length){clearInterval(iv);writeLiraTyping(el,full);cleanup()}},22)}
/* ---- 1. Hand: deal-in + press lift ---- */
let handN=0;
function hand(){if(reduce)return;const h=$('#cardHand');if(!h){handN=0;return}const cards=[...h.querySelectorAll('[data-card-play]')];const n=cards.length;if(h.closest('.tb-perspective-pve')){handN=n;return;}
 if(n&&(handN===0||n>handN)){const from=handN===0?0:handN;cards.slice(from).forEach((c,i)=>{if(c.dataset.tbxDeal)return;c.dataset.tbxDeal='1';c.animate([{translate:'0 70px',opacity:0,scale:'.8'},{translate:'0 -10px',opacity:1,scale:'1.04',offset:.7},{translate:'0 0',opacity:1,scale:'1'}],{duration:420,delay:i*70,easing:'cubic-bezier(.2,.8,.3,1)',fill:'backwards'})})}
 handN=n}
/* ---- 2. Crit impact: screen shake, enemy flash, hit-stop ---- */
const seenDmg=new WeakSet();
const HITCOL={poison:['#65e58b','#b8ffd0'],bleed:['#ff5c61','#ffb0b3'],fire:['#ff8a32','#ffd978'],burn:['#ff8a32','#ffd978'],ice:['#7fd8ff','#e4f8ff'],heal:['#7dffa0','#e8fff0'],crit:['#ffd34e','#fff3c4','#ff9d00']};
function impact(){if(reduce||document.querySelector(".tb-perspective-pve"))return;$$('.tb-floating-damage').forEach(d=>{if(seenDmg.has(d))return;seenDmg.add(d);
 const m=d.className.match(/is-([a-z0-9_-]+)/);const kind=m?m[1]:'damage';const num=parseInt(String(d.textContent).replace(/\D/g,''),10)||0;
 d.style.setProperty('--tbx-dx',((Math.random()-.5)*56).toFixed(0)+'px');if(num>=1000)d.classList.add('tbx-big');
 {const r0=d.getBoundingClientRect();if(r0.width){const cols=HITCOL[kind]||['#fff3c4','#ffd978'];burst(r0.left+r0.width/2,r0.top+r0.height/2,{n:kind==='crit'?14:(kind==='heal'?8:6),dist:kind==='crit'?85:48,size:kind==='crit'?7:5,colors:cols,dur:520,gravity:kind==='heal'?-18:14})}}
 if(!/is-crit/.test(d.className))return;
 const w=$('.new-battle-wrap');if(w){w.classList.remove('tbx-bigshake');void w.offsetWidth;w.classList.add('tbx-bigshake');setTimeout(()=>w.classList.remove('tbx-bigshake'),380)}
 const r=d.getBoundingClientRect();let best=null,bd=1e9;$$('.new-enemy-item').forEach(e=>{const q=e.getBoundingClientRect();const dist=Math.hypot(q.left+q.width/2-r.left,q.top+q.height/2-r.top);if(dist<bd){bd=dist;best=e}});
 if(best){best.classList.add('tbx-hitflash');setTimeout(()=>best.classList.remove('tbx-hitflash'),260)}
 const root=document.documentElement;root.classList.add('tbx-hitstop');setTimeout(()=>root.classList.remove('tbx-hitstop'),90)})}
/* ---- 3. Boss phase change ---- */
let bossPhase=null;
function boss(){if(reduce||$('.tb-perspective-pve'))return;const b=$('.new-enemy-item.tb-boss-enemy');if(!b){bossPhase=null;return}const ph=b.getAttribute('data-boss-phase');
 if(bossPhase!==null&&ph!==bossPhase){const w=$('.new-battle-wrap');if(w){w.classList.remove('tbx-bigshake');void w.offsetWidth;w.classList.add('tbx-bigshake');setTimeout(()=>w.classList.remove('tbx-bigshake'),380)}
  const f=document.createElement('div');f.className='tbx-bossflash';document.body.appendChild(f);setTimeout(()=>f.remove(),900);
  b.classList.add('tbx-bossrage');setTimeout(()=>b.classList.remove('tbx-bossrage'),1400)}
 bossPhase=ph}
/* ---- 8. Ambient map: fireflies + smoke ---- */
function ambient(){let a=document.getElementById('tbxAmbient');const on=!!document.querySelector('.tb-v2[data-screen="map"]')&&!document.querySelector('.tb-expedition-overlay,#cardHand,.tb-victory-overlay');
 if(!on){if(a)a.remove();return}if(a||reduce)return;a=document.createElement('div');a.id='tbxAmbient';a.setAttribute('aria-hidden','true');
 const n=root.classList.contains('tbx-lite')?6:14;let h='<i class="tbx-smoke s1"></i><i class="tbx-smoke s2"></i>';for(let i=0;i<n;i++){h+='<i class="tbx-fly" style="left:'+(Math.random()*100).toFixed(1)+'%;top:'+(25+Math.random()*60).toFixed(1)+'%;--d:'+(5+Math.random()*7).toFixed(1)+'s;--dl:-'+(Math.random()*8).toFixed(1)+'s;--dx:'+((Math.random()-.5)*60).toFixed(0)+'px"></i>'}
 a.innerHTML=h;document.body.appendChild(a)}
/* ---- 9. Lira: blink + touch reaction ---- */
function liraLife(){if(reduce)return;document.querySelectorAll('.tb-lira-orb:not([data-tbx-life])').forEach(o=>{o.dataset.tbxLife='1';
 o.addEventListener('pointerdown',()=>{const r=o.getBoundingClientRect();o.classList.remove('tbx-lira-tap');void o.offsetWidth;o.classList.add('tbx-lira-tap');setTimeout(()=>o.classList.remove('tbx-lira-tap'),500);burst(r.left+r.width/2,r.top+r.height/2,{n:7,dist:46,size:6,colors:['#ff7aa8','#ffd0e0','#c9a2ff'],dur:700,gravity:-10})},{passive:true})});
 if(!window.__tbxBlink){window.__tbxBlink=1;(function blink(){document.querySelectorAll('.tb-lira-orb img,.tb-lira-pop .tb-lira-portrait img').forEach(i=>{i.classList.add('tbx-blink');setTimeout(()=>i.classList.remove('tbx-blink'),170)});setTimeout(blink,3200+Math.random()*4200)})()}}
/* ---- 4. Level-up ---- */
function levelup(){const ov=$('.tb-level-up-overlay,.tb-levelup-burst');if(!ov||ov.dataset.tbxLv)return;ov.dataset.tbxLv='1';ov.classList.add('tbx-lv');if(reduce)return;
 const rays=document.createElement('div');rays.className='tbx-lv-rays';ov.prepend(rays);
 const card=ov.querySelector('.tb-level-up-modal,.tb-polish-card');if(card){const r=card.getBoundingClientRect();setTimeout(()=>burst(r.left+r.width/2,r.top+40,{n:26,dist:150,size:7,colors:['#ffe08a','#fff3c4','#ffb347','#9be8ff'],dur:1100,gravity:40}),250);
  const h=card.querySelector('h2');if(h){const m=h.textContent.match(/\d+/);if(m){const to=+m[0];if(to>1&&to<1000&&to<=1e6){const txt=h.textContent;let k=Math.max(1,to-6);const iv=setInterval(()=>{k++;h.textContent=txt.replace(String(to),String(Math.min(k,to)));if(k>=to)clearInterval(iv)},70)}}}
  [...card.querySelectorAll('p')].forEach((p,i)=>{p.style.opacity=0;p.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:380,delay:500+i*220,fill:'forwards'})})}}
/* ---- 6. Equipment: slot reacts on equip / upgrade ---- */
let slotSig=null;
function slots(){const els=$$('.tb-paper-slot[data-slot-index]');if(!els.length){slotSig=null;return}const now={};els.forEach(e=>{now[e.dataset.slotIndex]=(e.getAttribute('data-item-select')||'')+'|'+(e.querySelector('em')?.textContent||'')});
 if(slotSig&&!reduce)els.forEach(e=>{const k=e.dataset.slotIndex,o=slotSig[k],n=now[k];if(o===n||o===undefined)return;const oid=o.split('|')[0],nid=n.split('|')[0];if(!nid)return;const r=e.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;
  const art=e.querySelector('.tb-paper-slot-art');
  if(oid!==nid){art&&art.animate([{transform:'translateY(-60px) scale(1.6)',opacity:0,filter:'brightness(3)'},{transform:'translateY(6px) scale(.92)',opacity:1,filter:'brightness(1.6)',offset:.6},{transform:'none',opacity:1,filter:'none'}],{duration:520,easing:'cubic-bezier(.2,.9,.3,1)'});burst(x,y,{n:14,dist:80,size:6,colors:['#ffe08a','#fff3c4','#ffffff'],dur:800,gravity:10})}
  else{burst(x,y,{n:18,dist:95,size:7,colors:['#9be8ff','#ffe08a','#ffffff'],dur:900,gravity:-6});}
  e.classList.add('tbx-slotflash');setTimeout(()=>e.classList.remove('tbx-slotflash'),700);const ring=document.createElement('div');ring.className='tbx-deathring';ring.style.cssText='left:'+x+'px;top:'+y+'px;border-color:#ffe08a';document.body.appendChild(ring);setTimeout(()=>ring.remove(),700)});
 slotSig=now}
/* ---- 7. Smooth bars + energy pulse ---- */
let barW={},lastEn=null;
function bars(){if(reduce)return;const seen={};$$('.new-hp-bar>div,.new-enemy-hp-bar>div').forEach(f=>{const en=f.closest('.new-enemy-item');const k=en?'e'+(en.dataset.enemyId||'')+'_'+en.dataset.target:'hero';const w=parseFloat(f.style.width);if(isNaN(w))return;seen[k]=w;const o=barW[k];
  if(o!==undefined&&Math.abs(o-w)>.4){f.animate([{width:o+'%'},{width:w+'%'}],{duration:520,easing:'cubic-bezier(.2,.8,.3,1)'});const bar=f.parentElement;if(w<o){bar.classList.add('tbx-barhit');setTimeout(()=>bar.classList.remove('tbx-barhit'),350)}}});barW=seen;
 const e=$('#energyDisplay');if(!e){lastEn=null;return}const v=e.textContent;if(lastEn!==null&&v!==lastEn){const orb=e.closest('.tb-energy-orb');if(orb){orb.classList.remove('tbx-enpulse');void orb.offsetWidth;orb.classList.add('tbx-enpulse');setTimeout(()=>orb.classList.remove('tbx-enpulse'),450)}}lastEn=v}
/* ---- 10. Screen transitions ---- */
let lastScreen=null;
function screens(){const v=$('.tb-v2[data-screen]');if(!v){return}const sc=v.getAttribute('data-screen');if(lastScreen!==null&&sc!==lastScreen&&!reduce){const battle=sc==='battle';v.animate(battle?[{opacity:0,scale:'1.06',filter:'brightness(2)'},{opacity:1,scale:'1',filter:'none'}]:[{opacity:0,translate:'0 14px'},{opacity:1,translate:'0 0'}],{duration:battle?520:300,easing:'cubic-bezier(.2,.8,.3,1)'})}lastScreen=sc}
/* ---- tap ripple on primary buttons ---- */
document.addEventListener('pointerdown',e=>{if(reduce)return;const b=e.target.closest&&e.target.closest('.tb-home-start-button,[data-action="end-turn"],.tb-victory-continue,[data-level-up-continue],[data-victory-continue],.tb-lira-choice');if(!b)return;const r=document.createElement('i');r.className='tbx-ripple';r.style.left=e.clientX+'px';r.style.top=e.clientY+'px';document.body.appendChild(r);setTimeout(()=>r.remove(),520)},{passive:true,capture:true});
/* ---- Arena: dust, embers, light shafts, contact shadows, enemy-turn & low-HP vignettes ---- */
let arenaSeed=null;
function arena(){const wrap=$('.new-battle-wrap');let L=$('#tbxArena');
 if(!wrap||wrap.classList.contains('tb-perspective-pve')){if(L)L.remove();arenaSeed=null;return}
 if(!L||L.parentElement!==wrap){if(L)L.remove();L=document.createElement('div');L.id='tbxArena';L.setAttribute('aria-hidden','true');
  if(!arenaSeed){arenaSeed=[];const n=window.TowerboundArena||reduce?0:root.classList.contains('tbx-lite')?8:20;for(let i=0;i<n;i++)arenaSeed.push({x:Math.random()*100,y:12+Math.random()*52,d:7+Math.random()*9,o:Math.random()*16,dx:(Math.random()-.5)*50,e:Math.random()<.3,sz:1.5+Math.random()*2.5})}
  const t=performance.now()/1000;let h='<i class="tbx-shaft a"></i><i class="tbx-shaft b"></i><i class="tbx-vig-enemy"></i><i class="tbx-vig-low"></i>';
  for(const m of arenaSeed){const ph=((t+m.o)%m.d).toFixed(2);h+='<i class="tbx-mote'+(m.e?' ember':'')+'" style="left:'+m.x.toFixed(1)+'%;top:'+m.y.toFixed(1)+'%;--d:'+m.d.toFixed(1)+'s;--dx:'+m.dx.toFixed(0)+'px;width:'+m.sz.toFixed(1)+'px;height:'+m.sz.toFixed(1)+'px;animation-delay:-'+ph+'s"></i>'}
  L.innerHTML=h;wrap.appendChild(L)}
 const et=$('[data-action="end-turn"]');const enemyTurn=!!et&&/ПРОТИВНИК|ВРАГ/i.test(et.textContent);L.classList.toggle('tbx-eturn',enemyTurn);
 const hp=$('.new-hp-bar>div');const pct=hp?parseFloat(hp.style.width):100;L.classList.toggle('tbx-low',pct>0&&pct<=25);
 const shadow=el=>{if(!el)return;let i=el.querySelector(':scope>.tbx-shadow');if(!i){i=document.createElement('i');i.className='tbx-shadow';i.setAttribute('aria-hidden','true');el.appendChild(i)}
  const img=el.querySelector('img.new-enemy-img,img.new-hero-stage-img')||el.querySelector('img');if(!img)return;const a=img.getBoundingClientRect(),b=el.getBoundingClientRect();if(!a.height)return;i.style.top=(a.bottom-b.top-9)+'px';i.style.bottom='auto';i.style.width=Math.max(60,a.width*.62)+'px';i.style.marginLeft=(-Math.max(60,a.width*.62)/2+(a.left+a.width/2-b.left-b.width/2))+'px'};
 shadow($('.new-hero-stage'));$$('.new-enemy-item').forEach(shadow)}
/* ---- scheduler ---- */
let pending=false;
function run(){pending=false;try{currencies();chest();victory();toast();deaths();hand();impact();boss();ambient();levelup();slots();bars();screens();arena();liraLife();reveal();typing()}catch(e){}}
new MutationObserver(records=>{let relevant=false;for(const record of records)if(!ownLiraTypingRecord(record))relevant=true;if(relevant&&!pending){pending=true;requestAnimationFrame(run)}}).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
})();
