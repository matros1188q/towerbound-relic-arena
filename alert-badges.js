(()=>{
'use strict';
if(window.__TB_ALERTS__)return;
window.__TB_ALERTS__=true;
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)];
const pages=[];
function group(root,items){for(const [id,title,hint] of items)pages.push({root,id,title,hint});}
group('map',[
 ['map','Карта','Здесь начинается восхождение. Перед входом в Башню проверь здоровье и колоду.'],
 ['floors','Все этажи','Проверь, до какого этажа дошёл герой и где ждёт следующий босс.'],
 ['pvp','Арена','Изучи правила поединков. Начинать бой сейчас не нужно.'],
 ['rewards','Награды','Заглядывай за сундуком, когда он готов.'],
 ['boss','Дневной босс','Здесь можно проверить условия испытания до входа в бой.'],
 ['challenges','Испытания','Попробуй тактические задачи, когда освоишь карты.'],
 ['conditions','Условия забега','Здесь собраны модификаторы, задания недели и награды за достижения.']
]);
group('profile',[
 ['stats','Герой','Проверь характеристики и выбери специализацию, когда она станет доступна.'],
 ['talents','Таланты','Трать очки на узлы своей ветки. Знак ! напомнит о свободных очках.'],
 ['gear','Снаряжение','Сравни предметы и посмотри, какие слоты пустуют.'],
 ['bag','Рюкзак','Здесь лежат зелья, материалы и добыча. Коснись предмета для подробностей.'],
 ['presets','Наборы','Сохраняй комплекты снаряжения для разных задач.'],
 ['collection','Коллекция','Проверь, какие предметы уже собраны.'],
 ['relics','Реликвии','Изучи постоянные эффекты и сочетания реликвий.'],
 ['stash','Склад','Здесь можно оставить вещи на потом.'],
 ['merchant','Торговец картами','Посмотри, чем можно дополнить свою сборку.'],
 ['craft','Мастерская','Проверь материалы и стоимость улучшений.'],
 ['speedrun','Спидран','Изучи условия скоростного прохождения.'],
 ['paragon','Парагон','После 100 уровня здесь открываются дополнительные бонусы.'],
 ['skills','Колода','Собери и выбери колоду для следующего забега. В бою удерживай карту секунду, чтобы оставить её на следующий ход.'],
 ['extra','Зал героя','Здесь живут спутники и хранится история твоих соперников.'],
 ['hall-familiars','Фамильяры','Выбери спутника. Его активное умение находится в «Тактике» во время боя.'],
 ['hall-chest','Сундук спутников','Посмотри возможные награды и шансы. Открывать сундук не нужно.'],
 ['hall-nemesis','Личный враг','Здесь появится противник, которому можно отомстить.'],
 ['hall-trophies','Трофеи охоты','За победы над именными охотниками можно получить трофей.']
]);
group('progress',[
 ['dashboard','Прогресс','Следи за главами и ближайшей целью восхождения.'],
 ['calendar','Календарь','Забирай награду дня отдельно от сундука на карте.'],
 ['achievements','Достижения','Забирай награды за выполненные условия.'],
 ['mastery','Мастерство','Побеждай уникальных боссов, чтобы зарабатывать титулы.'],
 ['bosses','Архив боссов','Сравни победы в обычной и героической Башне.'],
 ['trophies','Зал трофеев','Здесь собраны победы, медали и находки.'],
 ['all','Все разделы','Здесь найдёшь бестиарий, престиж и другие возможности.'],
 ['lore','Лор','Открой тайны Башни и историю Лиры.'],
 ['diary','Дневник Лиры','Прочитай и сохрани запись, чтобы убрать отметку.'],
 ['relationships','Отношения','Посмотри, как разговоры с Лирой влияют на доверие.'],
 ['legend','Легенда Башни','Узнай, как началась история Башни.'],
 ['history','История Лиры','Проверь, какие сюжетные события уже открыты.'],
 ['shards','Осколки','В комнатах Башни можно найти фрагменты летописи.'],
 ['secret','Секретные комнаты','Здесь можно проверить шанс найти тайник.'],
 ['equipment','Открытия · вещи','Книга открытий помнит находки даже после продажи.'],
 ['cards','Открытия · карты','Сравни доступные карты с уже найденными.'],
 ['bookRelics','Открытия · реликвии','Проверь, какие реликвии встречались тебе в забегах.']
]);
group('community',[
 ['home','Сообщество','Здесь находятся друзья, гильдии и соревнования.'],
 ['duels','Друзья','Найди товарищей по игре и проверь входящие заявки.'],
 ['requests','Заявки','Здесь можно принять или отклонить приглашение в друзья.'],
 ['search','Поиск друзей','Найди других игроков. Отправлять заявку для экскурсии не нужно.'],
 ['ghosts','Призраки','Проверь, кто из друзей поделился своим призраком.'],
 ['guild','Гильдия','Вступи в гильдию, чтобы открыть рейды и общие задания.'],
 ['raid','Рейд гильдии','На попытку даётся три карты. Следующая попытка через час.'],
 ['tasks','Задания гильдии','Прими задание класса и подтверди вклад после выполнения.'],
 ['members','Состав','Здесь видны участники гильдии.'],['chat','Чат гильдии','Обсуди рейд с союзниками.'],
 ['treasury','Казна','Здесь участники пополняют общую казну.'],['buffs','Баффы','Проверь усиления гильдии.'],
 ['overview','Обзор гильдии','Здесь собраны сведения о твоей гильдии.'],
 ['pass','Пропуск','Проверь награды и прогресс пропуска.'],
 ['leaderboard','Рейтинг','Сравни результат с другими игроками.'],
 ['endgame','Эндгейм','Узнай, какие испытания ждут после восхождения.'],
 ['tower','Бесконечная башня','Здесь можно продолжить путь к новым рекордам.']
]);
group('shop',[
 ['silver','Магазин','Сравни товары за серебро. Покупки для экскурсии не нужны.'],
 ['event','Магазин событий','Прокрути до заданий дня и недели, чтобы забрать награды.'],
 ['exchange','Обмен','Проверь курс обмена ресурсов.'],
 ['diamond','VIP-магазин','Здесь товары за кристаллы. Проверь цену перед покупкой.']
]);
group('account',[['account','Опции','Настрой звук и проверь аккаунт. Путеводитель можно запустить снова.']]);
const lookup=id=>pages.find(p=>p.id===id);
const guildTabs=['raid','tasks','members','chat','treasury','buffs','overview'],friends=['requests','search','ghosts'];
const W=window,ui=()=>W.TowerboundReworkUI,prog=()=>W.TowerboundProgression;
const nav=id=>'#tbGlobalBottomNav [data-nav-tab="'+id+'"]';
let key='',state,here='',drawer,bar,focusId='',note='',jobs=[],lastPage='',stamp='',actor='',remote={},nextFetch=0,pending=false,epoch=0;
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{}}
function enter(id,level){
 if(key===id)return;
 key=id;let prev;
 try{prev=JSON.parse(localStorage.getItem(id))}catch{}
 state={seen:[],tour:false,paused:false,invite:level<=2,...prev};
 if(!state.optedIn)state.tour=false;
 if(!Array.isArray(state.seen))state.seen=[];
 focusId='';lastPage='';note='';drawer?.remove();drawer=null;stamp='';
}
function visible(el){return !!el?.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'}
function screen(ctx){
 const social=$('#socPanel .soc-window');
 if(visible(social)){
  const tab=social.dataset.socTab||'home';
  if(tab==='duels')return $('#socPanel [data-friends-tab].is-active')?.dataset.friendsTab?.replace(/^friends$/,'duels')||tab;
  if(tab==='guild'){
   const v=$('#socPanel [data-guild="tab"].is-active')?.dataset.tab;
   return v==='boss'?'raid':v||tab;
  }
  return tab;
 }
 if(visible($('.tb-shop-overlay')))return $('.tb-shop-overlay [data-shop-currency].is-active')?.dataset.shopCurrency||'silver';
 if(visible($('#tbProgressionOverlay')))return prog()?.guidePage?.()||'';
 if(ctx.activity)return ctx.activity;
 if(ctx.screen==='profile')return ctx.profile;
 if(ctx.screen!=='map')return '';
 if(visible($('.tb-tower-map-overlay')))return 'floors';
 if($('.tb-home-more[open]'))return 'conditions';
 if($('.tb-challenges[open]'))return 'challenges';
 return 'map';
}
function allowed(p){
 if(guildTabs.includes(p.id))return !!W.TowerboundGuild?.snapshot?.member;
 if(friends.includes(p.id))return !!W.TowerboundCloud?.signedIn;
 return true;
}
function click(sel){const el=$(sel);if(!el||el.disabled)return false;el.click();return true}
function reveal(el){
 if(!el)return;
 for(let a=el.parentElement;a;a=a.parentElement)if(a.tagName==='DETAILS')a.open=true;
 el.scrollIntoView({block:'center',behavior:'instant'});
}
function go(id,selector){
 const p=lookup(id),ctx=ui()?.guideContext?.();if(!p||!allowed(p)||!ctx||key!=='tb-way-v1:'+ctx.owner+':'+ctx.id)return;
 drawer?.remove();drawer=null;note='';focusId=id;
 if(visible($('.tb-tower-map-overlay')))click('#tbRpg [data-action="tower-map-close"]');
 if(!click(nav(p.root)))return;
 if(p.root==='profile'&&id!=='stats')ui().openProfileTab(id);
 if(p.root==='progress')prog()?.guideOpen?.(id);
 if(p.root==='map'){
  if(id==='floors')click('#tbRpg [data-action="tower-map-focus"]');
  if(id==='pvp')click('#tbRpg [data-action="open-pvp"]');
  if(id==='rewards'||id==='boss')click('#tbRpg [data-action="open-'+(id==='boss'?'daily-boss':'rewards')+'"]');
  if(id==='conditions'||id==='challenges'){for(const d of all('.tb-home-more,.tb-challenges'))d.open=false;const el=$(id==='conditions'?'.tb-home-more':'.tb-challenges');if(el){el.open=true;reveal(el)}}
 }
 if(id==='home'&&selector==='chat'){W.TowerboundChat?.openInbox?.();return}
 if(p.root==='community'){
  const tab=guildTabs.includes(id)?'guild':friends.includes(id)?'duels':id;
  W.TowerboundSocial?.openTab?.(tab);
  if(guildTabs.includes(id))click('#socPanel [data-guild="tab"][data-tab="'+(id==='raid'?'boss':id)+'"]');
  if(friends.includes(id))click('#socPanel [data-friends-tab="'+id+'"]');
 }
 if(p.root==='shop'&&id!=='silver')click('.tb-shop-overlay [data-shop-currency="'+id+'"]');
 const old=key;
 setTimeout(()=>{
  if(old!==key||focusId!==id)return;
  tick();
  if(selector){
   const el=$(selector);reveal(el);
   if(el&&bar&&!bar.hidden&&el.getBoundingClientRect().bottom>=bar.getBoundingClientRect().top)bar.classList.add('way-top');
  }
  if(here!==id&&!state.seen.includes(id)){note='Раздел пока недоступен. Можно перейти дальше.';paint()}
 },380);
}
function remoteUpdate(){
 const cloud=W.TowerboundCloud,uid=cloud?.session?.user?.id||'';
 const hero=ui()?.guideContext?.()?.id,identity=uid+'|'+hero;
 if(actor!==identity){actor=identity;epoch++;remote={};pending=false;nextFetch=0}
 if(!uid||!cloud.signedIn||!cloud.client||navigator.onLine===false||pending||Date.now()<nextFetch)return;
 const token=epoch;
 pending=true;nextFetch=Date.now()+60000;
 const read=async(name,args={})=>{const r=await cloud.client.rpc(name,args);if(r.error)throw r.error;return r.data};
 Promise.allSettled([read('tb_friend_requests_list').then(data=>{if(token===epoch)remote.requests=data?.incoming?.length||0}),
 (async()=>{
  if(!hero)return;const snap=await read('tb_hero_guild_snapshot',{p_character_id:hero});
  if(token!==epoch)return;
  remote.guild=snap;remote.mine=null;
  if(snap?.member&&snap.guild?.id){
   const data=await read('tb_hero_guild_class_task_status',{p_character_id:hero,p_expected_user:uid,p_expected_guild:snap.guild.id});
   if(token===epoch)remote.mine=data?.mine;
  }
 })()]).finally(()=>{if(token===epoch){pending=false;dirty()}})
}
function actions(ctx){
 const items=[],add=(id,title,selector)=>items.push({id,title,selector});
 const g=W.TowerboundCloud?.signedIn?(remote.guild??W.TowerboundGuild?.snapshot):null;
 if(ctx.chest)add('rewards','Открыть сундук','[data-action="claim-reward"]');
 if(ctx.talents)add('talents','Распределить очки талантов');
 if(ctx.branchReady)add('stats','Выбрать специализацию');
 if(ctx.achievements)add('achievements','Достижения · забрать '+ctx.achievements,'[data-tbp^="guide-ach:"]');
 if(ctx.calendar)add('calendar','Забрать награду дня','[data-tbp="calendar"]');
 if(ctx.quests)add('event','Задания · забрать '+ctx.quests,'[data-shop-chronicle-quest]:not(:disabled)');
 if(prog()?.guideUnread?.())add('diary','Прочитать дневник Лиры','[data-tbp^="read-lira-diary:"]');
 if(remote.requests)add('requests','Входящие заявки · '+remote.requests,'[data-friend-action="accept"]');
 const b=g?.boss,when=g?.my_last_attempt?Date.parse(g.my_last_attempt):0;
 if(g?.member&&b?.hp>0&&!b.killed&&!b.rewards_distributed&&Date.now()-when>=3600000)add('raid','Готова попытка рейда','[data-guild="start-raid"]');
 const m=remote.mine;
 if(g?.member&&m?.active_match&&!m.completed&&!m.locked&&m.target>0&&m.progress>=m.target)add('tasks','Подтвердить задание гильдии','[data-guild="task-claim"]');
 if(W.TowerboundChat?.unread?.()>0)add('home','Новые сообщения','chat');
 return items;
}
function inboxLink(){
 const head=$('#socPanel [data-soc-tab="home"] .cit-head');
 if(!head)return;
 let link=head.querySelector('.way-inbox');
 const unread=jobs.some(j=>j.selector==='chat');
 if(!unread){link?.remove();head.classList.remove('way-has-inbox');return}
 if(!link){
  link=document.createElement('button');link.type='button';link.className='way-inbox';
  link.textContent=W.TowerboundLocale?.getLanguage?.()==='en'?'New messages':'Новые сообщения';
  link.onclick=()=>W.TowerboundChat?.openInbox?.();
  head.insertBefore(link,head.querySelector('h2'));head.classList.add('way-has-inbox');
 }
}
function badgeTargets(){
 inboxLink();
 const marks=new Map();
 function add(sel,title){for(const node of all(sel)){if(node.disabled)continue;const list=marks.get(node)||[];list.push(title);marks.set(node,list)}}
 for(const {id,title,selector} of jobs){
  add('[data-way-launch]',title);
  const root=lookup(id).root;
  add(nav(root),title);
  if(selector==='chat')add('#socPanel .way-inbox,.tb-chat-orb',title);
  else if(selector)add(selector,title);
  if(id==='rewards')add('[data-action="open-rewards"]',title);
  if(id==='talents'||id==='stats')add('.tb-sheet-tabs [data-tab="'+id+'"]',title);
  if(id==='achievements')add(nav('map')+',.tb-home-more>summary,.tb-achievements-panel>summary,[data-achievement-claim]',title);
  if(root==='progress')add('[data-progress-tab="'+(id==='diary'?'lore':'progress')+'"],[data-progress-view="'+id+'"],[data-lore-page="'+id+'"]',title);
  if(id==='event')add('[data-shop-currency="event"]',title);
  if(id==='requests')add('[data-soc="open-friends"],button[data-place="duels"],[data-friends-tab="requests"]',title);
  if(guildTabs.includes(id))add('[data-soc="open-guild"],button[data-place="guild"],[data-guild="tab"][data-tab="'+(id==='raid'?'boss':id)+'"]',title);
 }
 for(const n of all('.tb-way-mark'))if(!marks.has(n)){
  n.classList.remove('tb-way-mark');n.querySelector(':scope>.tb-way-dot')?.remove();
 }
 for(const [n,list] of marks){
  let dot=n.querySelector(':scope>.tb-way-dot');
  if(!dot){dot=document.createElement(n.closest('#socPanel')?'em':'i');dot.className='tb-way-dot';dot.setAttribute('role','img');dot.textContent='!';n.classList.add('tb-way-mark');n.append(dot)}
  if(n.matches('#socPanel .cit-tile')){
   const en=W.TowerboundLocale?.getLanguage?.()==='en';
   const label=n.dataset.place==='duels'?(en?'Requests':'Заявки'):
    jobs.filter(j=>guildTabs.includes(j.id)).map(j=>j.id==='raid'?(en?'Raid':'Рейд'):(en?'Tasks':'Задания')).join(' · ');
   if(dot.textContent!=='! '+label)dot.textContent='! '+label;
  }
  const title=list.join(' · ');if(dot.title!==title){dot.title=title;dot.setAttribute('aria-label',title)}
 }
}
function route(){return pages.filter(allowed)}
function unseen(){return route().filter(p=>!state.seen.includes(p.id)).sort((a,b)=>Number((state.later||[]).includes(a.id))-Number((state.later||[]).includes(b.id)))}
function count(){return route().length-unseen().length+' / '+route().length}
function list(){
 drawer?.remove();drawer=document.createElement('dialog');drawer.id='tbWayList';drawer.setAttribute('aria-label','Путеводитель');
 const sections={map:'Карта',profile:'Герой',progress:'Прогресс',community:'Общение',shop:'Магазин',account:'Опции'};
 const available=route(),left=unseen(),upcoming=left[0];
 const groups=Object.entries(sections).map(([root,name])=>{
  const rows=available.filter(p=>p.root===root),done=rows.filter(p=>state.seen.includes(p.id)).length;
  return '<details'+(upcoming?.root===root?' open':'')+'><summary>'+name+'<span>'+done+' / '+rows.length+'</span></summary>'+
    rows.map(p=>'<button data-route="'+p.id+'"'+(here===p.id?' aria-current="page"':'')+'><b>'+(state.seen.includes(p.id)?'✓ ':'◇ ')+p.title+'</b><small>'+p.hint+'</small></button>').join('')+'</details>';
 }).join('');
 const caption=state.tour?'Приостановить экскурсию':!left.length?'Пройти заново':state.invite?'Начать экскурсию':'Продолжить экскурсию';
 drawer.innerHTML='<header><b>Путеводитель</b><button data-way="close" aria-label="Закрыть">×</button></header><main>'+
 '<section class="way-chapter"><small>Лира · посещено '+count()+'</small><progress max="'+available.length+'" value="'+(available.length-left.length)+'"></progress><button data-way="tour">'+caption+' ›</button></section>'+
 '<h3>Сейчас доступно</h3>'+(jobs.map((j,i)=>'<button data-job="'+i+'"><strong>!</strong> '+j.title+' ›</button>').join('')||'<p>Новых дел нет</p>')+
 '<h3>Разделы игры</h3>'+groups+'</main>';
 const entries=jobs.slice();
 drawer.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.job!=null){const j=entries[b.dataset.job];go(j.id,j.selector);return}
  if(b.dataset.route){go(b.dataset.route);return}
  if(b.dataset.way==='tour'){state.optedIn=true;state.invite=false;if(!unseen().length){state.seen=[];state.later=[];state.tour=true}else state.tour=!state.tour;state.paused=!state.tour;save();note='';stamp=''}
  drawer.close();
 };
 const dialog=drawer;dialog.onclose=()=>{dialog.remove();if(drawer===dialog)drawer=null;paint()};
 document.body.append(dialog);dialog.showModal();
}
function paint(){
 const open=state.tour&&!state.paused,rest=unseen(),next=rest[0],current=lookup(here);
 const sig=JSON.stringify([open,here,note,count(),next?.id,jobs.map(x=>x.title)]);
 if(!bar){
  bar=document.createElement('aside');bar.id='tbWay';bar.setAttribute('aria-label','Подсказки Лиры');document.body.append(bar);
  bar.onclick=e=>{
   const a=e.target.closest('button')?.dataset.way;
   if(a==='list')list();
   if(a==='later'){const p=unseen()[0];if(p){state.later=[...(state.later||[]),p.id];note='';stamp='';save();paint()}}
   if(a==='move'){bar.classList.toggle('way-top')}
   if(a==='pause'){state.invite=false;state.paused=true;state.tour=false;save();paint()}
   if(a==='next'){const p=unseen()[0];if(p)go(p.id)}
  };
 }
 const bottom=Math.max(6,Math.round(innerHeight-$('#tbGlobalBottomNav').getBoundingClientRect().top)+4)+'px';
 if(bar.style.getPropertyValue('--way-bottom')!==bottom)bar.style.setProperty('--way-bottom',bottom);
 bar.hidden=!open;
 if(open&&bar.dataset.page!==here){bar.dataset.page=here;bar.classList.remove('way-top');}
 if(sig===stamp)return;
 stamp=sig;
 bar.classList.toggle('folded',!open);
 const badge=jobs.length?' <em>!</em>':'';
 bar.innerHTML=open?'<div><button data-way="list">'+(current?.title||"Лира")+' · '+count()+badge+'</button><button data-way="move" aria-label="Переместить подсказку" title="Переместить"><svg width="20" height="22" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 7l5-5 5 5M10 2v18M5 15l5 5 5-5"/></svg></button><button data-way="pause" aria-label="Свернуть подсказки">×</button></div><p>'+(note||(next?current?.hint||'Я покажу, где находятся основные разделы.':'Все доступные разделы пройдены!'))+'</p>'+
 (note?'<button data-way="later">Отложить этот шаг</button>':'')+(next?'<button data-way="next">'+(note?'Повторить · ':'Дальше · ')+next.title+' ›</button>':'<button data-way="pause">Завершить</button>'):
 '<button data-way="list">Путеводитель'+badge+'</button>';
}
function hide(){if(bar)bar.hidden=true;if(drawer){drawer.remove();drawer=null}}
function tick(){
 if(document.hidden)return;
 const ctx=ui()?.guideContext?.();
 if(!ctx||visible($('.tb-lira-pop:not(.is-hidden)'))||visible($('#tbChatPanel'))||!visible($('#tbGlobalBottomNav'))||$('.tb-expedition-overlay,.tb-victory-overlay,.card-reward-overlay,.tb-map-event-overlay,.tb-camp-overlay,.tb-relic-acquired-overlay,dialog[open]:not(#tbWayList)')){hide();return}
 enter('tb-way-v1:'+ctx.owner+':'+ctx.id,ctx.level);
 remoteUpdate();
 here=screen(ctx);
 if(here!==lastPage){lastPage=here;note=''}
 if(lookup(here)){
  let changed=false;
  for(const id of [here,...(guildTabs.includes(here)?['guild']:[])]){
   if(!state.seen.includes(id)){state.seen.push(id);changed=true}
  }
  if(changed)save();
 }
 jobs=actions(ctx);
 for(const launch of all('[data-way-launch]')){
  const label=(state.invite&&!state.paused?'Лира · Путеводитель':'Путеводитель')+' · '+count();
  let caption=launch.querySelector('.way-label');
  if(!caption){caption=document.createElement('span');caption.className='way-label';launch.replaceChildren(caption)}
  if(caption.textContent!==label)caption.textContent=label;
 }
 badgeTargets();paint();
}
let timer;
function dirty(){clearTimeout(timer);timer=setTimeout(tick,120)}
W.addEventListener('towerbound-guild-membership',()=>{epoch++;remote.guild=null;remote.mine=null;pending=false;nextFetch=0;dirty()});
W.addEventListener('towerbound-auth-change',()=>{epoch++;remote={};pending=false;nextFetch=0;hide();dirty()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){nextFetch=0;dirty()}});
document.addEventListener('click',e=>{
 if(e.target.closest?.('[data-way-launch]')){tick();if(state)list();return}
 if(e.target.closest?.('[data-friend-action],[data-guild="task-claim"],[data-guild="start-raid"],[data-guild="join"],[data-guild="leave"]')){
  setTimeout(()=>{nextFetch=0;dirty()},2000);
 }
 dirty();
},true);
setInterval(tick,1800);dirty();
})();
