/* Commercial menu standard: native content markup only. No replacements of
   navigation, player data, shop prices, save state or selected screen art. */
(function(w,d){
'use strict';
const subtitles=Object.freeze({
 duels:'СОЮЗНИКИ И ЗАЯВКИ',guild:'БРАТСТВО И РАЗВИТИЕ',pass:'СЕЗОННЫЙ ПУТЬ',
 leaderboard:'ЗАЛ СЛАВЫ',endgame:'ДОЛГОСРОЧНЫЕ ИСПЫТАНИЯ',tower:'ВОСХОЖДЕНИЕ И ТРОФЕИ'
});
const L=s=>w.TowerboundLocale?.text(s)||s;
let queued=false;const match='[data-screen="profile"].tb-v2,#socPanel,.soc-window,.tb-inv-layout,.tb-inv-grid';
const heading=(label,sub)=>{
 const h=d.createElement('header');h.className='tb-aaa-inventory-title';
 const b=d.createElement('h3');b.textContent=L(label);
 const small=d.createElement('small');small.textContent=L(sub);h.append(b,small);return h;
};
function enhance(){
 queued=false;
 const profile=d.querySelector('#tbRpg .tb-v2[data-screen="profile"]');
 const bag=profile?.querySelector('.tb-inv-layout .tb-inv-items'),grid=bag?.querySelector('.tb-inv-grid');
 if(bag&&grid){
  if(!bag.querySelector(':scope>.tb-aaa-inventory-title'))bag.prepend(heading('Рюкзак','ПРЕДМЕТЫ И МАТЕРИАЛЫ'));
  const count=grid.querySelectorAll('.tb-inv-tile').length;
  // Empty slots are not manufactured; size follows the actual visible items.
  bag.dataset.aaaCompact=count<=5?'true':'false';
 }
 const panel=d.querySelector('#socPanel:not([data-tab="home"])');
 if(!panel||!Object.hasOwn(subtitles,panel.dataset.tab))return;
 const native=panel.querySelector('.soc-window>.soc-reference-heading small'),caption=L(subtitles[panel.dataset.tab]);
 if(native&&native.textContent!==caption)native.textContent=caption;
 for(const node of panel.querySelectorAll('.tbf-error,.soc-rating-state.is-error')){
  node.classList.add('tb-aaa-service-state');
 }
 for(const node of panel.querySelectorAll('.tbg-shell>.tbg-card')){
  const title=node.querySelector('h3');
  if(title&&/не удалось|ошибка|нет соединения|failed|error|offline/i.test(title.textContent))node.classList.add('tb-aaa-service-state');
 }
}
function schedule(){if(!queued){queued=true;w.requestAnimationFrame(enhance);}}
function start(){
 enhance();if(!w.MutationObserver||!d.body)return;
 const mo=new MutationObserver(records=>{
  for(const record of records){
   const el=record.target;
   // Combat renders have no matching parent or added node; never query the
   // live battle on its frequent card/actor redraws.
   if(el.nodeType===1&&el.closest?.('#socPanel,.tb-v2[data-screen="profile"]')){schedule();return;}
   for(const node of record.addedNodes)if(node.nodeType===1&&(node.matches?.(match)||node.querySelector?.(match))){schedule();return;}
  }
 });
 mo.observe(d.body,{childList:true,subtree:true});
}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',start,{once:true});else start();
w.TowerboundAAAMenus=Object.freeze({enhance});
})(window,document);
