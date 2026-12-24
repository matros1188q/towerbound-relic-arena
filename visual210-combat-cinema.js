/* #202/#203/#209: only resolver-accepted damage can drive these effects. */
(function(w){
'use strict';
const branches=['bleed','poison','execution','exorcism','healing','buffs','fire_dragon','ice_dragon','black_dragon','fists','greatsword','wand_shield','darkness','water','earth','dual_swords','sword_shield','rapier','spirits','dark_gods','nature'];
const colors=['#dd5b76','#7bc676','#b99aa7','#ffe1a1','#b0e8d2','#e7d8a6','#f88b50','#7bceef','#aa8fe6','#dfb37b','#e38d69','#9faeda','#ae83ee','#55bed9','#ada66d','#f2b38b','#82b0dd','#d4c7ed','#8dd5d0','#cb91b3','#9cd580'];
function receipt(card,dealt){const n=branches.indexOf(card?.branchId);return n<0||card.id!==branches[n]+'_x_bigaoe'||card.rarity!=='epic'||!card.exhaust||!Number.isFinite(dealt)||dealt<=0?null:{id:card.id,color:colors[n]};}
const seen=new WeakMap();
function play(card,dealt,fast,actor){
 const r=receipt(card,dealt),host=w.document?.querySelector('#tbRpg .tb-v2[data-screen="battle"]');
 if(!r||!host||fast||w.matchMedia?.('(prefers-reduced-motion: reduce)').matches||!actor?.isConnected)return false;
 const now=performance.now();if(now-(seen.get(actor)||-Infinity)<500)return false;seen.set(actor,now);
 // Single existing actor pulse and a bounded arena background reaction. No canvas, wrappers, extra timers or gameplay pauses.
 actor.style.setProperty('--v210-super-color',r.color);host.style.setProperty('--v210-super-color',r.color);
 for(const [el,cls] of [[actor,'v210-super-actor'],[host,'v210-super-impact']]){
 el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);
 el.addEventListener('animationend',function done(e){if(e.target===el&&e.animationName.startsWith('v210Super')){el.classList.remove(cls);el.removeEventListener('animationend',done);}},false);
 }
 const stage=host.querySelector('.new-battle-middle');
 if(stage&&!stage.querySelector('.v210-super-cracks')){
  const mark=w.document.createElement('span');mark.className='v210-super-cracks';mark.setAttribute('aria-hidden','true');
  stage.append(mark);mark.addEventListener('animationend',()=>mark.remove(),{once:true});mark.addEventListener('animationcancel',()=>mark.remove(),{once:true});
 }
 return true;
}
let ticket=null;
function capture(card,dealt,fast){ticket=receipt(card,dealt)?{card,dealt,fast}:null;}
function reset(){ticket=null;}
function commit(){const data=ticket;ticket=null;if(!data)return false;w.requestAnimationFrame(()=>play(data.card,data.dealt,data.fast,w.document.querySelector('#tbRpg .new-hero-stage')));return true;}
const api=Object.freeze({receipt,play,capture,reset,commit});if(typeof module==='object'&&module.exports)module.exports=api;else w.TowerboundVisual210CombatCinema=api;
})(typeof window==='undefined'?globalThis:window);
