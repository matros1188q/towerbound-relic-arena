/* #112 & #120: derive only decoration from the actual rendered profile/HUD. */
(()=>{
 'use strict';
 if(window.TowerboundVisual210Ornaments)return;
 const doc=document,classes=new Set(['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman']);
 const resources=Object.freeze({'Комбо':'assassin','Ярость':'destroyer','Заряды':'duelist','Вера':'bishop','Стихия':'dragonkin','Магия':'elemental','Тотемы':'shaman'});
 const activeClass=()=>{
  const s=window.TowerboundRework?.state;
  const id=(s?.characters?.find(c=>c.id===s.activeCharacterId)||null)?.classId;
  return classes.has(id)?id:null;
 };
 function markWatermark(el){
  if(!el.closest('#tbRpg .tb-v2[data-screen="profile"] .tb-hero-sheet'))return;
  const id=activeClass();if(id)el.dataset.v210Watermark=id;else delete el.dataset.v210Watermark;
 }
 function markResource(el){
  if(!el.closest('#tbRpg .tb-v2[data-screen="battle"]'))return;
  const text=el.querySelector(':scope > span')?.textContent||'';
  const key=Object.keys(resources).find(k=>text.includes(k+':'));
  if(key)el.dataset.v210Resource=resources[key];else delete el.dataset.v210Resource;
 }
 function markEnergy(el){
  if(!el.closest('#tbRpg .tb-v2[data-screen="battle"]'))return;
  if(el.querySelector('small')?.textContent?.trim()==='ЭНЕРГИЯ')el.dataset.v210Energy='true';
  else delete el.dataset.v210Energy; // actual guild raid counts cards, not energy
 }
 const targets='.tb-hs-block,#classResourceDisplay,.tb-energy-orb,.new-hero-resource-text';
 function mark(el){
  if(el.matches('.tb-hs-block'))markWatermark(el);
  else if(el.matches('#classResourceDisplay'))markResource(el);
  else if(el.matches('.tb-energy-orb'))markEnergy(el);
  else if(el.matches('.new-hero-resource-text')&&el.closest('#tbRpg .tb-v2[data-screen="battle"]')){const id=activeClass();if(id)el.dataset.v210Resource=id;else delete el.dataset.v210Resource;}
 }
 function scan(el){
  if(el.matches?.(targets))mark(el);
  if(el.matches?.('#tbRpg,.tb-v2,.tb-hero-sheet,.tb-hs-right,.new-hero-side,.tb-battle-hero-copy,.new-energy-summary'))for(const n of el.querySelectorAll(targets))mark(n);
 }
 // One observer, no animation, no layout reads. Only new renderer roots and
 // actual resource nodes are checked; unrelated card/status effects skipped.
 const observer=new MutationObserver(records=>{
  for(const r of records)for(const n of r.addedNodes||[])if(n.nodeType===1)scan(n);
 });
 function start(){
  const r=doc.querySelector('#tbRpg');if(r)scan(r);
  if(doc.body)observer.observe(doc.body,{subtree:true,childList:true});
 }
 if(doc.body)start();else doc.addEventListener('DOMContentLoaded',start,{once:true});
 window.TowerboundVisual210Ornaments=Object.freeze({inspect:()=>({
  watermarks:doc.querySelectorAll('.tb-hs-block[data-v210-watermark]').length,
  classResource:doc.querySelector('#classResourceDisplay')?.dataset.v210Resource||null
 })});
})();
