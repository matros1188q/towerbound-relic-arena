/* Hearth-only visual motion. The existing house owns residents, actions,
   rank, comfort, inventory and saves; this module never changes any of them. */
(function(root){
 'use strict';
 const states=new WeakMap(),species=new Set(['wolf','owl','raven','bat','golem']);
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const finite=n=>Number.isFinite(n);
 function creatureFromArt(src){const m=String(src||'').match(/(?:^|\/)assets\/familiars\/ages\/(wolf|owl|raven|bat|golem)-[^/?#]+\.webp(?:[?#].*)?$/);return m?.[1]||null;}
 // Four genuine contact/pass poses per cycle; distance is normalized to the
 // rendered body height, not pixels on a particular phone or zoom level.
 function walkTiming(distance,height){if(!finite(distance)||!finite(height)||distance<=0||height<=0)return null;const ratio=distance/height,cycles=clamp(Math.round(ratio/.29),1,3),duration=Math.round(clamp(cycles*720,780,2160));return {cycles,duration,cycle:duration/cycles};}
 function rectVisible(stage){const r=stage?.getBoundingClientRect?.(),w=root.innerWidth||stage?.ownerDocument?.documentElement?.clientWidth,h=root.innerHeight||stage?.ownerDocument?.documentElement?.clientHeight;return !!(r&&r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<h&&r.left<w);}
 function stageLive(s){return !!(s?.stage?.isConnected&&s.node.isConnected&&s.visible&&!s.doc.hidden&&!s.media?.matches);}
 function removeReaction(s){if(s.reactionTimer!=null){root.clearTimeout(s.reactionTimer);s.reactionTimer=null;}s.reaction?.removeAttribute('data-hh-react');s.reaction=null;}
 function removeCelebration(s){if(s.celebrationTimer!=null){root.clearTimeout(s.celebrationTimer);s.celebrationTimer=null;}s.celebration?.remove();s.celebration=null;s.stage.removeAttribute('data-hh-rank-celebrated');}
 function clearPendingRank(s){if(s.pendingRankTimer!=null){root.clearTimeout(s.pendingRankTimer);s.pendingRankTimer=null;}s.pendingRank=null;}
 function revealRank(s){if(!s.pendingRank||!s.visible||s.doc.hidden||!s.stage.isConnected||!rectVisible(s.stage))return false;clearPendingRank(s);removeCelebration(s);s.stage.dataset.hhRankCelebrated=s.media?.matches?'static':'live';const el=s.doc.createElement('span');el.setAttribute('aria-hidden','true');el.className='hh-rank-glow';s.stage.append(el);s.celebration=el;s.celebrationTimer=root.setTimeout(()=>{if(states.get(s.node)===s)removeCelebration(s);},1150);return true;}
 function finishWalk(s,el){const timer=s.walks.get(el);if(timer!=null)root.clearTimeout(timer);s.walks.delete(el);el.classList.remove('hh-moving');el.style.removeProperty('--hh-walk-duration');el.style.removeProperty('--hh-walk-cycle');el.style.removeProperty('--hh-walk-cycles');}
 function stopTransient(s){removeReaction(s);removeCelebration(s);clearPendingRank(s);for(const el of [...s.walks.keys()])finishWalk(s,el);}
 function apply(s){if(states.get(s.node)!==s)return;const paused=!stageLive(s);s.stage.toggleAttribute('data-hh-motion-paused',paused);if(paused){removeReaction(s);for(const el of [...s.walks.keys()])finishWalk(s,el);if(!s.visible||s.doc.hidden||s.stage.dataset.hhRankCelebrated==='live')removeCelebration(s);if(s.doc.hidden)clearPendingRank(s);}if(s.pendingRank&&!s.doc.hidden)revealRank(s);}
 function detach(node){const s=states.get(node);if(!s)return;states.delete(node);s.observer?.disconnect();for(const f of s.cleanups)f();stopTransient(s);s.stage.removeAttribute('data-hh-motion-ready');s.stage.removeAttribute('data-hh-motion-paused');s.stage.removeAttribute('data-hh-den-motion');s.stage.removeAttribute('data-hh-comfort');s.stage.style.removeProperty('--hh-comfort-glow');for(const el of s.stage.querySelectorAll('[data-hh-species]'))el.removeAttribute('data-hh-species');for(const el of s.stage.querySelectorAll('[data-hh-idle]')){el.removeAttribute('data-hh-idle');el.style.removeProperty('--hh-idle-period');el.style.removeProperty('--hh-idle-delay');}}
 function attach(node,options={}){
  if(!node?.querySelector)return false;detach(node);const stage=node.querySelector('.hh-stage');if(!node.isConnected||!stage?.isConnected)return false;
  const doc=node.ownerDocument,media=root.matchMedia?.('(prefers-reduced-motion: reduce)'),s={node,stage,doc,media,visible:rectVisible(stage),cleanups:[],walks:new Map(),reaction:null,reactionTimer:null,celebration:null,celebrationTimer:null,pendingRank:null,pendingRankTimer:null,lastRank:null,observer:null};states.set(node,s);
  stage.setAttribute('data-hh-motion-ready','');
  // The actual den owns its pets/selection; editing stays still and no pet is
  // moved into an ordinary room. Explicit hook option overrides inference.
  const den=options.den??(stage.classList.contains('hh-private-scene')&&!!node.querySelector('[data-house="inside-touch"]'));
  stage.toggleAttribute('data-hh-den-motion',!!den);
  if(finite(options.comfortRatio)){stage.setAttribute('data-hh-comfort','');stage.style.setProperty('--hh-comfort-glow',(0.13+0.09*clamp(options.comfortRatio,0,1)).toFixed(3));}
  for(const [i,el] of [...stage.querySelectorAll('.hh-hero')].entries()){el.setAttribute('data-hh-idle','');el.style.setProperty('--hh-idle-period',(4.2+(i%5)*.37)+'s');el.style.setProperty('--hh-idle-delay',(-i*1.13)+'s');}
  for(const el of stage.querySelectorAll('.hh-pet')){const id=creatureFromArt(el.querySelector('img')?.getAttribute('src'));if(id)el.dataset.hhSpecies=id;}
  const listen=(target,type,fn,opts)=>{if(!target?.addEventListener)return;target.addEventListener(type,fn,opts);s.cleanups.push(()=>target.removeEventListener(type,fn,opts));};
  const visibility=()=>{s.visible=rectVisible(stage);apply(s);};listen(doc,'visibilitychange',visibility);
  if(media?.addEventListener)listen(media,'change',()=>apply(s));else if(media?.addListener){const f=()=>apply(s);media.addListener(f);s.cleanups.push(()=>media.removeListener(f));}
  if(typeof root.IntersectionObserver==='function'){s.observer=new root.IntersectionObserver(entries=>{for(const e of entries)if(e.target===stage){s.visible=e.isIntersecting&&e.intersectionRatio>0;apply(s);}}, {threshold:[0,.01]});s.observer.observe(stage);}
  else{listen(root,'resize',visibility,{passive:true});listen(doc,'scroll',visibility,{capture:true,passive:true});}
  apply(s);return true;
 }
 function canAnimate(node){const s=states.get(node);return !!(stageLive(s)&&s.stage.classList.contains('hh-live')&&!node.querySelector('.hh-view[open],.hh-plan[open]'));}
 // Called only for a destination the existing room life already accepted.
 // It starts the matching male sheet and owns its single cleanup timer.
 // A missing sheet returns zero (do not glide or substitute male art).
 function prepareWalk(el,from,to){const node=el?.closest?.('tb-hearth'),s=states.get(node);if(!s||!canAnimate(node)||!s.stage.contains(el)||!el.querySelector('.hh-frame')||!Array.isArray(from)||!Array.isArray(to))return 0;
  const width=s.stage.clientWidth,height=s.stage.clientHeight,body=el.clientHeight;if(!from.concat(to).every(finite))return 0;
  const timing=walkTiming(Math.hypot((to[0]-from[0])*width/100,(to[1]-from[1])*height/100),body);if(!timing)return 0;
  finishWalk(s,el);el.style.setProperty('--hh-walk-duration',timing.duration+'ms');el.style.setProperty('--hh-walk-cycle',timing.cycle+'ms');el.style.setProperty('--hh-walk-cycles',String(timing.cycles));el.classList.toggle('hh-left',to[0]<from[0]);el.classList.add('hh-moving');
  s.walks.set(el,root.setTimeout(()=>{if(states.get(node)===s)finishWalk(s,el);},timing.duration+40));return timing.duration;
 }
 // A receipt comes from the actual successful (non-saving) den interaction.
 // No listener guesses whether a click was accepted; no new game effects.
 function react(node,id,kind){const s=states.get(node);if(!stageLive(s)||!s.stage.hasAttribute('data-hh-den-motion')||!species.has(id)||!['touch','toy'].includes(kind))return false;
  const el=[...s.stage.querySelectorAll('.hh-pet[data-hh-species]')].find(x=>x.dataset.hhSpecies===id&&x.getAttribute('aria-pressed')==='true');if(!el)return false;
  removeReaction(s);s.reaction=el;el.dataset.hhReact=kind;s.reactionTimer=root.setTimeout(()=>{if(states.get(node)===s)removeReaction(s);},950);return true;
 }
 // Rank glow is issued only after an accepted upgrade save and redraw.
 function celebrate(node,fromRank,toRank){const s=states.get(node);if(!s||!s.stage.isConnected||s.doc.hidden||!Number.isInteger(fromRank)||!Number.isInteger(toRank)||fromRank<0||toRank>4||toRank<=fromRank||s.lastRank===toRank)return false;
  // Placement controls can be below the room. Keep one short visual receipt
  // until the user brings the actual upgraded room into view; never scroll
  // the user, animate offscreen, or replay a receipt after detachment.
  s.lastRank=toRank;removeCelebration(s);clearPendingRank(s);s.pendingRank=toRank;
  if(!revealRank(s))s.pendingRankTimer=root.setTimeout(()=>{if(states.get(node)===s)clearPendingRank(s);},5000);return true;
 }
 const api=Object.freeze({attach,detach,canAnimate,prepareWalk,react,celebrate,creatureFromArt,walkTiming});if(typeof module!=='undefined'&&module.exports)module.exports=api;root.TBHearthMotion=api;
})(typeof window!=='undefined'?window:globalThis);
