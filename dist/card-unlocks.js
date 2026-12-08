// Gradual card unlocking: reward cards open up as the hero climbs the tower.
// Pure logic; the UI decides which floor counts for a hero and filters reward pools.
(function(root){
 "use strict";
 function hash(text){let h=2166136261;for(const ch of String(text||"")){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)>>>0;}h^=h>>>16;h=Math.imul(h,2246822507)>>>0;h^=h>>>13;h=Math.imul(h,3266489909)>>>0;h^=h>>>16;return h>>>0;}
 // Floors at which each rarity starts appearing in rewards (several steps per rarity so the pool grows slowly).
 const STEPS=Object.freeze({common:[1],rare:[4,8,12],epic:[15,22,29],legendary:[30,50]});
 function unlockFloor(card){
  if(!card||card.type==="curse"||card.type==="status"||card.starter)return 1;
  const steps=STEPS[card.rarity]||STEPS.common;
  return steps[hash(card.id)%steps.length];
 }
 function isUnlocked(card,floor){return unlockFloor(card)<=Math.max(1,Math.floor(Number(floor)||1));}
 function newlyUnlocked(cards,fromFloor,toFloor){
  const from=Math.max(0,Math.floor(Number(fromFloor)||0)),to=Math.max(0,Math.floor(Number(toFloor)||0));
  return(cards||[]).filter(card=>{const at=unlockFloor(card);return at>from&&at<=to;});
 }
 const api={STEPS,unlockFloor,isUnlocked,newlyUnlocked};
 root.TowerboundCardUnlocks=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis);
