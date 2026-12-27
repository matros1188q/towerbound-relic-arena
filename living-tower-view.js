/* Living Tower route UI. Every selectable choice is supplied by the expedition API. */
(function(root){
"use strict";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const artBase="assets/ui/asset-polish/events/";
const typeArt={start:"assets/ui/sections/profile-crystal-corridor.jpg",passage:"assets/gothic/rooms/quiet-passage.webp",battle:artBase+"trial.webp",elite:"assets/characters/enemies/cursed-knight.png",boss:"assets/gothic/finale/floor-boss-emblem.webp",treasure:"assets/gothic/rooms/treasure.webp",cache:"assets/gothic/rooms/cache.webp",rest:"assets/ui/encampment/rest.webp",merchant:artBase+"merchant.webp"};
const eventArt={healing:artBase+"spring.webp",trap:artBase+"trap.webp",seal_portal:"assets/gothic/rooms/seal-portal.webp",destroy_portal:"assets/gothic/rooms/destroy-portal.webp"};
const storyBase="assets/gothic/stories/";
const adventureArt={"burden-delivery":storyBase+"burden.webp",burden:storyBase+"burden.webp",debt:storyBase+"debt.webp",guide:storyBase+"guide.webp",hunt:storyBase+"hunt.webp",cursed:artBase+"treasure.webp",blacksmith:storyBase+"blacksmith.webp",riddle:storyBase+"riddle.webp",lore:storyBase+"lore.webp",class:artBase+"altar.webp",lira:storyBase+"pact.webp",rival:storyBase+"rival.webp"};

const title={start:"Вход",passage:"Тихий проход",battle:"Сражение",elite:"Элитный страж",boss:"Финальные врата",treasure:"Клад",cache:"Тайник",rest:"Привал",merchant:"Торговец"};
const descriptions={passage:"Без боя и добычи",battle:"Бой с противником Башни",elite:"Более опасный бой",boss:"Заверши этаж в бою",treasure:"Открыть клад или уйти",cache:"Забрать припасы или уйти",rest:"Лечение или улучшение карты",merchant:"Торговая встреча",event:"Решение с последствиями"};
function label(n){return n?.livingVictory?"Скрытый тайник":n?.livingEvolution?n.livingEvolutionLabel||"Новая дверь":n?.secretFloor?"Тайный зал":n?.type==="event"?String(n.label||"Событие").replace(/ отражения$/,""):title[n?.type]||"Неизвестный путь";}
function stepIcon(n){
 const key=({battle:"battle",elite:"elite",boss:"gate",treasure:"treasure",cache:"cache",rest:"rest",merchant:"merchant",event:"shrine"})[n?.type]||"passage";
 return '<img class="tb-route-icon" alt="" src="assets/gothic/route/'+key+'.webp">';
}
function art(n,shadow,adventure){if(adventureArt[adventure])return adventureArt[adventure];if(n?.type==="passage"&&(n.livingWorld==="reflection"||shadow&&n.livingWorld!=="real"))return "assets/gothic/rooms/mirror-passage.webp";return n?.type==="event"?eventArt[n.eventKind]||artBase+"secret.webp":typeArt[n?.type]||typeArt.passage;}
function risk(n){return n?.livingVictory?["new","НОВЫЙ ПУТЬ"]:n?.secretFloor?["new","ТАЙНЫЙ"]:n?.type==="boss"?["danger","ФИНАЛ"]:n?.risk>=4?["danger","ОПАСНО"]:n?.risk>=2?["fight","БОЙ"]:n?.risk===1?["unknown","РИСК"]:["safe","БЕЗОПАСНО"];}
function consequence(n,map,hp,maxHp){
 if(!n)return '';
 if(n.type==='event'&&n.eventKind==='trap')return 'При проверке ловушки: −'+Math.min(Math.max(0,Number(hp)-1),Math.max(1,Math.round(Number(maxHp)*.1)))+' ОЗ';
 if(n.type==='event'&&n.eventKind==='healing')return 'Источник: до +'+Math.round(Number(maxHp)*.2)+' ОЗ';
 if(n.type==='merchant')return 'Лечение: от '+Math.max(35,Math.round(35+Number(map.stage)*2))+' серебра';
 if(n.type==='rest')return 'Можно восстановить до '+Math.round(Number(maxHp)*.2)+' ОЗ';
 if(n.livingVictory||n.livingAdventure&&n.type==='cache')return 'Гарантия: 6 ядер + увеличенное серебро';
 if(n.routeId==='swift')return 'Без опыта по пути; часть опыта в финале';
 if(['battle','elite','boss'].includes(n.type))return 'Бой · возможна потеря ОЗ';
 if(n.type==='event'&&n.eventKind==='destroy_portal')return 'Разрушение: элитный бой; можно пропустить';
 return '';
}
function render({map,current,choices,selected,portrait,background,location,route,goal,detail,intelligence,trials,special,canSwitch,bossName,hp,maxHp,panel=""}){
 const shadow=map.living?.world==="reflection",fork=map.living?.victoryFork;
 const chapter=root.TowerboundLivingChapters?.chapter?.(map.stage),rhythm=map.chapterRhythm;
 const last=map.living?.path||["start"],visited=route.filter(n=>n.id!=="start"&&n.id!=="boss"&&n.status==="cleared").length;
 const count=map.nodes.filter(n=>!n.livingWorld&&!n.secretFloor).length;
 const discovered=new Set((map.discovered||[]).map(id=>String(id).replace(/^mirror-/,"")));
 const open=map.nodes.filter(n=>!n.livingWorld&&!n.secretFloor&&discovered.has(n.id)).length;
 const progress=Math.max(0,Math.min(100,Math.round(open/Math.max(1,count)*100)));
 const active=selected||null,mark=fork&&current?.id===fork.nodeId&&current?.status==="cleared";
 const sceneTitle=mark?"Башня перестроилась":shadow?(location+" · отражение"):rhythm?.label||location;
 const goalName=fork?.goalId?root.TowerboundLivingCombatRules?.GOALS?.[fork.goalId]?.label:null;
 const info=mark?(goalName?"Цель «"+goalName+"» выполнена. ":"Победа за "+fork.rounds+" раунда. ")+"Открылась скрытая ветка вместо следующего участка.":shadow?(trials?.adventures?.realmLocked?"Оковы отражения удерживают героя. Заверши две комнаты, чтобы вернуться в явь.":"В отражении другие испытания. Можно вернуться в явь до выбора комнаты."):rhythm?.description||"Выбери путь. Решения в комнатах и быстрые победы могут менять маршрут.";
 const worldLabel=mark?"ОТКРЫТ НОВЫЙ ПУТЬ":shadow?"ДРУГОЙ МИР":current?.status==="current"?"СОБЫТИЕ В ПРОЦЕССЕ":"ЭТАЖ "+map.stage;
 const intel=intelligence?.enabled?intelligence:null,scout=intel?.choices?.find(entry=>entry.id===active?.id),openBranch=intel?.branch;
 const memory=intel?.profile?.memory,remembered=openBranch?.reason?.startsWith("memory-")?memory:null;
 // Chapter/route notices are derived from the exact current graph and receipt,
 // never inferred from previewed room cards or imaginary rewards.
 const theme=chapter?' data-lt-chapter="'+Number(chapter.id)+'"':'';
 const chapterContract=chapter&&Number(map.stage)>10?'<section class="tb-lt-chapter-contract" aria-label="Закон главы"><span>ГЛАВА '+Number(chapter.id)+' / 5</span><b>'+esc(chapter.environment.label)+'</b><small>'+esc(chapter.environment.description)+' · обычные бои, '+esc(chapter.environment.terrainLabel)+'</small></section>':'';
 const rhythmPanel=rhythm?'<span class="tb-lt-rhythm" aria-label="Ритм этажа">'+esc((shadow||mark)?"ИСПЫТАНИЕ · "+rhythm.label:"ИСПЫТАНИЕ ЭТАЖА · "+location)+'</span>':'';
 const memoryPanel=remembered?'<section class="tb-lt-memory" aria-label="Память Башни"><small>БАШНЯ ПОМНИТ · ЭТАЖ '+Number(remembered.floor)+'</small><b>'+esc(remembered.label)+'</b><p>'+esc(remembered.description)+'</p></section>':'';

 const path=route.slice(active?-3:-4).map((n,i,a)=>'<span class="tb-lt-step '+(i===a.length-1?"current":"done")+'"><strong>'+stepIcon(n)+(i===a.length-1?"":"<sup>✓</sup>")+'</strong><small>'+esc(label(n))+'</small></span>').join('<i class="tb-lt-link"></i>');
 const C=root.TowerboundLivingCombatRules;
 const cards=choices.map((n,index)=>{const routeName=n.type==="passage"&&choices.filter(x=>x.type==="passage").length>1?(n.routeLabel||"Проход")+" · "+(index+1):label(n);const [cls,txt]=risk(n);const price=consequence(n,map,hp,maxHp);const oathWarning=trials?.oath&&C?.oathReachable?.(map,n)===false;return '<button type="button" class="tb-lt-card '+(n.id===active?.id?"selected":"")+'" data-living-choice="'+esc(n.id)+'" aria-pressed="'+(n.id===active?.id)+'" aria-label="'+esc(routeName+", "+txt+(price?", "+price:""))+'"><span class="tb-lt-card-image '+(n.type==="elite"?"elite-art":n.type==="boss"?"boss-art":"")+'"><img src="'+esc(art(n,shadow,trials?.adventures?.previews?.find(x=>x.nodeId===n.id)?.kind))+'" alt="" decoding="async"><i class="tb-lt-risk '+cls+'">'+txt+'</i></span><b>'+esc(routeName)+'</b><small>'+esc(n.livingVictory?"Дополнительная добыча":n.livingEvolution?n.label.split(" · ").at(-1):n.type==="event"?descriptions.event:n.type==="boss"&&trials?.ritual?"Бой или ритуал двух рун":descriptions[n.type]||"Исследовать комнату")+'</small>'+(price?'<small class="tb-lt-choice-price">'+esc(price)+'</small>':'')+(oathWarning?'<small class="tb-lt-choice-warning">Клятва сорвётся</small>':'')+'<em>'+(n.id===active?.id?"◆ ВЫБРАНО":n.livingEvolution?"ОТКРЫТАЯ ДВЕРЬ":n.livingWorld==="reflection"?"ОТРАЖЕНИЕ":esc(n.routeLabel||"К ВРАТАМ"))+'</em></button>';}).join("");
 const routeWarning=active&&trials?.oath&&C?.oathReachable?.(map,active)===false?'На этом пути недостаточно боёв для клятвы.':'';
 const health=Number.isFinite(Number(hp))&&Number(maxHp)>0?'<span class="tb-lt-health" aria-label="Текущее здоровье">♥ '+Math.floor(hp)+' / '+Math.floor(maxHp)+' ОЗ</span>':'';
 const labelAction=active?active.type==="battle"||active.type==="elite"||active.type==="boss"?"В БОЙ · "+label(active):"ВОЙТИ · "+label(active):"ЗАВЕРШИ ТЕКУЩЕЕ СОБЫТИЕ";
 const head='<header class="tb-lt-head"><button class="tb-lt-back" type="button" data-action="expedition-back" aria-label="Вернуться к этажам">‹</button><img class="tb-lt-avatar" src="'+esc(portrait)+'" alt=""><div class="tb-lt-brand"><small>TOWERBOUND</small><b>Живая башня</b></div><div class="tb-lt-floor"><small>ЭТАЖ</small><b>'+Number(map.stage)+'</b></div></header>';
 const meta='<h2 class="tb-lt-chapter">'+esc(map.biome?.label||"Башня")+'</h2><div class="tb-lt-meta"><span>Открыто '+open+'/'+count+' событий</span><progress value="'+progress+'" max="100" aria-label="Открытая часть этажа"></progress><span>Пройдено '+visited+'</span>'+health+'</div>';
 const worlds='<div class="tb-lt-worlds" aria-label="Измерение"><button data-living-world="real" type="button" aria-pressed="'+!shadow+'" '+(!canSwitch||!shadow||trials?.adventures?.realmLocked?"disabled":"")+' class="'+(!shadow?"on":"")+'"><img src="assets/gothic/intel/'+(trials?.adventures?.realmLocked?"realm-locked":"real")+'.webp" alt="">ЯВЬ</button><button data-living-world="reflection" type="button" aria-pressed="'+shadow+'" '+(!canSwitch||shadow?"disabled":"")+' class="'+(shadow?"on":"")+'"><img src="assets/gothic/intel/reflection.webp" alt="">ОТРАЖЕНИЕ</button></div>';
 const routeHtml='<section class="tb-lt-route"><small>ТВОЙ ПУТЬ НА ЭТАЖЕ</small><div>'+path+(active&&active.type!=="boss"?'<i class="tb-lt-link"></i><span class="tb-lt-step planned"><strong>'+stepIcon(active)+'</strong><small>'+esc(label(active))+'</small></span>':"")+'<i class="tb-lt-link"></i><span class="tb-lt-step future"><strong>'+stepIcon({type:"boss"})+'</strong><small>'+esc(bossName||"Врата")+'</small></span></div></section>';
 const intelHtml=(intel?'<section class="tb-lt-intelligence" aria-label="Разведка и руны"><div class="tb-lt-intel-chips"><span title="Руна каждого мира приобретается за реально пройденное испытание">РУНЫ <b>'+((intel.runes?.real)?"◆":"◇")+' '+((intel.runes?.reflection)?"◆":"◇")+' '+Number(intel.runeCount)+'/2</b></span><span title="Давление растёт только после пройденных комнат отражения">ДАВЛЕНИЕ <b>'+Number(intel.pressure)+'/3</b></span>'+(intel.profile?.style==="safe"?'<span title="Башня запомнила безопасный стиль маршрута">ПАМЯТЬ <b>Бережный путь</b></span>':'')+'</div>'+
 (openBranch?'<div class="tb-lt-intel-unlock"><b>'+esc(openBranch.label)+'</b> · '+esc(openBranch.available?"Новая дверь доступна":openBranch.requiredWorld==="reflection"?"Перейди в отражение":"Вернись в явь")+'</div>':"")+
 (scout?'<p><b>Разведка:</b> '+esc(scout.riskLabel)+' · '+esc(scout.prediction)+(scout.evolutionDescription?' '+esc(scout.evolutionDescription):'')+'</p>':"")+'</section>':"");
 const trialHtml=(trials?'<section class="tb-lt-trials" aria-label="Клятва и последствия">'+
 (trials.oath?'<div class="tb-lt-oath-status"><b>КЛЯТВА '+(trials.oath.failed?"НЕ ВЫПОЛНЕНА":trials.oath.fights>=2&&(trials.oath.id!=="guard_master"||trials.oath.fullBlocks>=2)?"✓ УСЛОВИЕ НАБРАНО":"АКТИВНА")+'</b><span>'+esc(root.TowerboundLivingCombatRules?.OATHS?.[trials.oath.id]?.label||"Испытание")+' · '+(trials.oath.fights>=2?"✓ 2 боя":Math.min(2,Number(trials.oath.fights))+"/2 боёв")+(trials.oath.id==="guard_master"?" · блок "+Math.min(2,Number(trials.oath.fullBlocks))+"/2":"")+(trials.oath.failureReason?' · '+esc(trials.oath.failureReason):'')+'</span></div>':trials.options?.length?'<div class="tb-lt-oath-title"><b>ДОБРОВОЛЬНАЯ КЛЯТВА</b><small>Первое прохождение · тайник за выполнение</small></div><div class="tb-lt-oath-options">'+trials.options.map(o=>'<button type="button" data-living-oath="'+esc(o.id)+'" title="'+esc(o.description)+'"><b>'+esc(o.label)+'</b><small>'+esc(o.description)+'</small></button>').join("")+'</div>':"")+
 (trials.ritual?'<div class="tb-lt-ritual"><b>РИТУАЛ ДВУХ РУН</b><p>Завершить этаж без боя: −'+Number(trials.ritual.healthCost)+' ОЗ, один тайник вместо добычи врага.</p><button type="button" class="tb-event-choice" data-living-ritual>Снять печать · −'+Number(trials.ritual.healthCost)+' ОЗ</button></div>':"")+
 (trials.story?'<section class="tb-lt-story" aria-label="Сюжетная цепочка"><div class="tb-lt-story-art"><img src="'+esc(trials.story.art)+'" alt="" decoding="async"><div><small>СЮЖЕТНАЯ ЦЕПОЧКА · '+Number(trials.story.start)+'–'+Number(trials.story.end)+'</small><b>'+esc(trials.story.title)+'</b></div></div><div class="tb-lt-story-body"><div class="tb-lt-story-progress"><b>'+Number(trials.story.progress)+' / 7 печатей</b><span>'+esc(trials.story.path||'Выбор пути')+'</span></div><div class="tb-lt-story-seals" aria-hidden="true">'+Array.from({length:7},(_,i)=>'<i class="'+(i<Number(trials.story.progress)?'is-cleared':i===Number(trials.story.progress)?'is-next':'')+'"></i>').join("")+'</div><p>'+esc(trials.story.description)+'</p>'+trials.story.options.map(o=>'<button type="button" class="tb-event-choice" data-living-story="'+esc(o.id)+'">'+esc(o.label)+'</button>').join("")+'</div></section>':"")+

 ((trials.adventures?.notices||[]).map(n=>'<p class="tb-lt-adventure-notice">✦ '+esc(n)+'</p>').join(""))+
 (trials.adventures?.previews?.find(n=>n.nodeId===active?.id)?'<p class="tb-lt-adventure-notice">В комнате: '+esc(trials.adventures.previews.find(n=>n.nodeId===active.id).title)+'</p>':"")+
 '</section>':"");
 const footer='<footer class="tb-lt-footer"><button class="tb-lt-enter" type="button" '+(active?'data-expedition-node="'+esc(active.id)+'"':"disabled")+'>'+esc(labelAction)+' <span>›</span></button><small>'+esc(routeWarning||'Выбор необратим после входа в комнату')+'</small></footer>';
 const sceneNode=active||current,roomArt=art(sceneNode,shadow,trials?.adventures?.previews?.find(n=>n.nodeId===sceneNode?.id)?.kind),roomType=sceneNode?.type||"start";
 const [riskClass,riskText]=risk(sceneNode);
 const roomTitle=active?label(active):sceneTitle,roomDetail=active?[(active.routeLabel||""),consequence(active,map,hp,maxHp)||descriptions[active.type]||"Исследовать комнату"].filter(Boolean).join(" · "):info;
 const scene='<section class="tb-lt-scene"><img class="tb-lt-bg" src="'+esc(background)+'" alt=""><div class="tb-lt-scene-wash"></div><img class="tb-lt-scene-room" data-room-type="'+esc(roomType)+'" src="'+esc(roomArt)+'" alt="" decoding="async"><span class="tb-lt-particles" aria-hidden="true"></span><div class="tb-lt-scene-copy"><h3>'+esc(roomTitle)+'</h3><span class="tb-lt-scene-risk '+riskClass+'">'+esc(riskText)+'</span><p>'+esc(roomDetail)+'</p></div></section>';
 const shards=intel?'<div class="tb-lt-rune-summary"><span>РУНЫ <b>'+Number(intel.runeCount)+'/2</b></span><i></i><span>ДАВЛЕНИЕ <b>'+Number(intel.pressure)+'/3</b></span></div>':'<div class="tb-lt-rune-summary"><span>'+esc(worldLabel)+'</span></div>';
 const control=(name,art,label,enabled=true)=>'<button type="button" class="tb-lt-utility" data-living-panel="'+name+'" '+(enabled?'':'disabled')+'><img src="'+art+'" alt=""><b>'+label+'</b></button>';
 const utility='<nav class="tb-lt-utilities">'+control("events","assets/ui/living-reference/event.webp","Событие")+control("runes","assets/ui/living-reference/forge.webp","Рунная закалка")+control("factions","assets/ui/living-reference/alliance.webp","Союзы",!!trials?.factions)+'</nav>';
 let subpage="";
 if(panel==="events"||panel==="runes"){
  const heading=panel==="events"?"События этажа":"Рунная закалка";
  subpage='<section class="tb-lt-reference-subpage"><h2>'+heading+'</h2><div class="tb-lt-subpage-scroll">'+(special?'<button class="tb-lt-special" type="button" data-action="map-floor-event">Особое событие этажа · Открыть ›</button>':'')+chapterContract+memoryPanel+'<section class="tb-lt-intelligence"><b>'+esc(sceneTitle)+'</b>'+rhythmPanel+'<p>'+esc(info)+'</p>'+(active?'<b>'+esc(label(active))+' · '+esc(active.routeLabel||riskText)+'</b><p>'+esc(descriptions[active.type]||"Исследовать комнату")+' · '+esc(consequence(active,map,hp,maxHp))+'</p>':'')+(goal?'<p>'+esc(goal)+'</p>':'')+(detail?'<p>'+esc(detail)+'</p>':'')+'</section>'+intelHtml+trialHtml+'</div><button class="tb-lt-page-back" type="button" data-living-panel="route">К маршруту</button></section>';
 }else if(panel==="factions"||panel.startsWith("faction:")){
  const v=trials?.factions,selectedFaction=panel.startsWith("faction:")?panel.slice(8):null;
  let content="";
  if(v?.invalid)content=root.TowerboundFactions?.render?.(v)||"";
  else if(v?.alliance||selectedFaction){const f=v?.alliance||v?.factions?.find(x=>x.id===selectedFaction);if(f)content=(root.TowerboundFactions?.render?.(v?.alliance?v:{...v,factions:[f]})||"").replace('<details class="tb-lt-factions">','<details class="tb-lt-factions" open>');}
  else content=(v?.factions||[]).map(f=>'<button type="button" class="tb-lt-faction-link" data-living-panel="faction:'+esc(f.id)+'"><img src="assets/ui/living-reference/'+esc(f.id)+'.webp" alt=""><span><small>ФРАКЦИЯ БАШНИ</small><b>'+f.name.split(/\s+/).map(esc).join('<br>')+'</b><em>'+esc(({wardens:"Обычный маршрут.",archivists:"Отражение.",hunters:"Опасный маршрут."})[f.id]||f.description)+'</em><strong>Задания и награды ›</strong></span></button>').join("");
  subpage='<section class="tb-lt-reference-subpage tb-lt-faction-page"><h2>Союзы Башни</h2><p>Выбор постоянный для этого героя.</p><div class="tb-lt-subpage-scroll">'+content+'</div><small>Вступление при входе на этаж до 241-го включительно.</small><button class="tb-lt-page-back" type="button" data-living-panel="'+(selectedFaction&&!v?.alliance?'factions':'route')+'">'+(selectedFaction&&!v?.alliance?'К союзам':'К маршруту')+'</button></section>';
 }
 return '<section class="tb-lt-screen tb-lt-reference '+(shadow?"is-reflection":"")+(mark?" is-victory":"")+(subpage?' is-subpage':'')+'" role="dialog" aria-modal="true" aria-label="Живая башня"'+theme+' data-living-world="'+(shadow?"reflection":"real")+'">'+(subpage?head.replace('data-action="expedition-back"','data-living-panel="route"'):head)+(subpage||meta+worlds+'<div class="tb-lt-content">'+routeHtml+scene+'<p class="tb-lt-goal">'+esc(goal||detail||"")+'</p><div class="tb-lt-choices" data-choice-count="'+choices.length+'">'+cards+(choices.length?"":'<p>Заверши текущее событие, чтобы открыть дальнейший путь.</p>')+'</div>'+shards+utility+'</div>'+footer)+'</section>';
}
root.TowerboundLivingTowerView=Object.freeze({render,label,art});
})(typeof window!=="undefined"?window:globalThis);
