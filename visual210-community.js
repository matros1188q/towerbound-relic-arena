/* Visual-only decorations derived from the real-rendered community DOM. */
(()=>{
 'use strict';
 if(window.TowerboundVisual210Community)return;
 let pending=null,played=0,frame=0,cleanup=0,animated=null;
 const current=()=>document.querySelector('#socPanel');
 function bannerVariant(tag){
  let h=2166136261;
  for(const c of tag.toUpperCase())h=Math.imul(h^c.codePointAt(0),16777619);
  return String(h>>>0&3);
 }
 function decorate(panel=current()){
  if(!panel)return;
  if(panel.dataset.tab==='guild'){
   for(const el of panel.querySelectorAll('.tbg-head,.tbg-hero')){
    const title=el.querySelector('h3'),tag=title?.textContent?.match(/\[([^\[\]]{1,24})\]\s*$/)?.[1];
    if(tag)el.dataset.v210Heraldry=bannerVariant(tag);
    else delete el.dataset.v210Heraldry;
   }
  }
  if(panel.dataset.tab==='leaderboard'){
   for(const li of panel.querySelectorAll('.soc-season-awards > li')){
    const rank=Number(li.textContent?.match(/#(\d+)\s*$/)?.[1]);
    if(rank>0&&rank<=10)li.dataset.v210Medal=rank<=3?String(rank):'honor';
    else delete li.dataset.v210Medal;
   }
  }
 }
 function cancel(){
  pending=null;
  if(frame)cancelAnimationFrame(frame);frame=0;
  if(cleanup)clearTimeout(cleanup);cleanup=0;
  if(animated)delete animated.dataset.v210SealOpen;animated=null;
 }
 function observeClaim(e){
  const button=e.target.closest?.('#socPanel[data-tab="pass"] button[data-eg="claim-free"],#socPanel[data-tab="pass"] button[data-eg="claim-premium"]');
  if(!button||button.disabled||button.closest('.soc-pass-reward-card')?.classList.contains('is-claimed'))return;
  const level=Number(button.dataset.level),action=button.dataset.eg,panel=current();
  if(!panel||!Number.isInteger(level)||level<5||level>50||level%5)return;
  cancel();
  pending={panel,level,action};
  frame=requestAnimationFrame(()=>{
   frame=0;
   const ticket=pending;pending=null;
   if(!ticket||current()!==ticket.panel||ticket.panel.dataset.tab!=='pass')return;
   const newButton=ticket.panel.querySelector('button[data-eg="'+ticket.action+'"][data-level="'+ticket.level+'"]');
   const card=newButton?.closest('.soc-pass-reward-card');
   // No receipt is invented: the production handler re-renders synchronously
   // after success, and the newly returned button must be disabled and claimed.
   if(!newButton?.disabled||!card?.classList.contains('is-claimed')||newButton===button)return;
   played++;
   if(document.hidden||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
   card.dataset.v210SealOpen='1';animated=card;
   cleanup=setTimeout(()=>{if(animated===card){delete card.dataset.v210SealOpen;animated=null}cleanup=0},850);
  });
 }
 document.addEventListener('click',observeClaim,true);
 window.addEventListener('towerbound-auth-change',cancel);
 window.addEventListener('pagehide',cancel);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
 const observer=new MutationObserver(records=>{
  const panel=current();
  if(!panel){if(pending||animated)cancel();return}
  // Only inspect the active community panel after an actual render.
  if(records.some(r=>r.target===panel||panel.contains(r.target)||Array.from(r.addedNodes||[]).some(n=>n===panel)))decorate(panel);
 });
 function start(){
  decorate();
  if(document.body)observer.observe(document.body,{childList:true,subtree:true});
 }
 if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
 window.TowerboundVisual210Community=Object.freeze({inspect:()=>({played,animating:!!animated?.isConnected,heraldry:current()?.querySelectorAll('[data-v210-heraldry]').length||0,medals:current()?.querySelectorAll('[data-v210-medal]').length||0})});
})();
