/* #202/#203/#209: only resolver-accepted damage can drive these effects. */
(function(w){
'use strict';
const branches=['bleed','poison','execution','exorcism','healing','buffs','fire_dragon','ice_dragon','black_dragon','fists','greatsword','wand_shield','darkness','water','earth','dual_swords','sword_shield','rapier','spirits','dark_gods','nature'];
const colors=['#dd5b76','#7bc676','#b99aa7','#ffe1a1','#b0e8d2','#e7d8a6','#f88b50','#7bceef','#aa8fe6','#dfb37b','#e38d69','#9faeda','#ae83ee','#55bed9','#ada66d','#f2b38b','#82b0dd','#d4c7ed','#8dd5d0','#cb91b3','#9cd580'];
function receipt(card,dealt){const n=branches.indexOf(card?.branchId);return n<0||card.id!==branches[n]+'_x_bigaoe'||card.rarity!=='epic'||!card.exhaust||!Number.isFinite(dealt)||dealt<=0?null:{id:card.id,color:colors[n]};}
const classColors={assassin:'#e36c86',bishop:'#ffe3a2',dragonkin:'#ff9658',destroyer:'#dfac72',elemental:'#77c8ed',duelist:'#dcc6a2',shaman:'#a9d890'};
function ultimateReceipt(ultimate,classId,branch,outcome){
 if(!ultimate?.name||!classColors[classId]||!['damage','healed','block'].some(key=>Number.isFinite(outcome?.[key])&&outcome[key]>0))return null;
 const index=branches.indexOf(branch);return {name:String(ultimate.name),color:index<0?classColors[classId]:colors[index]};
}
function bossReceipt(boss,completed,original){
 if(completed!==true||boss?.type!=='boss'||boss.hp!==0||!boss.name)return null;
 const result={name:String(boss.name)},src=original?.currentSrc||original?.src;
 if(original?.isConnected&&original.naturalWidth>0&&src){const r=original.getBoundingClientRect();if([r.left,r.top,r.width,r.height].every(Number.isFinite)&&r.width>0&&r.height>0)result.art={src,left:r.left,top:r.top,width:r.width,height:r.height};}
 return result;
}
const seen=new WeakMap();let active=null,ticket=null;
function blocked(){return !w.document||w.document.hidden||w.matchMedia?.('(prefers-reduced-motion: reduce)').matches||['tbp-low-effects','tbv2199-low'].some(c=>w.document.body?.classList.contains(c))||w.TowerboundRework?.state?.account?.settings?.disable_particles===true;}
function cleanup(){if(!active)return;const {nodes,mark,text,timer}=active;active=null;clearTimeout(timer);nodes.forEach(([el,cls])=>el.classList.remove(cls));mark?.remove();text?.remove();}
function playEffect(r,fast,actor,name){
 const host=w.document?.querySelector('#tbRpg .tb-v2[data-screen="battle"]');if(!r||!host||fast||blocked()||!actor?.isConnected)return false;
 const now=performance.now();if(now-(seen.get(actor)||-Infinity)<500)return false;seen.set(actor,now);cleanup();
 const nodes=[[actor,'v210-super-actor'],[host,'v210-super-impact']];
 actor.style.setProperty('--v210-super-color',r.color);host.style.setProperty('--v210-super-color',r.color);
 nodes.forEach(([el,cls])=>el.classList.add(cls));const stage=host.querySelector('.new-battle-middle');let mark=null,text=null;
 if(stage){mark=w.document.createElement('span');mark.className='v210-super-cracks';mark.setAttribute('aria-hidden','true');stage.append(mark);
  text=w.document.createElement('span');text.className='v210-super-title';text.textContent=name||'АБСОЛЮТНОЕ УМЕНИЕ';text.setAttribute('aria-hidden','true');text.style.setProperty('--v210-super-color',r.color);stage.append(text);}
 active={nodes,mark,text,timer:setTimeout(cleanup,1000)};return true;
}
function play(card,dealt,fast,actor){return playEffect(receipt(card,dealt),fast,actor,card?.name);}
function showUltimate(ultimate,classId,branch,outcome,fast){return playEffect(ultimateReceipt(ultimate,classId,branch,outcome),fast,w.document?.querySelector('#tbRpg .new-hero-stage'),ultimate?.name);}
function showBossFinish(overlay,boss){
 if(!overlay?.isConnected||!boss?.name||blocked())return false;overlay.classList.add('v210-boss-finish');const mark=w.document.createElement('span');mark.className='v210-boss-finish-title';mark.setAttribute('aria-hidden','true');mark.textContent='ПОВЕРЖЕН · '+boss.name;overlay.append(mark);
 // The battle screen disappears as soon as the engine awards victory. Preserve
 // exactly the already decoded enemy image for a brief noninteractive collapse,
 // without delaying the reward/Continue action or retaining the old arena/HUD.
 let ghost=null;if(boss.art){const a=boss.art;ghost=w.document.createElement('img');ghost.src=a.src;ghost.alt='';ghost.setAttribute('aria-hidden','true');ghost.className='v210-terminal-boss-ghost';Object.assign(ghost.style,{left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px'});overlay.append(ghost);ghost.addEventListener('animationend',()=>ghost.remove(),{once:true});}
 const done=()=>{overlay.classList.remove('v210-boss-finish');mark.remove();ghost?.remove()};mark.addEventListener('animationend',done,{once:true});setTimeout(done,1500);return true;
}
function capture(card,dealt,fast){ticket=receipt(card,dealt)?{card,dealt,fast}:null;}
function reset(){ticket=null;}
function commit(){const data=ticket;ticket=null;if(!data||blocked())return false;const actor=w.document.querySelector('#tbRpg .new-hero-stage');if(!actor)return false;w.requestAnimationFrame(()=>{if(actor.isConnected)play(data.card,data.dealt,data.fast,actor)});return true;}
if(w.document){w.document.addEventListener('visibilitychange',()=>{if(blocked())cleanup()});w.matchMedia?.('(prefers-reduced-motion: reduce)')?.addEventListener?.('change',()=>{if(blocked())cleanup()});}
const api=Object.freeze({receipt,ultimateReceipt,bossReceipt,showUltimate,showBossFinish,play,capture,reset,commit});if(typeof module==='object'&&module.exports)module.exports=api;else w.TowerboundVisual210CombatCinema=api;
})(typeof window==='undefined'?globalThis:window);
