/* Visual210 #131–140: read-only hero/relic/set art and native item-page controls. */
(function(){
'use strict';
const classes=['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman'];
const slots=['weapon','chest','head','boots','hands','amulet','offhand','ring','belt'];
const colors={
 assassin:{bleed:'#df4b64',poison:'#6ece80',execution:'#ad839d'},bishop:{exorcism:'#ffc875',healing:'#8fe6cb',buffs:'#e9dfa5'},
 dragonkin:{fire_dragon:'#ff8a42',ice_dragon:'#73c8ff',black_dragon:'#8474d8'},destroyer:{fists:'#dc9b61',greatsword:'#c95d47',wand_shield:'#aba0ea'},
 elemental:{darkness:'#ad77ec',water:'#3ab8de',earth:'#b0c37a'},duelist:{dual_swords:'#d59781',sword_shield:'#8fafd4',rapier:'#d7c4f6'},
 shaman:{spirits:'#78c6ca',dark_gods:'#c375a5',nature:'#93d857'}
};
const classColors={assassin:'#d17d87',bishop:'#d6b77c',dragonkin:'#ef9a62',destroyer:'#c37c59',elemental:'#a491df',duelist:'#8db6ce',shaman:'#8bad81'};
const materialNames={craft_material:'core',refine_stone:'refine',chisel:'chisel',enhancement_stone:'stone',enchant_scroll:'scroll',refine_guard:'guard',safe_refine:'guard'};
const supportedEffects=['damage','health','defense','skillPower','crit','damageReduction'];
const branchId=c=>typeof c?.branch==='object'?(c.branch?.id||c.branch?.branchId):c?.branch;
function branchTheme(c){const b=branchId(c),id=c?.classId,color=colors[id]?.[b];return color?{color,asset:'medal-'+id+'-'+b+'.webp',id:b,classId:id}:null;}
function slotKey(value){if(Number.isInteger(value))return slots[value]||null;const s=({legs:'boots',boot:'boots',accessory:'amulet',shield:'offhand'})[value]||value;return slots.includes(s)?s:null;}
function setPiece(c,i){return !!(c&&i&&i.type==='equipment'&&!i.legacyEquipment&&(!i.classId||!i.class_id||i.classId===i.class_id)&&(i.classId||i.class_id)===c.classId&&slotKey(i.slot));}
function relicOwned(c,id){return typeof id==='string'&&Array.isArray(c?.relics)&&c.relics.includes(id);}
function materialAsset(type){return materialNames[type]?'material-'+materialNames[type]+'.webp':null;}
function effectKeys(set){if(!set?.complete||!Array.isArray(set.bonuses))return [];return [...new Set(set.bonuses.filter(x=>supportedEffects.includes(x?.key)&&typeof x.value==='number'&&Number.isFinite(x.value)&&x.value>0).map(x=>x.key))];}
function pageNeighbors(ids,current){const list=[...new Set((ids||[]).filter(x=>typeof x==='string'&&x.length>0))],i=list.indexOf(current);return i<0?null:{prev:list[i-1]||null,next:list[i+1]||null,index:i+1,total:list.length};}
const api={branchTheme,setPiece,relicOwned,materialAsset,effectKeys,pageNeighbors};
if(typeof module==='object'&&module.exports){module.exports=api;return;}
if(typeof window==='undefined'||window.__tbVisual210HeroRelic)return;window.__tbVisual210HeroRelic=true;
const ROOT='./assets/ui/visual210/hero/',CLASS='./assets/ui/visual210/creation/';
const root=()=>document.getElementById('tbRpg'),E=()=>window.TowerboundRework,active=()=>{const s=E()?.state;return s?.characters?.find(c=>String(c.id)===String(s.activeCharacterId))||null};
const attr=(e,k,v)=>{if(!e)return;if(v==null){if(e.hasAttribute(k))e.removeAttribute(k);return}v=String(v);if(e.getAttribute(k)!==v)e.setAttribute(k,v)};
const prop=(e,k,v)=>{if(e&&e.style.getPropertyValue(k)!==String(v))e.style.setProperty(k,String(v))};
const deco=(tag,cls)=>{const n=document.createElement(tag);n.className=cls;n.setAttribute('aria-hidden','true');return n};
const add=(e,cls,tag='i')=>{if(!e)return null;let n=e.querySelector(':scope > .'+cls);if(!n){n=deco(tag,cls);e.append(n)}return n};
const cssAsset=(e,key,file)=>prop(e,key,'url("'+ROOT+file+'")');
function accent(el,c){
 if(!el||!classes.includes(c?.classId))return null;
 const t=branchTheme(c);attr(el,'data-tbv2131-class',c.classId);attr(el,'data-tbv2131-branch',t?.id||null);
 prop(el,'--tbv2131-color',t?.color||classColors[c.classId]);return t;
}
function portrait(el,c){
 if(!el||!classes.includes(c?.classId))return;
 accent(el,c);attr(el,'data-tbv2133-portrait',c.classId);prop(el,'--tbv2133-backdrop','url("'+CLASS+'stage-'+c.classId+'.webp")');
}
let lastIdentity='';
function nameEmblem(el,c){
 if(!el||!classes.includes(c?.classId))return;
 const key=(el.closest('.tb-v2')?.dataset.screen||'')+':'+String(c.id)+':'+c.classId,old=el.getAttribute('data-tbv2132-emblem');
 if(old!==c.classId){
  attr(el,'data-tbv2132-emblem',c.classId);prop(el,'--tbv2132-crest','url("'+CLASS+'crest-'+c.classId+'.webp")');
  // Only genuine new selected hero/identity presentation, not repetitive
  // rerenders after unrelated button taps or currency updates.
  attr(el,'data-tbv2132-enter',lastIdentity!==key?'1':null);
 }
 lastIdentity=key;
}
function medal(el,c){
 const theme=branchTheme(c);if(!el)return;
 if(!theme){el.querySelector(':scope > .tbv2134-medal')?.remove();return}
 const n=add(el,'tbv2134-medal');attr(n,'data-tbv2134-branch',theme.id);cssAsset(n,'--tbv2134-icon',theme.asset);
 // Restrict the decorative medallion text to an actual branch label, when known.
 const entry=E()?.balance?.classes?.classes?.[theme.classId]?.branches?.find(b=>b.id===theme.id);if(entry?.name&&n.title!==entry.name)n.title=entry.name;
}
const gearLabels={'Оружие':'weapon','Броня':'chest','Нагрудник':'chest','Шлем':'head','Ботинки':'boots','Поножи':'boots','Перчатки':'hands','Ожерелье':'amulet','Амулет':'amulet','Вторая рука':'offhand','Кольцо':'ring','Пояс':'belt'};
function equippedElementItem(el,c){
 const k=slotKey(el.dataset.hsSlot)||slots[Number(el.dataset.slotIndex)]||gearLabels[String(el.getAttribute('aria-label')||'').split(':')[0].trim()];
 if(el.dataset.itemSelect)return c.gear?.find(x=>x&&String(x.id)===String(el.dataset.itemSelect))||null;
 return k?c.gear?.[slots.indexOf(k)]||null:null;
}
function equippedDecorations(scope,c){
 let set=null;try{set=E()?.getSetBonuses?.(c.id)}catch{}
 for(const el of scope.querySelectorAll('.tb-hs-slot.is-filled,.tb-sheet-slot.is-filled,.tb-paper-slot.is-filled,.tb-inv-slot.is-filled')){
  const item=equippedElementItem(el,c);if(!item)continue;
  if(setPiece(c,item)){
   attr(el,'data-tbv2138-set',set?.complete&&set?.rarity?'complete':'piece');el.querySelector(':scope > .tbv2138-clasp')?.remove();
  }
  if(item.type==='equipment'&&slotKey(item.slot)==='weapon'&&!item.legacyEquipment){
   accent(el,c);attr(el,'data-tbv2135-weapon','1');add(el,'tbv2135-trace');
  }
 }
 const rows=[...scope.querySelectorAll('.tb-equipment-set-active-bonuses>span')],effects=effectKeys(set);
 // The renderer and canonical set api share exact order; do not tag a stale
 // partial panel or fabricate an effect without the active complete set.
 if(rows.length===effects.length)rows.forEach((row,i)=>{const n=add(row,'tbv2139-effect');attr(n,'data-tbv2139-effect',effects[i]);cssAsset(n,'--tbv2139-icon','effect-'+effects[i]+'.webp')});
}
function relics(scope,c){
 for(const card of scope.querySelectorAll('.tb-relic-shop-card')){
  const id=card.querySelector('[data-relic-buy]')?.dataset.relicBuy;
  if(!card.classList.contains('is-owned')||!relicOwned(c,id))continue;
  attr(card,'data-tbv2136-active','1');const icon=card.querySelector('.tb-relic-shop-icon');if(icon)add(icon,'tbv2136-light');
 }
}
function material(el,type){
 const file=materialAsset(type);if(!el||!file)return;
 attr(el,'data-tbv2137-material',type);const n=add(el,'tbv2137-material-art','span');cssAsset(n,'--tbv2137-icon',file);
}
function materials(scope,c){
 const bag=new Map((c.bag||[]).filter(i=>i&&i.id!=null).map(i=>[String(i.id),i]));
 for(const tile of scope.querySelectorAll('.tb-inv-tile[data-item-select]')){const item=bag.get(String(tile.dataset.itemSelect));if(item?.type==='enhancement_stone'){if(tile.hasAttribute('data-tbv2137-material')){tile.removeAttribute('data-tbv2137-material');tile.querySelector(':scope > .tbv2137-material-art')?.remove();}}else if(item&&materialAsset(item.type))material(tile,item.type)}
 for(const el of scope.querySelectorAll('.tb-craft-main-card .tb-craft-material-summary .tb-craft-resource-art'))material(el,'craft_material');
 // The canonical craft screen contains exactly two resource summaries: core
 // and the explicitly rendered refinement stone panel (not a generic text parse).
 for(const el of scope.querySelectorAll('.tb-craft-rebuild .tb-system-card .tb-craft-material-summary .tb-craft-resource-art'))material(el,'refine_stone');
 for(const button of scope.querySelectorAll('.tb-craft-rebuild [data-merge]')){
  const item=bag.get(String(button.dataset.merge));if(item?.type==='enhancement_stone')material(button.closest('.tb-system-row')?.querySelector('.tb-craft-resource-art'),'enhancement_stone');
 }
}
function detailId(detail,scope){
 const button=detail.querySelector('[data-refine-item],[data-item-lock],[data-equip],[data-use],[data-merge]');
 const id=button?.dataset.refineItem||button?.dataset.itemLock||button?.dataset.equip||button?.dataset.use||button?.dataset.merge;
 return id||scope.querySelector('.tb-inv-tile.is-selected[data-item-select],.tb-inv-slot.is-selected[data-item-select]')?.dataset.itemSelect||null;
}
let lastDetail=null,pendingPage=null,committedPage=null;
function pageControls(scope,c){
 const detail=scope.querySelector('.tb-item-detail-sheet');
 if(!detail){lastDetail=null;if(pendingPage&&performance.now()>pendingPage.until)pendingPage=null;return;}
 const current=detailId(detail,scope);if(!current)return;
 const items=new Set([...(c.gear||[]),...(c.bag||[])].filter(x=>x?.id!=null).map(x=>String(x.id)));
 const targets=[...scope.querySelectorAll('.tb-paper-slot[data-item-select],.tb-equipment-choice [data-item-select],.tb-inv-slot[data-item-select],.tb-inv-tile[data-item-select]')].filter(x=>!x.disabled&&items.has(x.dataset.itemSelect)).map(x=>x.dataset.itemSelect);
 const nav=pageNeighbors(targets,String(current));if(!nav||nav.total<2)return;
 const key=String(c.id)+':'+String(current);
 const now=performance.now();
 if(pendingPage&&now>pendingPage.until)pendingPage=null;
 if(pendingPage&&pendingPage.owner===c.id&&pendingPage.to===String(current)&&pendingPage.from!==String(current)){
  // The real delegated selection succeeded. Preserve the one accepted
  // transition across the renderer's immediate scroll-restoration rerender.
  committedPage={key,direction:pendingPage.direction,until:now+350};pendingPage=null;
 }
 if(committedPage&&committedPage.key===key&&now<=committedPage.until)
  attr(detail,'data-tbv2140-turn',committedPage.direction);
 else if(committedPage&&committedPage.key!==key)committedPage=null;
 lastDetail=key;
 const content=detail.querySelector(':scope > .tb-item-detail-scroll')||detail;
 if(content.querySelector(':scope > .tbv2140-pages'))return;
 // Two ordinary buttons reuse the existing delegated data-item-select contract.
 // No routing interception, no direct state updates, no new game action.
 const controls=document.createElement('nav');controls.className='tbv2140-pages';controls.setAttribute('aria-label','Просмотр предметов');
 const btn=(to,direction,label)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=!to;b.setAttribute('aria-label',direction==='prev'?'Предыдущий предмет':'Следующий предмет');attr(b,'data-tbv2140-page',direction);if(to)b.setAttribute('data-item-select',to);return b};
 const count=document.createElement('span');count.textContent=nav.index+' / '+nav.total;count.setAttribute('aria-live','polite');
 controls.append(btn(nav.prev,'prev','‹'),count,btn(nav.next,'next','›'));
 const heading=content.querySelector(':scope > h3');if(heading)heading.after(controls);else content.append(controls);
}
let frame=0,installed=false,watcher=null;
function decorate(){
 frame=0;const host=root(),view=host?.querySelector('.tb-v2[data-screen]'),c=active(),screen=view?.dataset.screen;
 if(!view||!c||!['profile','characters','map'].includes(screen)){lastDetail=null;pendingPage=null;committedPage=null;return}
 // Only the root's real identity; no global social overlays, battle rigs or
 // bottom/top navigation controllers. Profile top resource controls unchanged.
 const identity=view.querySelector('.tb-home-topbar .tb-home-profile-copy');if(identity){accent(identity,c);nameEmblem(identity.querySelector(':scope > b'),c);medal(identity.querySelector('.tb-home-sub'),c);}
 for(const el of view.querySelectorAll('.tb-home-avatar,.tb-sheet-medal,.tb-home-hero-medallion'))portrait(el,c);
 if(screen==='characters'){
  const selected=view.querySelector('.tb-selected-hero-panel');if(selected){nameEmblem(selected.querySelector(':scope > h2'),c);accent(selected,c);medal(selected.querySelector('.tb-selected-hero-branch'),c)}
  const heroes=new Map((E()?.state?.characters||[]).map(x=>[String(x.id),x]));
  for(const slot of view.querySelectorAll('.tb-hero-slot[data-pick] .tb-hero-slot-art')){const hero=heroes.get(String(slot.closest('[data-pick]')?.dataset.pick));if(hero)portrait(slot,hero)}
 }
 if(screen!=='profile'){lastDetail=null;pendingPage=null;committedPage=null;return}
 for(const el of view.querySelectorAll('.tb-hs-class-copy>b,.tb-equipment-card-bonus header b')){accent(el,c);medal(el,c)}
 equippedDecorations(view,c);relics(view,c);materials(view,c);pageControls(view,c);
}
const queue=()=>{if(!frame)frame=requestAnimationFrame(decorate)};
function init(){
 if(installed)return;const host=root();
 if(!host){if(document.body&&!watcher){watcher=new MutationObserver(init);watcher.observe(document.body,{childList:true,subtree:true})}return}
 installed=true;watcher?.disconnect();watcher=null;
 // One root-local, child-only observer. Own writes are idempotent, allowing
 // at most one extra batch; background battle frames are ignored.
 new MutationObserver(records=>{if(records.some(r=>!r.target?.closest?.('.new-battle-wrap,.tb-combat-log')))queue()}).observe(host,{childList:true,subtree:true,attributes:true,attributeFilter:['data-screen']});
 host.addEventListener('click',e=>{const btn=e.target instanceof Element?e.target.closest('button[data-tbv2140-page][data-item-select]'):null;if(!btn||btn.disabled)return;const c=active();if(!c)return;const detail=btn.closest(".tb-item-detail-sheet"),view=btn.closest(".tb-v2");const from=detail&&view?detailId(detail,view):null;if(!from||String(from)===btn.dataset.itemSelect)return;pendingPage={owner:c.id,from:String(from),to:btn.dataset.itemSelect,direction:btn.dataset.tbv2140Page,until:performance.now()+750};queue()},{capture:true,passive:true});
 decorate();
}
if(document.body)init();else document.addEventListener('DOMContentLoaded',init,{once:true});
})();
