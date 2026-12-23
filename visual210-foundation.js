/* TowerBound v210 · visual foundation 1–10. DOM presentation only. */
(()=>{
'use strict';
if(window.TowerboundVisual210Foundation)return;
const doc=document,html=doc.documentElement;
const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)');
const $=selector=>doc.querySelector(selector);
const present=el=>!!el&&!el.hidden&&!el.closest('[hidden],[aria-hidden="true"]');
const excluded='#tbGlobalBottomNav,.tb-bottom-nav,.tb-sheet-tabs,.tb-forge-dialog,.tb-character-select-shell,.tb-expedition-book,.new-battle-wrap,.tb-arena,.tb-card,.card-reward-overlay,.tb-lira-pop';
/* Explicit surfaces only. Never annotate a card, portrait, battle, bottom dock
   or the six upper hero tabs. Preserve paintings on authored hero surfaces. */
const surfaces=[
 ['bronze','.tb-equipment-heading,.tb-equipment-overview,.tb-equip-journal-head,.tb-relic-shop-head,.tb-craft-main-card,.tbp-discovery-heading,.tbp-trophy-head,.tb-account-settings,.tb-shop-group-heading,.soc-pass-track-card,.soc-rating-mine'],
 ['leather','.tb-inv-items,.tb-equip-presets-create,.tb-equip-preset-card,.tb-dk-decks,.tb-equip-journal-tier,.tb-account-auth,.soc-pass-quest,.tbp-discovery-empty'],
 ['obsidian','.tb-equipment-set-panel,.tb-relic-echoes,.tb-card-merchant-rebuild,.tb-profile-hub,.tb-dk-main,.tb-account-setting,.tb-shop-item,.tb-cosmetic-chest,.soc-season-row,.soc-endgame-note'],
 ['stone','.tb-system-card,.tb-equip-presets-current,.tbp-discovery-summary,.tbp-archive-row,.tbg-buff,.tbg-card:not(.tbg-hero):not(.tbg-join-hero):not(.tbg-boss),[data-endless-challenge]'],
 ['bronze','.tbg-head,.tbg-hero,.tbg-join-hero,.tbg-boss,.soc-rating-hero,.soc-pass-hero,.tbf-card',true]
];
const titles=[
 ['sword','blade','.tb-equipment-heading h2'],
 ['shield','blade','.tb-equipment-set-panel h3,.tb-inv-hero h3'],
 ['book','book','.tb-equip-journal-head h2,.tb-equip-journal-head h3,.tb-dk-decks h3,.tbp-archive-heading h3'],
 ['anvil','blade','.tb-craft-main-card h3,.tbp-modal:not(.tbp-meta) .tbp-content > h3'],
 ['gem','sigil','.tb-relic-shop-head h3,.tb-relic-echoes h3'],
 ['flask','sigil','.tb-shop-group-heading h3'],
 ['chest','crown','.tbp-trophy-head h3,.tbp-trophy-head h4,.tbp-discovery-heading h3'],
 ['crown','crown','.soc-rating-heading h3,.soc-endgame-note h3'],
 ['friends','sigil','.tbf-card:not(.tbf-ghost-card) .tbf-heading h3,.tbf-card:not(.tbf-ghost-card)>h3'],
 ['guild','crown','.tbg-head h3,.tbg-card-title h4'],
 ['tower','sigil','[data-endless-challenge]>h3'],
 ['seal','book','.soc-pass-hero-copy h3,.tb-profile-hub>header h3'],
 ['gear','sigil','.tb-account-settings>header h3'],
 ['ghost','sigil','.tbf-ghost-card .tbf-heading h3'],
 ['star','crown','.tb-equip-presets>header h3,.tbp-feature-card h3'],
 ['lock','sigil','.tb-account-auth>h3']
];
const primary='button[data-action="equip-best"],button[data-action="open-workshop"],button[data-shop-buy],button[data-preset-save],button[data-preset-apply],button[data-friend-action="gift"],button[data-friend-action="ghost-share"],button[data-guild="task-enroll"],button[data-guild="task-claim"],button[data-guild="start-raid"],button[data-eg="claim-free"],button[data-eg="claim-premium"],button[data-eg="challenge-start"],button[data-soc="season-publish"],button[data-tbp="buy"],.tb-account-actions button';
const secondary='button[data-action="salvage-gray"],button[data-preset-preview],button[data-friend-action="ghost-revoke"],button[data-friend-action="ghost-revoke-selected"],button[data-guild="task-refresh"],button[data-eg="challenge-abandon"],button[data-soc="season-refresh"],button[data-friend-action="ghost-refresh"]';
const empty='.tb-inv-empty,.tb-equip-presets-empty,.tb-equipment-empty,.tb-refinement-history-empty,.tb-relic-echo-empty,.tbp-discovery-empty,.tb-shop-empty,.tb-cosmetic-empty,.tbf-muted';
const marked=new WeakSet();
let lastRoute=null,pending=0,veil=null,light=null,veilTimer=0,transitions=0,installed=false;
let lastDecoratedRoot=null;
function safe(el){return !!el&&!el.closest(excluded);}
function attr(el,name,value){if(el.getAttribute(name)!==value)el.setAttribute(name,value);}
function scan(root){
 if(!root)return;
 for(const [material,selector,art] of surfaces){
  for(const panel of root.querySelectorAll(selector)){
   if(!safe(panel)||marked.has(panel))continue;
   marked.add(panel);attr(panel,'data-v210-material',material);
   if(art)attr(panel,'data-v210-art-preserve','true');
  }
 }
 for(const [icon,divider,selector] of titles){
  for(const h of root.querySelectorAll(selector)){
   if(!safe(h)||h.hasAttribute('data-v210-title'))continue;
   attr(h,'data-v210-title','true');attr(h,'data-v210-icon',icon);attr(h,'data-v210-divider',divider);
  }
 }
 for(const [kind,selector] of [['primary',primary],['secondary',secondary]]){
  for(const b of root.querySelectorAll(selector)){
   if(safe(b)&&!b.hasAttribute('data-v210-engraved'))attr(b,'data-v210-engraved',kind);
  }
 }
 for(const e of root.querySelectorAll(empty)){
  if(!safe(e)||e.hasAttribute('data-v210-empty')||e.querySelector('button,input,select,a,[role="button"]'))continue;
  if(e.matches('.tbf-muted')&&!/^(Пока|Нет|Здесь пока|Введи)/i.test((e.textContent||'').trim()))continue;
  attr(e,'data-v210-empty','true');
 }
}
function surface(){
 const r=$('#tbRpg .tb-v2'),screen=r?.dataset.screen;
 // Another artist owns these screens and all battle cinematics. No veil or
 // lighting survives entry into a battle, forge, roster or expedition.
 if(screen==='battle'||screen==='characters'||screen==='death'||r?.querySelector('.tb-forge-dialog,.tb-expedition-book,.new-battle-wrap'))return {key:'owned:'+screen,root:null,animate:false};
 const shop=$('.tb-shop-overlay');if(present(shop))return {key:'shop',root:shop,animate:true};
 const prog=$('#tbProgressionOverlay:not([hidden])');if(present(prog))return {key:'progress:'+ (prog.querySelector('[data-progress-tab][aria-selected="true"]')?.dataset.progressTab||'main'),root:prog,animate:true};
 const soc=$('#socPanel[data-tab]');if(present(soc))return {key:'community:'+soc.dataset.tab,root:soc.dataset.tab==='home'?null:soc,animate:true};
 if(screen==='profile'&&r){
  const t=(r.querySelector('.tb-sheet-subnav [aria-current="page"],.tb-sheet-subnav .is-active')||r.querySelector('.tb-sheet-tabs [aria-current="page"],.tb-sheet-tabs .is-active'))?.dataset.tab||'profile';
  return {key:'profile:'+t,root:r,animate:true};
 }
 if(screen==='map'&&r?.querySelector('.tb-activity-screen'))return {key:'activity:'+r.querySelector('.tb-activity-screen').className,root:null,animate:true};
 if(screen==='map')return {key:'home',root:null,animate:true};
 return {key:'none',root:null,animate:false};
}
function cleanVeil(){
 clearTimeout(veilTimer);veilTimer=0;veil?.remove();veil=null;
}
function removeLight(){light?.remove();light=null;}
function clearVisuals(){cleanVeil();removeLight();}
function layer(name){
 const el=doc.createElement('div');el.setAttribute(name,'true');el.setAttribute('aria-hidden','true');el.setAttribute('role','presentation');el.inert=true;return el;
}
function ensureLight(route){
 if(!route.root||doc.hidden||reduce?.matches){removeLight();return;}
 if(light?.isConnected)return;
 light=layer('data-v210-light');doc.body.appendChild(light);
}
function transition(){
 if(doc.hidden||reduce?.matches)return;
 cleanVeil();
 veil=layer('data-v210-veiling');doc.body.appendChild(veil);transitions++;
 const own=veil;
 const complete=()=>{if(veil===own)cleanVeil();};
 own.addEventListener('animationend',complete,{once:true});
 veilTimer=setTimeout(complete,560);
}
function refresh(){
 pending=0;if(!doc.body)return;
 const route=surface(),previous=lastRoute;
 if(!route.animate){clearVisuals();lastRoute=route;lastDecoratedRoot=null;return;}
 if(route.root){scan(route.root);lastDecoratedRoot=route.root;}
 else lastDecoratedRoot=null;
 ensureLight(route);
 if(previous&&previous.animate&&previous.key!==route.key)transition();
 lastRoute=route;
}
function schedule(){
 if(pending||doc.hidden)return;
 pending=requestAnimationFrame(refresh);
}
function ownLayer(node){return node?.nodeType===1&&node.matches?.('[data-v210-light],[data-v210-veiling]');}
function relevant(records){
 // Ignore our own decorative nodes and battle-only subtree mutations. One
 // RAF batches all relevant actual UI replacement/overlay updates.
 for(const r of records){
  if(r.type==='attributes'){
   if(r.target.matches?.('#socPanel,#tbProgressionOverlay,.tb-v2,[data-progress-tab]'))return true;
   continue;
  }
  if(r.target===doc.body){
   for(const n of [...r.addedNodes,...r.removedNodes]){
    if(ownLayer(n)||n.nodeType!==1)continue;
    if(n.matches?.('#tbRpg,#socPanel,#tbProgressionOverlay,.tb-shop-overlay')||n.querySelector?.('#tbRpg,#socPanel,#tbProgressionOverlay,.tb-shop-overlay'))return true;
   }
   continue;
  }
  const t=r.target;
  if(t.id==='tbRpg'||t.id==='socPanel'||t.id==='tbProgressionOverlay')return true;
  if(t.closest?.('#socPanel,#tbProgressionOverlay,.tb-shop-overlay,#tbRpg .tb-v2[data-screen="profile"]'))return true;
  // The merchant opens as a new sibling in #tbRpg, not a new real screen.
  if([...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&n.matches?.('.tb-shop-overlay,.tb-activity-screen')))return true;
 }
 return false;
}
function start(){
 if(installed||!doc.body)return;installed=true;html.classList.add('v210-foundation');
 const observer=new MutationObserver(records=>{if(relevant(records))schedule();});
 observer.observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-screen','data-tab','hidden','aria-selected']});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden){if(pending){cancelAnimationFrame(pending);pending=0;}clearVisuals();lastRoute=null;}else schedule();});
 window.addEventListener('pagehide',()=>{if(pending){cancelAnimationFrame(pending);pending=0;}clearVisuals();lastRoute=null;});
 window.addEventListener('pageshow',schedule);
 if(reduce?.addEventListener)reduce.addEventListener('change',()=>{if(reduce.matches)clearVisuals();lastRoute=null;schedule();});
 else reduce?.addListener?.(()=>{if(reduce.matches)clearVisuals();lastRoute=null;schedule();});
 schedule();
}
window.TowerboundVisual210Foundation=Object.freeze({
 inspect:()=>Object.freeze({route:lastRoute?.key||null,decorated:!!lastDecoratedRoot,transitions,veil:!!veil?.isConnected,light:!!light?.isConnected}),
 refresh:schedule
});
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
