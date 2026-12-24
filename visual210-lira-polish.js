/* Visual210 #91–100. Called from the existing real Lira show(line) boundary.
   Pure visual projection, no storage, timers, events, wrappers or game state. */
(function(w){
 'use strict';
 if(w.TowerboundVisual210Lira)return;
 const scenes=Object.freeze({
  lira_chapter_030:'red-thread',lira_chapter_040:'winter-garden',lira_chapter_050:'broken-seal',
  lira_chapter_075:'broken-seal',lira_chapter_125:'red-thread',lira_chapter_150:'closed-door',
  lira_chapter_175:'heart-seal',lira_chapter_240:'red-thread',lira_chapter_250:'threshold',lira_finale:'threshold'
 });
 const endings=Object.freeze({
  lira_ending_rewrite:'ending-rewrite',lira_ending_together:'ending-together',
  lira_ending_free:'ending-free',lira_ending_guardian:'ending-guardian'
 });
 const has=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
 const moods=Object.freeze(['smirk','laugh','annoyed','flirt']);
 const pick=(id,event,mood)=>Object.freeze({
  mood:moods.includes(mood)?mood:'smirk',
  scene:typeof id==='string'&&has(scenes,id)?scenes[id]:null,
  ending:event==='ending'&&typeof id==='string'&&has(endings,id)?endings[id]:null
 });
 function decorate(overlay,id,event,mood){
  if(!overlay?.matches?.('.tb-lira-pop')||!overlay.isConnected)return false;
  const panel=overlay.querySelector('.tb-lira-panel'),stream=overlay.querySelector('.tb-lira-conversation');if(!panel||!stream||stream.parentNode!==panel)return false;
  const projection=pick(id,event,mood),art=projection.ending||projection.scene;
  overlay.dataset.v210Lira='true';overlay.dataset.v210Mood=projection.mood;
  delete overlay.dataset.v210LiraScene;delete overlay.dataset.v210LiraEnding;
  const previous=panel.querySelector(':scope > .v210-lira-illustration');if(previous)previous.remove();
  if(!art)return true;
  // Only exact known actual line IDs, never guessed from mood, trust or history.
  if(projection.ending)overlay.dataset.v210LiraEnding=projection.ending;
  else overlay.dataset.v210LiraScene=art;
  const picture=w.document.createElement('figure');picture.className='v210-lira-illustration';picture.dataset.v210LiraArt=art;picture.setAttribute('aria-hidden','true');
  const img=w.document.createElement('img');img.alt='';img.decoding='async';img.src='./assets/ui/visual210/lira/'+art+'.webp';img.onerror=()=>picture.remove();picture.appendChild(img);panel.insertBefore(picture,stream);
  return true;
 }
 w.TowerboundVisual210Lira=Object.freeze({decorate,pick});
})(window);
