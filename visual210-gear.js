/* Visual210 #51–60. Read-only decorators of actual gear and accepted receipts. */
(function(){
'use strict';
const classes=['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman'];
const slots=['weapon','chest','head','legs','hands','amulet','offhand','ring','belt'];
const branchColors={
 assassin:{bleed:'#df4b64',poison:'#6ece80',execution:'#ad839d'},
 bishop:{exorcism:'#ffc875',healing:'#8fe6cb',buffs:'#e9dfa5'},
 dragonkin:{fire_dragon:'#ff8a42',ice_dragon:'#73c8ff',black_dragon:'#8474d8'},
 destroyer:{fists:'#dc9b61',greatsword:'#c95d47',wand_shield:'#aba0ea'},
 elemental:{darkness:'#ad77ec',water:'#3ab8de',earth:'#b0c37a'},
 duelist:{dual_swords:'#d59781',sword_shield:'#8fafd4',rapier:'#d7c4f6'},
 shaman:{spirits:'#78c6ca',dark_gods:'#c375a5',nature:'#93d857'}
};
const rarityNames={Обычная:'common',Редкая:'rare',Эпическая:'epic',Легендарная:'legendary',Богоподобная:'godlike'};
const rarityKey=value=>rarityNames[value]||(['common','rare','epic','legendary','godlike'].includes(value)?value:null);
const branchColor=(id,branch)=>branchColors[id]?.[branch]||null;
function refineBand(value){const n=Number(value);if(value==null||value===''||!Number.isSafeInteger(n)||n<3)return 'normal';return n<6?'cyan':n<10?'deep-blue':n<13?'purple':n<16?'soft-red':'bright-red'}
function receiptOutcome(pending,hero){
 const row=hero?.refinementHistory?.[0];
 if(!pending||!row||hero.id!==pending.hero||row===pending.prior||String(row.itemId)!==String(pending.item)||row.refineStoneCost!==1||!Number.isFinite(row.time)||!Number.isSafeInteger(row.before)||row.before<0||typeof row.success!=='boolean'||typeof row.destroyed!=='boolean')return null;
 if(row.success)return !row.destroyed&&row.after===row.before+1?'success':null;
 if(row.destroyed)return row.after===null?'destroyed':null;
 return Number.isSafeInteger(row.after)&&row.after>=0&&row.after<=row.before?'failure':null;
}
const api={refineBand,rarityKey,branchColor,receiptOutcome};
if(typeof module==='object'&&module.exports){module.exports=api;return;}
if(typeof window==='undefined'||window.__tbVisual210Gear)return;
window.__tbVisual210Gear=true;
const root=()=>document.getElementById('tbRpg'),motionOff=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
const active=()=>{const s=window.TowerboundRework?.state;return s?.characters?.find(c=>String(c.id)===String(s.activeCharacterId))||null};
const make=(tag,cls)=>{const el=document.createElement(tag);el.className=cls;el.setAttribute('aria-hidden','true');return el};
const attr=(el,k,v)=>{if(!el)return;if(v==null){if(el.hasAttribute(k))el.removeAttribute(k);return}v=String(v);if(el.getAttribute(k)!==v)el.setAttribute(k,v)};
const prop=(el,k,v)=>{if(el.style.getPropertyValue(k)!==String(v))el.style.setProperty(k,String(v))};
const idMap=c=>new Map([...(c?.gear||[]),...(c?.bag||[])].filter(x=>x?.type==='equipment'&&x.id!=null).map(x=>[String(x.id),x]));
const labels={'Оружие':'weapon','Броня':'chest','Нагрудник':'chest','Шлем':'head','Ботинки':'legs','Поножи':'legs','Перчатки':'hands','Ожерелье':'amulet','Амулет':'amulet','Вторая рука':'offhand','Кольцо':'ring','Пояс':'belt'};
function slotKey(el){
 const hs=el.dataset.hsSlot;if(slots.includes(hs))return hs;
 if(el.hasAttribute('data-slot-index'))return slots[Number(el.dataset.slotIndex)]||null;
 const label=String(el.getAttribute('aria-label')||'').split(':')[0].trim();return labels[label]||null;
}
function frame(el,item,hero){
 if(!el||!item)return;
 const rarity=rarityKey(item.rarity),raw=item.classId||item.class_id,id=({mage:'elemental',draconid:'dragonkin'})[raw]||raw,band=refineBand(item.refine);
 attr(el,'data-tbv210-rarity',rarity);attr(el,'data-tbv210-refine',band);attr(el,'data-tbv210-item-class',classes.includes(id)?id:null);
 if(!el.querySelector(':scope > .tbv210-gear-frame')){const layer=make('span','tbv210-gear-frame');layer.append(make('i','tbv210-engraving'),make('i','tbv210-refine-rim'));el.append(layer);}
}
function emptySlot(el,key){
 if(!slots.includes(key))return;
 attr(el,'data-tbv210-slot',key);
 if(!el.querySelector(':scope > .tbv210-slot-silhouette'))el.append(make('span','tbv210-slot-silhouette'));
}
function pedestal(el,hero){
 const color=branchColor(hero.classId,hero.branch);
 attr(el,'data-tbv210-doll',hero.classId);
 attr(el,'data-tbv210-branch',color?hero.branch:null);
 prop(el,'--tbv210-branch-light',color||'#b99661');
 if(!el.querySelector(':scope > .tbv210-pedestal')){
  el.prepend(make('span','tbv210-doll-halo'),make('span','tbv210-pedestal'));
 }
}
function itemFromDetail(detail,items){
 const button=detail.querySelector('[data-refine-item],[data-item-lock],[data-equip]');
 const id=button?.dataset.refineItem||button?.dataset.itemLock||button?.dataset.equip;
 return id!=null?items.get(String(id)):null;
}
function comparison(scope){
 // Source UI writes exact preview deltas in these color literals. Reflect their
 // direction only; never recalculate amounts, invent signs, or parse localized numbers.
 for(const box of scope.querySelectorAll('.tb-bag-compare-panel[data-equipment-preview] .tb-item-stats>span')){
  const value=box.querySelector('strong>span');if(!value)continue;
  const tint=value.style.color.toLowerCase().replace(/\s/g,'');
  const direction=['#a1dbad','rgb(161,219,173)'].includes(tint)?'up':['#f0a29b','rgb(240,162,155)'].includes(tint)?'down':null;
  attr(box,'data-tbv210-delta',direction);
 }
 for(const row of scope.querySelectorAll('.tb-item-stats>span:is(.is-better,.is-worse)'))attr(row,'data-tbv210-delta',row.classList.contains('is-better')?'up':'down');
}
function gems(detail,item,hero){
 const actual=Array.isArray(item.installedGems)&&item.installedGems.length?item.installedGems:Array.isArray(item.sockets)?item.sockets:[];
 for(const row of detail.querySelectorAll('.tb-installed-gem')){
  const action=row.querySelector('[data-extract-gem][data-gem-index]');if(String(action?.dataset.extractGem)!==String(item.id))continue;
  const ix=Number(action.dataset.gemIndex),gem=actual[ix];if(!gem)continue;
  const type=gem.stoneType||{},color=branchColor(type.class_id||type.classId||hero.classId,type.branch_id||type.branchId||hero.branch)||'#a9bdde';
  attr(row,'data-tbv210-gem',String(ix));prop(row,'--tbv210-gem-light',color);
  if(!row.querySelector(':scope > .tbv210-gem-facet'))row.prepend(make('i','tbv210-gem-facet'));
 }
}
let priorDetail='',raf=0,pendingEffect=null;
function spark(target,outcome){
 if(!target||motionOff())return;
 target.querySelector(':scope > .tbv210-refine-fx')?.remove();
 const fx=make('span','tbv210-refine-fx');attr(fx,'data-tbv210-refine-outcome',outcome);
 fx.append(make('i','tbv210-hot-metal'));
 for(let ix=0;ix<9;ix++){const p=make('i','tbv210-refine-spark'),angle=(ix*40+13)*Math.PI/180;prop(p,'--tbv210-spark-x',Math.round(Math.cos(angle)*(21+ix%3*10))+'px');prop(p,'--tbv210-spark-y',Math.round(Math.sin(angle)*(21+ix%3*10))+'px');prop(p,'--tbv210-spark-delay',(ix%3*22)+'ms');fx.append(p)}
 target.append(fx);setTimeout(()=>fx.remove(),720);
}
function decorate(){
 raf=0;
 const scope=root()?.querySelector('.tb-v2[data-screen="profile"]'),hero=active();
 if(!scope||!hero){priorDetail='';pendingEffect=null;return}
 // No profile dock or top-tab DOM touched: only actual dolls, slots, gear detail.
 for(const doll of scope.querySelectorAll('.tb-hs-art,.tb-sheet-art,.tb-paper-hero,.tb-inv-figure'))pedestal(doll,hero);
 const items=idMap(hero);
 for(const el of scope.querySelectorAll('.tb-hs-slot,.tb-sheet-slot,.tb-paper-slot,.tb-inv-slot')){
  const key=slotKey(el),ix=slots.indexOf(key),item=el.dataset.itemSelect?items.get(String(el.dataset.itemSelect)):ix>=0?hero.gear?.[ix]:null;
  if(item&&item.type==='equipment')frame(el,item,hero);else if(el.classList.contains('is-empty')||el.querySelector('.tb-sheet-slot-empty'))emptySlot(el,key);
 }
 for(const tile of scope.querySelectorAll('.tb-inv-tile[data-item-select]')){const item=items.get(String(tile.dataset.itemSelect));if(item)frame(tile,item,hero)}
 for(const art of scope.querySelectorAll('.tb-equipment-choice-art')){const button=art.parentElement?.querySelector('[data-item-select]'),item=items.get(String(button?.dataset.itemSelect));if(item)frame(art,item,hero)}
 const detail=scope.querySelector('.tb-item-detail-sheet'),item=detail?itemFromDetail(detail,items):null,detailKey=item?String(hero.id)+':'+String(item.id):'';
 if(item&&detail){
  const art=detail.querySelector('.tb-item-detail-art');frame(art,item,hero);gems(detail,item,hero);
  if(detailKey!==priorDetail)attr(detail,'data-tbv210-detail-reveal','1');
 }
 priorDetail=detailKey;comparison(scope);
 if(pendingEffect){
  const effect=pendingEffect;pendingEffect=null;
  if(hero.id===effect.hero){
   // Item destruction closes the detail; its committed history row is the only
   // appropriate surviving visual target. No fake replacement item.
   let target=null;
   if(effect.outcome==='destroyed')target=scope.querySelector('[data-refinement-history="global"] [data-refinement-result="destroyed"]');
   else if(item&&String(item.id)===String(effect.item)){
    const trigger=detail?.querySelector('[data-refine-item]'),art=detail?.querySelector('.tb-item-detail-art');
    // The action is often below the fold on a phone. Show the genuine heat at
    // the real clicked control (which stays reachable), not an offscreen portrait.
    const visible=el=>{const r=el?.getBoundingClientRect();return r&&r.height>0&&r.top>=0&&r.bottom<=window.innerHeight};
    target=visible(art)?art:trigger?.closest('.tb-gear-upgrade-actions>div')||trigger||art;
   }
   if(target)spark(target,effect.outcome);
  }
 }
}
const queue=()=>{if(!raf)raf=requestAnimationFrame(decorate)};
let installed=false,watcher=null;
function init(){
 if(installed)return;const host=root();
 if(!host){if(document.body&&!watcher){watcher=new MutationObserver(init);watcher.observe(document.body,{subtree:true,childList:true})}return;}
 installed=true;watcher?.disconnect();watcher=null;
 // Battle renders and transient FX often mutate this same host many times.
 // Queue only real gear/profile decoration, plus a one-shot cleanup after
 // the detail/accepted effect leaves profile. No combat work or RAF.
 new MutationObserver(()=>{if(host.querySelector('.tb-v2[data-screen="profile"]')||priorDetail||pendingEffect)queue()}).observe(host,{childList:true,subtree:true,attributes:true,attributeFilter:['data-screen','data-item-select']});
 host.addEventListener('click',event=>{
  const button=event.target instanceof Element?event.target.closest('[data-refine-item]'):null;
  if(!button||button.disabled||!host.querySelector('.tb-v2[data-screen="profile"]'))return;
  const hero=active(),item=button.dataset.refineItem;if(!hero||!item)return;
  const pending={hero:hero.id,item,prior:hero.refinementHistory?.[0]||null};
  // The production handler is synchronous, including native confirmation/roll.
  // A fresh task runs after the entire event dispatch (microtasks may run between
  // native listeners). Cancel/reject/preview therefore cannot light the effect.
  setTimeout(()=>{const now=active(),outcome=receiptOutcome(pending,now);if(!outcome)return;pendingEffect={...pending,outcome};queue()},0);
 },{capture:true,passive:true});
 decorate();
}
if(document.body)init();else document.addEventListener('DOMContentLoaded',init,{once:true});
})();
