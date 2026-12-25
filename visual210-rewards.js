/* Presentation-only, accepted purchase/reward/forge receipts. No listeners on gameplay inputs. */
(function(root){
 'use strict';
 if(root.TowerboundVisual210Rewards)return;
 const doc=root.document,dir='./assets/ui/visual210/rewards/';
 const active=new Set(), settledKinds=new Set(['altar-pray','altar-defile','portal','forge-card','reforge','craft-stone']);
 const potions=Object.freeze(Object.fromEntries([
  ...[10,25,35,50].map(n=>['heal_'+n,'potion-heal-'+n+'.webp']),
  ...[10,20,50,100].map(n=>['xp_'+n,'potion-xp-'+n+'.webp']),
  ...[20,50,75,100].map(n=>['drop_'+n,'potion-drop-'+n+'.webp']),
  ['antidote','potion-antidote.webp'],['pvp_xp_potion','potion-pvp-xp.webp']
 ]));
 function potionArt(id){return Object.hasOwn(potions,String(id))?dir+potions[String(id)]:null;}
 function potionItemArt(item){
  if(!item||item.type==='equipment'||item.stats)return null;
  if(item.type==='healing_potion'){
   const percent=Number(item.healFraction)*100;
   const known=[10,25,35,50].find(n=>Math.abs(n-percent)<.0001);
   if(known)return potionArt('heal_'+known);
  }
  for(const key of [item.itemId,item.type,item.effect,item.kind,item.id]){const art=potionArt(key);if(art)return art;}
  return null;
 }
 function reduced(){return !doc||doc.hidden||root.TowerboundRework?.state?.account?.settings?.disable_particles===true||!!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;}
 function clear(){const previous=[...active];active.clear();for(const item of previous){root.clearTimeout(item.timer);item.observer?.disconnect();item.el.remove();}}
 function capture(node){if(reduced()||!node?.isConnected)return null;const b=node.getBoundingClientRect();if(!(b.width>0&&b.height>0))return null;return {x:b.x+b.width/2,y:b.y+b.height/2,anchor:node.closest?.('.tb-map-event-overlay,.tb-victory-overlay')||null};}
 function sprite(receipt,kind){
  if(reduced()||!receipt||!Number.isFinite(receipt.x)||!Number.isFinite(receipt.y)||!(['chest','insert','merge','purchase'].includes(kind)||settledKinds.has(kind)))return;
  if(active.size>=2){const item=active.values().next().value;active.delete(item);root.clearTimeout(item.timer);item.observer?.disconnect();item.el.remove();}
  const el=doc.createElement('div');el.className='tb210-rewards-fx tb210-rewards-'+kind+(kind==='chest'?' tb210-chest-reveal':'')+(receipt.anchor?.isConnected?' tb210-rewards-anchored':'');el.setAttribute('aria-hidden','true');
  const width=Number(root.innerWidth)||440,height=Number(root.innerHeight)||956;
  el.style.setProperty('--x',Math.max(60,Math.min(width-60,receipt.x))+'px');el.style.setProperty('--y',Math.max(70,Math.min(height-70,receipt.y))+'px');
  function img(file,cls){const i=doc.createElement('img');i.src=dir+file;i.alt='';i.className=cls;el.appendChild(i);}
  if(kind==='chest'){img('../world/mini-chest.webp','tb210-chest-body');img('chest-open.webp','tb210-chest-lid');}
  else if(kind==='portal')img('../world/mini-seal_portal.webp','tb210-rune-art');
  else img(settledKinds.has(kind)?'rune-craft.webp':'rune-'+kind+'.webp','tb210-rune-art');
  // Item management uses the native dialog top layer; preserve its existing
  // forge/merge feedback above the modal, rather than behind the backdrop.
  (doc.querySelector?.("dialog.tb-item-detail-overlay[open] .tb-item-detail-sheet")||doc.body).appendChild(el);const item={el,timer:null,observer:null};active.add(item);
  const finish=event=>{if(event&&event.target!==el)return;if(!active.delete(item))return;root.clearTimeout(item.timer);item.observer?.disconnect();el.remove();};
  // Result dialogs live directly under body. Observe only their removal while
  // a receipt is active; old source controls may have been destroyed by
  // the accepted mutation and are intentionally not retained by this watcher.
  const anchor=receipt.anchor;
  if(anchor?.isConnected&&typeof root.MutationObserver==='function'){
   item.observer=new root.MutationObserver(()=>{if(!anchor.isConnected||reduced())finish()});
   item.observer.observe(doc.body,{childList:true});
  }
  el.addEventListener('animationend',finish);el.addEventListener('animationcancel',finish);item.timer=root.setTimeout(finish,1450);
 }
 function chest(receipt,reward){if(reward&&Number(reward.amount)>0&&['silver','potion','materials','cosmetic','relic'].includes(String(reward.type)))sprite(receipt,'chest');}
 function expeditionChest(receipt,reward){if(reward&&(Number(reward.xp)>0||Number(reward.silver)>0||(Array.isArray(reward.loot)&&reward.loot.length>0)))sprite(receipt,'chest');}
 function settled(receipt,kind){if(settledKinds.has(kind))sprite(receipt,kind);}
 function forge(receipt,kind){if(kind==='merge'||kind==='insert')sprite(receipt,kind);}
 function purchased(receipt){sprite(receipt,'purchase');}
 doc?.addEventListener('change',()=>{if(reduced())clear()});doc?.addEventListener('visibilitychange',()=>{if(doc.hidden)clear()});root.addEventListener?.('pagehide',clear);root.matchMedia?.('(prefers-reduced-motion: reduce)')?.addEventListener?.('change',()=>{if(reduced())clear()});
 root.TowerboundVisual210Rewards={potionArt,potionItemArt,capture,chest,expeditionChest,settled,forge,purchased,clear};
})(window);
