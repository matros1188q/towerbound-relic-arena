/* Approved TowerBound 1695 presentation. Moves real native controls; no engine,
 * save, network, or game-state access. Renders each new native view once. */
(function(){
"use strict";
const q=(root,sel)=>root?.querySelector(sel);
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
function heroRoster(root){
 const panel=q(root,'.tb-selected-hero-panel');
 if(!panel||panel.dataset.approvedRoster==='1')return;
 panel.dataset.approvedRoster='1';
 const cls=q(panel,'.tb-selected-hero-class'),branch=q(panel,'.tb-selected-hero-branch'),name=q(panel,'h2');
 if(cls&&name){
   const identity=make('div','tb-approved-roster-identity');
   panel.insertBefore(identity,name);identity.append(cls);
   if(branch){
     identity.append(branch);
     const img=q(branch,'.tb-hs-branch-badge');
     const label=img?.alt?.trim()||q(branch,'span')?.textContent?.trim();
     if(img&&label){
       const file=(img.getAttribute('src')||'').split('/').pop()?.split('.')[0]||'';
       // Only the real badge's approved icon; live name is never hard-coded.
       const compact=make('span','tb-approved-branch-chip');
       compact.dataset.branch=file;compact.setAttribute('aria-label',label);
       const icon=make('span','tb-approved-branch-icon');icon.setAttribute('aria-hidden','true');
       const source=img.getAttribute('src');
       if(source&&/^(?:\.\/)?assets\/ui\/branch-badges\/[a-z0-9_-]+\.png(?:\?[a-zA-Z0-9_=-]+)?$/.test(source))icon.style.backgroundImage='url("'+source+'")';
       compact.append(icon,make('span','tb-approved-branch-label',label));
       branch.append(compact);branch.classList.add('tb-approved-compact-branch');
     }
   }
 }
}
function home(root){
 const main=q(root,'.tb-home-reference-screen'),scene=q(main,'.tb-home-scene'),start=q(scene,'.tb-home-start-button'),stats=q(main,'.tb-home-hero-stats');
 if(!main||!scene||!start)return;
 if(stats&&stats.parentElement!==scene){
   const statsRow=q(stats,'.tb-home-stat-row'),power=q(stats,'.tb-home-power');
   if(statsRow&&power)statsRow.prepend(power);
   scene.insertBefore(stats,start);
 }
 if(!q(scene,'.tb-approved-map-heading')){
   const heading=make('div','tb-approved-map-heading');
   heading.append(make('small','',window.TowerboundLocale?.text('ЖИВАЯ БАШНЯ')||'ЖИВАЯ БАШНЯ'),make('strong','',window.TowerboundLocale?.text('На вершину')||'На вершину'));
   scene.append(heading);
 }
 // Native start button may hide its children behind baked text in old themes.
 start.classList.add('tb-approved-start-live');
 if(!q(start,'.tb-approved-start-group')){
   const nativeLabel=q(start,'b')?.textContent?.trim()||start.getAttribute('aria-label')||'В бой';
   const group=make('div','tb-approved-start-group');
   const icon=make('span','tb-approved-start-icon');icon.setAttribute('aria-hidden','true');
   const label=make('span','tb-approved-start-caption',nativeLabel);
   group.append(icon,label);for(const original of [...start.children]){original.style.setProperty('display','none','important');original.setAttribute('aria-hidden','true');}start.append(group);
 }

 const quick=q(main,'.tb-home-quick-actions'),daily=q(main,'[data-action="open-daily-boss"]');
 if(quick&&!q(quick,'[data-action="open-daily-boss"]')&&daily){
   // Move the existing delegated button, not a second game action.
   quick.append(daily);daily.classList.add('tb-approved-daily-quick');
 }
}
let deckFiltersOpen=false;
function profile(root){
 const deckMain=q(root,'.tb-dk-main'),search=q(deckMain,'.tb-dk-search-controls'),apply=q(deckMain,'.tb-dk-equip'),deckHead=q(deckMain,'.tb-dk-main-head');
 if(apply&&deckHead&&apply.parentElement!==deckMain){deckHead.after(apply);apply.classList.add('tb-approved-deck-apply');}
 
 if(deckMain&&search&&!search.closest('.tb-approved-deck-filter')){
   const wrapper=make('details','tb-approved-deck-filter'),summary=make('summary','','Поиск и фильтры карт');wrapper.append(summary);
   wrapper.open=deckFiltersOpen||!!q(search,'input')?.value;search.before(wrapper);wrapper.append(search);
   wrapper.addEventListener('toggle',()=>{deckFiltersOpen=wrapper.open;});
 }
 const gear=q(root,'.tb-equipment-screen'),heading=q(gear,'.tb-equipment-heading'),actions=q(heading,'.tb-equipment-heading-actions'),doll=q(gear,'.tb-paper-doll-grid');
 if(gear&&actions&&doll&&actions.parentElement===heading){doll.after(actions);}
 const equipmentLabel=q(heading,'small');if(equipmentLabel&&equipmentLabel.textContent!=='ЭКИПИРОВКА ГЕРОЯ')equipmentLabel.textContent='ЭКИПИРОВКА ГЕРОЯ';
 const stats=q(root,'.tb-hs-main'),dollStats=q(stats,'.tb-hs-doll');
 if(stats&&dollStats&&stats.dataset.approvedStats!=='1'){
   stats.dataset.approvedStats='1';
   for(const block of stats.querySelectorAll('.tb-hs-block')){
     const rows=[...block.querySelectorAll(':scope > .tb-hs-row')];if(!rows.length)continue;
     const grid=make('div','tb-approved-stat-grid');block.append(grid);grid.append(...rows);
   }
   const gearstrip=make('section','tb-approved-stats-gear');gearstrip.setAttribute('aria-label','Быстрый доступ к снаряжению');
   const gearTitle=make('h3','','Снаряжение');gearstrip.append(gearTitle);
   const inner=make('div','tb-approved-stats-gear-row');
   for(const node of [...dollStats.querySelectorAll('.tb-hs-slot')])inner.append(node);
   gearstrip.append(inner);stats.after(gearstrip);
   const cls=q(stats,'.tb-hs-class'),copy=q(cls,'.tb-hs-class-copy'),desc=q(copy,'p'),medal=q(copy,'.tbv2134-medal'),branch=medal?.getAttribute('title');
   if(copy&&branch){const named=make('div','tb-approved-stats-branch',branch);copy.append(named);}
   if(copy&&desc){const details=make('details','tb-approved-specialization-description');details.append(make('summary','','Описание специализации'));desc.before(details);details.append(desc);}
 }
 const slots={'Оружие':'weapon','Броня':'chest','Шлем':'head','Ботинки':'legs','Перчатки':'hands','Амулет':'amulet','Ожерелье':'amulet','Вторая рука':'offhand','Кольцо':'ring','Пояс':'belt'};
 for(const cell of root.querySelectorAll('.tb-equip-journal-cell.is-hidden:not([data-approved-slot])')){const name=q(cell,'.tb-equip-journal-copy b')?.textContent?.trim();if(slots[name])cell.dataset.approvedSlot=slots[name];}
 }
function store(overlay){
 const panel=q(overlay,'.tb-shop-panel'),cats=q(panel,'.tb-shop-cats'),tabs=q(panel,'.tb-shop-tabs'),content=q(panel,'.tb-shop-content');
 if(!panel||!cats||!tabs||!content)return;
 if(cats.previousElementSibling!==q(panel,'.tb-shop-hero')||cats.parentElement!==panel)panel.insertBefore(cats,tabs);
 const update=q(panel,'.tb-shop-update');
 if(update&&!q(update,'.tb-approved-shop-title')){
   const title=make('div','tb-approved-shop-title');
   const vip=!!q(cats,'[data-shop-currency="diamond"].is-active');
   const label=value=>window.TowerboundLocaleSocial?.text(value)??value;
   title.append(make('span','',label(vip?'ПРЕМИАЛЬНАЯ ЛАВКА':'ТОРГОВЫЙ ЗАЛ БАШНИ')),make('strong','',label(vip?'Редкости и сокровища':q(cats,'[data-shop-currency="exchange"].is-active')?'Обмен ресурсов':q(cats,'[data-shop-currency="event"].is-active')?'Магазин событий':'Подготовься к походу')));
   update.prepend(title);
 }
 const chest=q(content,'.tb-familiar-chest');
 if(chest){
   let disclosure=chest.closest('.tb-approved-familiar-disclosure');
   if(!disclosure){
     disclosure=make('details','tb-approved-familiar-disclosure');
     const summary=make('summary','tb-approved-familiar-summary'),oldImg=q(chest,'header img'),oldH=q(chest,'header h3'),oldP=q(chest,'header p');
     if(oldImg){const img=oldImg.cloneNode(false);img.alt='';summary.append(img);}
     const copy=make('div','tb-approved-familiar-copy');
     copy.append(make('b','',oldH?.textContent||'Сундук спутников'),make('small','',oldP?.textContent||'Одна случайная награда'));
     summary.append(copy,make('span','tb-approved-familiar-arrow','›'));disclosure.append(summary);
     content.prepend(disclosure);disclosure.append(chest);
   }
   if(q(chest,'[data-spin-id]'))disclosure.open=true;
 }
}
function progress(overlay){
 const panel=q(overlay,'.tbp-progress-panel'),route=q(panel,'.tbp-floor-route'),track=q(route,'.tbp-floor-track i'),current=q(route,'.tbp-chapter-progress b');
 if(!route||!track||!current)return;
 const match=current.textContent.match(/(\d+)\s*\/\s*50/);
 if(!match)return;
 // Keep the factual global progress in markup; visualize the current chapter
 // with its actual live value, exactly as the approved concept.
 const done=Math.max(0,Math.min(50,Number(match[1])));
 const pct=done*2;
 if(track.style.width!==pct+'%')track.style.width=pct+'%';
 let hint=q(route,'.tb-approved-chapter-left');
 if(!hint){hint=make('div','tb-approved-chapter-left');route.append(hint);}
 const text=done===50?'ГЛАВА ПРОЙДЕНА':'До следующей главы: '+(50-done)+' этажей';
 if(hint.textContent!==text)hint.textContent=text;
}
let pending=false;
function refresh(){
 pending=false;
 const root=document.querySelector('#tbRpg .tb-v2');
 if(root?.dataset.screen==='characters')heroRoster(root);
 if(root?.dataset.screen==='map')home(root);
 if(root?.dataset.screen==='profile')profile(root);
 document.querySelectorAll('#tbRpg .tb-shop-overlay').forEach(store);
 const progression=document.getElementById('tbProgressionOverlay');
 if(progression&&!progression.hidden)progress(progression);
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(refresh);}}
function boot(){refresh();new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
