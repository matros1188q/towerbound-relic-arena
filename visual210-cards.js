/* Battle visual receipts only. Nothing here reads or changes persisted gameplay state. */
(function(root){
 'use strict';
 if(root.TowerboundVisual210Cards)return;
 const doc=root.document, tones={assassin:'#8de2aa',bishop:'#ffdc91',dragonkin:'#ff945f',destroyer:'#e7bd91',elemental:'#96b9ff',duelist:'#f5dfa0',shaman:'#c4df87'};
 let layer=null,active=[],lastBattle=null,serial=0;
 function reduced(){return !doc||doc.hidden||!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;}
 function stage(){return doc?.querySelector('#tbRpg .tb-v2[data-screen="battle"] .new-battle-wrap');}
 function clear(){for(const item of active){root.clearTimeout(item.timer);item.el.remove();}active=[];layer?.remove();layer=null;}
 function point(el){if(!el?.isConnected)return null;const r=el.getBoundingClientRect();return r.width>0&&r.height>0?{x:r.left+r.width/2,y:r.top+r.height/2}:null;}
 // Genuine drag starts on the same card node that animations-v1.hand() scans.
 // The legacy deal WAAPI may stay pending on Safari and win over held CSS.
 // Mark only this card as dealt, and cancel only the exact known deal curve;
 // any other animations and the pointer's inline transform are untouched.
 function beginDrag(card){
  if(!card?.isConnected||!card.dataset)return;
  card.dataset.tbxDeal='1';
  const xy=value=>{const p=String(value??'').trim().split(/\s+/);return [parseFloat(p[0]),parseFloat(p[1]??'0')];};
  for(const animation of card.getAnimations?.()||[]){
   try{
    const effect=animation.effect;
    if(!effect||effect.target&&effect.target!==card)continue;
    const frames=effect.getKeyframes?.()||[];
    const match=(frame,y,opacity)=>{const t=xy(frame?.translate);return t[0]===0&&t[1]===y&&Number(frame?.opacity)===opacity;};
    if(frames.length===3&&match(frames[0],70,0)&&match(frames[1],-10,1)&&match(frames[2],0,1))animation.cancel();
   }catch(_){}
  }
 }
 function capture(node,owner,targetIndex,support){if(root.TowerboundPveCinema?.isActive()){const ticket=root.TowerboundPveCinema.capture(node,owner,targetIndex,support);return ticket?{...ticket,cine:true}:null;}
  if(reduced()||!node||!stage())return null;
  const origin=point(node),target=point(support?doc.querySelector('.new-hero-stage'):doc.querySelector('.new-enemy-item[data-target="'+Number(targetIndex)+'"]'));
  if(!origin)return null;
  return {origin,target,owner:String(owner||''),serial:++serial};
 }
 function add(kind,from,to,tone){
  if(reduced()||!stage()||!from)return;
  if(!layer?.isConnected){layer=doc.createElement('div');layer.className='tb210-card-fx-layer';layer.setAttribute('aria-hidden','true');doc.body.appendChild(layer);}
  while(active.length>=6){const item=active.shift();root.clearTimeout(item.timer);item.el.remove();}
  const el=doc.createElement('i');el.className='tb210-card-fx tb210-'+kind;el.setAttribute('aria-hidden','true');
  const offX=kind==='turn-seal'?27:kind==='card-trail'?17:14,offY=kind==='turn-seal'?27:kind==='card-trail'?4:20;
  const tx=to?.x??from.x,ty=to?.y??from.y,angle=Math.atan2(ty-from.y,tx-from.x);
  const props={'--x':from.x-offX+'px','--y':from.y-offY+'px','--to-x':tx-offX+'px','--to-y':ty-offY+'px','--tone':tone||'#edc885','--angle':angle+'rad'};
  for(const [k,v] of Object.entries(props))el.style.setProperty(k,v);
  if(kind==='turn-seal')el.textContent='✦';
  layer.appendChild(el);
  const item={el,timer:null};active.push(item);
  const finish=()=>{if(!active.includes(item))return;root.clearTimeout(item.timer);el.remove();active=active.filter(x=>x!==item);if(!active.length){layer?.remove();layer=null;}};
  // End event releases the compositor sprite promptly; timer still guarantees
  // cleanup if Safari coalesces events or the animation stylesheet is unavailable.
  el.addEventListener('animationend',finish,{once:true});
  el.addEventListener('animationcancel',finish,{once:true});
  item.timer=root.setTimeout(finish,900);
 }
 function accepted(receipt,pile,element){if(receipt?.cine){root.TowerboundPveCinema?.accepted(receipt,pile,element);return;}
  if(!receipt||!stage()||reduced())return;
  if(receipt.target)add('card-trail',receipt.origin,receipt.target,tones[receipt.owner]);
  if(pile==='discard')add('card-discard',receipt.origin,point(doc.querySelector('.tb-discard-count')),tones[receipt.owner]);
  if(pile==='exhaust')add('card-exhaust',receipt.origin,null,tones[receipt.owner]);
 }
 function captureTurn(){
  if(reduced()||!stage())return null;
  return {seal:point(doc.querySelector('#endturn')),hand:[...doc.querySelectorAll('#cardHand [data-card-play]')].map(point)};
 }
 function endTurn(receipt,piles){if(root.TowerboundPveCinema?.isActive()){root.TowerboundPveCinema.endTurn?.(receipt,piles);return;}
  if(!receipt||!stage()||reduced())return;
  add('turn-seal',receipt.seal,null,'#edba69');
  // Bounded representative effects from real pile destinations, never fabricate counts.
  const to=point(doc.querySelector('.tb-discard-count'));
  const shown=new Set();for(const {index,pile} of piles||[]){if(shown.size>=2)break;const p=receipt.hand[index];if(!p||shown.has(pile))continue;
   if(pile==='discard'){add('card-discard',p,to,'#d1b474');shown.add(pile);}
   else if(pile==='exhaust'){add('card-exhaust',p,null,'#ed9257');shown.add(pile);}
  }
 }
 function sync(battleKey,block){
  const wrap=stage();
  if(!wrap||!battleKey){clear();lastBattle=null;return;}
  if(lastBattle!==battleKey){clear();lastBattle=battleKey;}
  const orb=wrap.querySelector('.tb-energy-orb'),value=orb?.querySelector('#energyDisplay')?.textContent?.trim();
  if(orb&&value&&!wrap.classList.contains("tb-perspective-pve")){
   const m=/^(\d+)\s*\/\s*(\d+)$/.exec(value);
   if(m){const current=Number(m[1]),max=Math.min(6,Number(m[2]));let crystals=orb.querySelector('.tb210-energy-crystals');
    if(!crystals){crystals=doc.createElement('span');crystals.className='tb210-energy-crystals';crystals.setAttribute('aria-hidden','true');orb.appendChild(crystals);}
    const key=current+'/'+max;if(crystals.dataset.key!==key){crystals.dataset.key=key;crystals.replaceChildren();for(let i=0;i<max;i++){const x=doc.createElement('i');if(i<current)x.className='on';crystals.appendChild(x);}}
   }
  }
  // Actual card block, not an estimate from the shield's previous visual.
  const hp=wrap.querySelector('.new-hero-hp-text');let badge=hp?.querySelector('.tb210-card-block');
  if(hp&&Number(block)>0){if(!badge){badge=doc.createElement('span');badge.className='tb210-card-block';hp.appendChild(badge);}badge.textContent='⛨ '+Math.ceil(Number(block));badge.setAttribute('aria-label','Щит '+Math.ceil(Number(block)));}
  else badge?.remove();
 }
 doc?.addEventListener('visibilitychange',()=>{if(doc.hidden)clear();});
 root.addEventListener?.('pagehide',clear);
 root.matchMedia?.('(prefers-reduced-motion: reduce)')?.addEventListener?.('change',()=>{if(reduced())clear();});
 root.TowerboundVisual210Cards={beginDrag,capture,accepted,captureTurn,endTurn,sync,clear};
})(window);
