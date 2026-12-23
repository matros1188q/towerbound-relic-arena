/* Visual210 #141–150: semantic styling only. Reuse the existing combat pulse
   callback on the existing visible hero; never create a node, canvas, timer,
   observer, event queue, wrapper or mutation of combat state. */
(function(w){
 'use strict';
 if(w.TowerboundVisual210CombatStatus)return;
 const types=Object.freeze({block:'v210-block',blessing:'v210-blessing',evade:'v210-evade',heal:'v210-heal'});
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const positive=n=>Number.isFinite(Number(n))&&Number(n)>0;
 function receipt(kind,amount){return own(types,kind)&&positive(amount)?types[kind]:null;}
 function blessing(card,amount){return !!(positive(amount)&&card?.classId==='bishop'&&card?.branchId==='buffs'&&typeof card.id==='string'&&card.id.length);}
 function heroReceipt(actor,kind,amount,pulse){
  const cls=receipt(kind,amount);
  if(!cls||!actor?.isConnected||!actor.matches?.('.new-hero-stage')||typeof pulse!=='function')return false;
  // The original native pulse already has a finite lifetime. Don't restart
  // an identical active cue for every enemy hit during one enemy queue.
  if(actor.classList?.contains('tb-combat-pulse-'+cls))return false;
  pulse(cls);return true;
 }
 w.TowerboundVisual210CombatStatus=Object.freeze({receipt,blessing,heroReceipt});
})(window);
