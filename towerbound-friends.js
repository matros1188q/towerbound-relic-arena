(()=>{'use strict';
if(window.__TB_FRIENDS_V1__)return;window.__TB_FRIENDS_V1__=true;
const $=s=>document.querySelector(s),esc=window.TowerboundUtils.escapeHTML;
const state={activeTab:'friends',friends:[],requests:{incoming:[],outgoing:[]},gifts:[],results:[],query:'',loading:false,error:'',busy:false};
const cloud=()=>window.TowerboundCloud,client=()=>cloud()?.client,toast=m=>window.TowerboundToast?window.TowerboundToast(m):alert(m);
function engine(){return window.TowerboundRework||null}
function activeCharacter(){const s=engine()?.state;return s?.characters?.find(c=>c.id===s.activeCharacterId)||s?.characters?.[0]||null}
const ghostState={owner:null,nonce:0,loading:false,error:'',friends:[],incoming:[],outgoing:[],timer:null,busy:false};
const ghostClass={assassin:'Ассасин',bishop:'Епископ',dragonkin:'Драконорождённый',destroyer:'Разрушитель',elemental:'Элементалист',duelist:'Дуэлянт',shaman:'Шаман'};
const classLabel=v=>{const k=String(v||'').trim().toLowerCase();return Object.hasOwn(ghostClass,k)?ghostClass[k]:(String(v||'').trim()||'—')};
const itemLabel=x=>{const n=String(x?.name||'').trim();if(n&&!/^[a-z0-9_.-]+$/.test(n))return n;const raw=n||String(x?.type||x?.id||'Предмет');const map={healing_potion:'Зелье лечения',mana_potion:'Зелье маны',energy_potion:'Зелье энергии',potion:'Зелье',scroll:'Свиток',material:'Материал',equipment:'Снаряжение',card:'Карта'};if(Object.hasOwn(map,raw))return map[raw];const t=raw.replace(/[_-]+/g,' ').trim();return t.charAt(0).toUpperCase()+t.slice(1)};
const ghostUser=()=>cloud()?.signedIn?cloud()?.session?.user?.id||null:null;
const ghostVisible=()=>state.activeTab==='ghosts'&&$('#socPanel')?.dataset.tab==='duels'&&!document.hidden;
function resetGhosts(){ghostState.nonce++;clearTimeout(ghostState.timer);Object.assign(ghostState,{owner:null,loading:false,error:'',friends:[],incoming:[],outgoing:[],timer:null,busy:false});}
function validGhostSummary(s){if(!s||!Object.hasOwn(ghostClass,s.class_id)||!Number.isInteger(s.level)||s.level<1||s.level>100||!Number.isInteger(s.event_floor)||s.event_floor<1||s.event_floor>250||!['defeat','victory'].includes(s.outcome)||s.outcome==='victory'&&s.event_floor!==250||typeof s.heroic!=='boolean')return null;return{class_id:s.class_id,level:s.level,event_floor:s.event_floor,outcome:s.outcome,heroic:s.heroic};}
function myGhost(){const uid=ghostUser();try{if(!uid||!cloud()?.savesReady||localStorage.getItem('tb-cloud-user-id')!==uid)return null;const c=activeCharacter();return c?validGhostSummary(engine()?.friendRunGhostSummary?.(c.id)):null;}catch(_){return null;}}
function ghostInfo(s){return ghostClass[s.class_id]+' · ур. '+s.level+' · достигнутый этаж '+s.event_floor+' · '+(s.outcome==='victory'?'Башня пройдена':'Поражение')+' · '+(s.heroic?'Героический':'Обычный');}
const ghostCurrent=(uid,nonce)=>ghostUser()===uid&&ghostState.nonce===nonce&&ghostState.owner===uid;
function liveGhostRows(rows,friends){const ids=new Set(friends.map(f=>f.user_id));return (Array.isArray(rows)?rows:[]).slice(0,100).flatMap(row=>{const s=validGhostSummary(row),expiry=Date.parse(row?.expires_at);return s&&ids.has(row.user_id)&&Number.isFinite(expiry)&&expiry>Date.now()?[{...s,user_id:row.user_id,expires_at:row.expires_at}]:[]});}
async function loadGhosts(){
 const uid=ghostUser();clearTimeout(ghostState.timer);
 if(!ghostVisible()||!uid){resetGhosts();return;}
 if(ghostState.busy&&ghostState.owner===uid)return;
 if(ghostState.owner!==uid)resetGhosts();
 const nonce=++ghostState.nonce;
 Object.assign(ghostState,{owner:uid,loading:true,error:'',friends:[],incoming:[],outgoing:[]});render();
 try{
  if(navigator.onLine===false)throw Error('Нет подключения. Призраки скрыты до обновления.');
  const [friends,rows]=await Promise.all([rpc('tb_friend_list'),rpc('tb_friend_run_ghost_list',{p_expected_user:uid})]);
  if(!ghostCurrent(uid,nonce)||!ghostVisible())return;
  ghostState.friends=(Array.isArray(friends)?friends:[]).filter(f=>typeof f?.user_id==='string'&&typeof f?.since==='string');
  ghostState.incoming=liveGhostRows(rows?.incoming,ghostState.friends);ghostState.outgoing=liveGhostRows(rows?.outgoing,ghostState.friends);
 }catch(e){if(ghostCurrent(uid,nonce))ghostState.error='Не удалось обновить разрешённые результаты. '+message(e);}
 finally{if(ghostCurrent(uid,nonce)&&ghostVisible()){ghostState.loading=false;render();const deadlines=[...ghostState.incoming,...ghostState.outgoing].map(x=>Date.parse(x.expires_at)-Date.now());ghostState.timer=setTimeout(()=>{if(ghostVisible())loadGhosts();else resetGhosts();},Math.max(1,Math.min(30000,...deadlines)));}}
}
function ghostCard(){
 if(ghostState.owner!==ghostUser())return '<section class="tbf-card"><p>Загрузка разрешённых результатов…</p></section>';
 const me=myGhost(),friends=ghostState.friends,name=id=>friends.find(f=>f.user_id===id)?.nickname||'Друг';
 const list=(rows,incoming)=>liveGhostRows(rows,friends).map(s=>'<article class="tbf-row"><b>'+esc(name(s.user_id))+'</b><p>'+esc(ghostInfo(s))+'</p>'+(incoming&&me&&me.heroic===s.heroic?'<small>Твой достигнутый этаж: '+me.event_floor+'</small>':'')+'<small> · Доступ до '+esc(new Date(s.expires_at).toLocaleString('ru-RU'))+'</small>'+(!incoming?'<button class="tbf-quiet" data-friend-action="ghost-revoke" data-id="'+esc(s.user_id)+'">ОТОЗВАТЬ</button>':'')+'</article>').join('');
 const chooser=friends.length?'<label>Друг <select id="tbGhostFriend" aria-label="Друг для призрака">'+friends.map(f=>'<option value="'+esc(f.user_id)+'">'+esc(f.nickname||'Друг')+'</option>').join('')+'</select></label><div class="tbf-cta-row"><button data-friend-action="ghost-share" class="tbf-primary" '+(!me||ghostState.busy?'disabled':'')+'>ПОДЕЛИТЬСЯ</button><button data-friend-action="ghost-revoke-selected" class="tbf-quiet" '+(ghostState.busy?'disabled':'')+'>ОТОЗВАТЬ</button></div>':'<p>Для обмена результатом нужны принятые друзья.</p>';
 return '<section class="tbf-card tbf-ghost-card"><div class="tbf-heading"><h3>Призраки забегов</h3><button class="tbf-refresh" data-friend-action="ghost-refresh" aria-label="Обновить призраков" '+(ghostState.loading||ghostState.busy?'disabled':'')+'>↻</button></div><p>Доступ только выбранному другу на 7 дней. Без колоды, вещей и сохранений. Это результаты игроков, не проверенный рейтинг.</p>'+(ghostState.error?'<div class="tbf-error">'+esc(ghostState.error)+'</div>':'')+(ghostState.loading?'<p>Обновляем разрешения…</p>':'<h4>Последний результат активного героя</h4>'+(me?'<p>'+esc(ghostInfo(me))+'</p>':'<p>Заверши попытку на этаже или пройди Башню, чтобы поделиться результатом.</p>')+chooser+'<h4>Полученные результаты</h4>'+(list(ghostState.incoming,true)||'<p>Нет доступных призраков.</p>')+'<h4>Кому ты открыл доступ</h4>'+(list(ghostState.outgoing,false)||'<p>Доступ никому не открыт.</p>')+((ghostState.incoming.length===100||ghostState.outgoing.length===100)?'<p>Показаны 100 последних результатов. Отозвать доступ можно у любого выбранного друга.</p>':''))+'</section>';
}
async function ghostAction(kind,id){
 if(kind==='ghost-refresh'){await loadGhosts();return;}
 const uid=ghostUser(),nonce=ghostState.nonce;
 if(!uid||!ghostCurrent(uid,nonce)||ghostState.loading||ghostState.busy)return;
 const target=id||$('#tbGhostFriend')?.value;
 const friend=ghostState.friends.find(f=>f.user_id===target);
 if(!friend)return;
 const me=myGhost(),fingerprint=JSON.stringify(me);
 if(kind==='ghost-share'){
  if(!me)return;
  if(!confirm('Поделиться с '+(friend.nickname||'другом')+' на 7 дней?\n'+ghostInfo(me)+'\nДоступ можно отозвать.'))return;
  if(!ghostCurrent(uid,nonce)||!ghostVisible()||fingerprint!==JSON.stringify(myGhost()))return;
 }else if(!confirm('Отозвать доступ к своему результату для '+(friend.nickname||'друга')+'?'))return;
 if(!ghostCurrent(uid,nonce)||!ghostVisible())return;
 ghostState.busy=true;clearTimeout(ghostState.timer);
 try{
  if(kind==='ghost-share')await rpc('tb_friend_run_ghost_publish',{p_expected_user:uid,p_friend_id:target,p_friend_since:friend.since,p_class_id:me.class_id,p_level:me.level,p_event_floor:me.event_floor,p_outcome:me.outcome,p_heroic:me.heroic});
  else await rpc('tb_friend_run_ghost_revoke',{p_expected_user:uid,p_friend_id:target});
  if(ghostCurrent(uid,nonce))toast(kind==='ghost-share'?'Результат открыт выбранному другу.':'Доступ отозван.');
 }catch(e){if(ghostCurrent(uid,nonce))toast('Не удалось изменить доступ. '+message(e));}
 finally{if(ghostCurrent(uid,nonce)){ghostState.busy=false;await loadGhosts();}}
}
function bagItems(){const flag=x=>x!=null&&!['','false','f','0','no','n','off'].includes(String(x).trim().toLowerCase());return (activeCharacter()?.bag||[]).filter(x=>x&&x.id&&!['auto_salvage','currency','silver','diamonds'].includes(x.type)&&!flag(x.soulbound)&&!flag(x.bound)&&!flag(x.locked)&&String(x.tradeable??'true').toLowerCase()!=='false')}
async function rpc(name,args={}){const c=client();if(!c)throw Error('Облачный сервер ещё не подключён');if(!cloud()?.signedIn)throw Error('Войди в игровой аккаунт, чтобы пользоваться друзьями');const {data,error}=await c.rpc(name,args);if(error)throw error;return data}
function message(e){const m=String(e?.message||e||'Ошибка');if(m.includes('AUTH_REQUIRED'))return 'Сначала войди в аккаунт TowerBound.';if(m.includes('SEARCH_TOO_SHORT'))return 'Введи минимум 2 символа.';if(m.includes('PLAYER_NOT_FOUND'))return 'Игрок не найден. Он должен опубликовать профиль.';if(m.includes('NOT_FRIENDS'))return 'Подарки можно отправлять только друзьям.';if(m.includes('ITEM_NOT_FOUND_IN_BAG'))return 'Предмет уже отсутствует в сумке. Обнови список.';if(m.includes('NOT_ENOUGH_ITEMS'))return 'В сумке недостаточно предметов.';if(m.includes('ITEM_NOT_TRADEABLE'))return 'Этот предмет нельзя передать.';if(m.includes('RECEIVER_SAVE_NOT_FOUND'))return 'У друга пока нет облачного сохранения с персонажем.';if(m.includes('SAVE_CONFLICT'))return 'Сначала разреши конфликт облачного сохранения.';return m}
async function loadAll(){if(!cloud()?.signedIn){state.error='Для списка друзей войди в аккаунт TowerBound.';render();return}state.loading=true;state.error='';render();try{try{await cloud().refreshFromServer()}catch(syncError){if(!String(syncError?.message||syncError).includes('SAVE_CONFLICT'))console.warn('[TowerBound friends] cloud refresh skipped',syncError)}const [f,r,g]=await Promise.all([rpc('tb_friend_list'),rpc('tb_friend_requests_list'),rpc('tb_friend_gift_inbox')]);state.friends=Array.isArray(f)?f:[];state.requests=r||{incoming:[],outgoing:[]};state.gifts=Array.isArray(g)?g:[]}catch(e){state.error=message(e)}finally{state.loading=false;render()}}
async function search(){const q=String($('#tbFriendSearch')?.value||'').trim();state.query=q;if(q.length<2){state.results=[];state.error='Введи минимум 2 символа для поиска.';render();return}state.busy=true;state.error='';render();try{const rows=await rpc('tb_friend_search',{p_query:q});state.results=Array.isArray(rows)?rows:[]}catch(e){state.error=message(e)}finally{state.busy=false;render()}}
function profile(p,actions){return '<div class="tbf-profile"><div class="tbf-avatar" data-friend-class="'+esc(String(p.class||'').toLowerCase())+'">'+esc(String(p.nickname||'И').slice(0,1).toUpperCase())+'</div><div class="tbf-person"><b>'+esc(p.nickname||'Игрок')+'</b><small>'+esc(classLabel(p.class))+' · '+Number(p.battle_power||0).toLocaleString('ru-RU')+' BP · этаж '+Number(p.max_stage||0)+'</small></div>'+actions+'</div>'}
function render(){
 const panel=$('#socPanel'),main=panel?.querySelector('main');if(!main||panel.dataset.tab!=='duels')return;
 const active=state.activeTab||'friends';if(ghostState.owner&&ghostState.owner!==ghostUser())resetGhosts();
 if(!cloud()?.signedIn){main.innerHTML='<section class="tbf-card"><h3>Друзья Башни</h3><p>Войди в игровой аккаунт, чтобы искать игроков, принимать заявки и отправлять подарки.</p><button class="tbf-primary" data-friend-action="login">ВОЙТИ В АККАУНТ</button></section>';return}
 const items=bagItems();
 const giftCard=state.friends.length?'<div class="tbf-gift-card"><h4>Подарок другу</h4><div class="tbf-gift-row"><select id="tbfGiftFriend" aria-label="Друг">'+state.friends.map(p=>'<option value="'+esc(p.user_id)+'">'+esc(p.nickname||'Игрок')+'</option>').join('')+'</select><select id="tbfGiftItem" aria-label="Предмет">'+(items.length?items.map(x=>'<option value="'+esc(x.id)+'">'+esc(itemLabel(x))+' · '+Math.max(1,Number(x.quantity)||1)+' шт.</option>').join(''):'<option value="">Сумка пуста</option>')+'</select><input id="tbfGiftQty" type="number" min="1" max="99" value="1" aria-label="Количество"><button class="tbf-small" data-friend-action="gift" data-id="gift" '+(!items.length?'disabled':'')+'>ПОДАРИТЬ</button></div></div>':'';
 const friendRows=state.friends.length?state.friends.map(p=>'<article class="tbf-row">'+profile(p,'<button class="tbf-icon" aria-label="Удалить из друзей" title="Удалить из друзей" data-friend-action="remove" data-id="'+esc(p.user_id)+'">✕</button>')+'</article>').join(''):'<p class="tbf-muted">Пока нет друзей. Найди игрока по игровому нику.</p>';
 const incoming=(state.requests.incoming||[]).map(p=>'<article class="tbf-row">'+profile(p,'<span class="tbf-actions"><button class="tbf-small" data-friend-action="accept" data-id="'+esc(p.id)+'">ПРИНЯТЬ</button><button class="tbf-quiet" data-friend-action="decline" data-id="'+esc(p.id)+'">ОТКЛОНИТЬ</button></span>')+'</article>').join('');
 const outgoing=(state.requests.outgoing||[]).map(p=>'<article class="tbf-row">'+profile(p,'<button class="tbf-quiet" data-friend-action="cancel" data-id="'+esc(p.id)+'">ОТОЗВАТЬ</button>')+'</article>').join('');
 const results=state.results.length?state.results.map(p=>'<article class="tbf-row">'+profile(p,'<button class="tbf-small" data-friend-action="add" data-id="'+esc(p.user_id)+'">ДОБАВИТЬ</button>')+'</article>').join(''):'<p class="tbf-muted">Введи игровой ник — здесь появятся опубликованные аккаунты.</p>';
 const gifts=state.gifts.length?state.gifts.slice(0,20).map(g=>'<div class="tbf-gift-history"><span><b>'+esc(g.sender_name)+'</b> передал(а) '+esc(g.item_name)+'</span><strong>×'+Number(g.quantity||1)+'</strong><small>'+new Date(g.created_at).toLocaleString('ru-RU')+'</small></div>').join(''):'<p class="tbf-muted">Подарков пока нет.</p>';
 const tabs=[['friends','Друзья',state.friends.length],['requests','Заявки',(state.requests.incoming||[]).length],['search','Рекомендации',null],['ghosts','Призраки',null]];
 const tabbar='<nav class="tbf-tabs" aria-label="Вкладки друзей">'+tabs.map(([id,label,count])=>'<button type="button" data-friends-tab="'+id+'" class="'+(active===id?'is-active':'')+'">'+label+(count===null?'':' · '+count)+'</button>').join('')+'</nav>';
 const searchCard='<section class="tbf-card"><div class="tbf-heading"><div><small>ИГРОКИ БАШНИ</small><h3>Рекомендации</h3></div><button class="tbf-refresh" data-friend-action="refresh" '+(state.loading?'disabled':'')+'>↻</button></div><div class="tbf-search"><input id="tbFriendSearch" maxlength="32" placeholder="Игровой ник..." value="'+esc(state.query)+'"><button class="tbf-primary" data-friend-action="search" '+(state.busy?'disabled':'')+'>'+(state.busy?'ПОИСК…':'НАЙТИ')+'</button></div><div class="tbf-list">'+results+'</div></section>';
 const friendsCard='<section class="tbf-card"><div class="tbf-heading"><div><small>ТВОЁ ОКРУЖЕНИЕ</small><h3>Друзья · '+state.friends.length+'</h3></div></div><div class="tbf-list">'+friendRows+'</div><div class="tbf-cta-row"><button type="button" class="tbf-primary" data-friends-tab="search">Добавить друга</button><button type="button" class="tbf-primary" data-soc="challenge">Пригласить</button></div>'+giftCard+'<h4>История подарков</h4><div class="tbf-gift-list">'+gifts+'</div></section>';
 const requestsCard='<section class="tbf-card"><div class="tbf-heading"><div><small>СОЦИАЛЬНЫЕ СВЯЗИ</small><h3>Заявки</h3></div></div><h4>Входящие · '+(state.requests.incoming||[]).length+'</h4><div class="tbf-list">'+(incoming||'<p class="tbf-muted">Новых заявок нет.</p>')+'</div><h4>Исходящие · '+(state.requests.outgoing||[]).length+'</h4><div class="tbf-list">'+(outgoing||'<p class="tbf-muted">Ты никому не отправлял заявку.</p>')+'</div></section>';
 const giftsCard='<section class="tbf-card"><div class="tbf-heading"><div><small>СЕРВЕРНАЯ ДОСТАВКА</small><h3>История подарков</h3></div></div><div class="tbf-gift-list">'+gifts+'</div><p class="tbf-footnote">Подарок списывается из сумки отправителя и добавляется в сумку активного персонажа получателя. Передача выполняется сервером.</p></section>';
 const content={friends:friendsCard,search:searchCard,requests:requestsCard,gifts:giftsCard,ghosts:active==='ghosts'?ghostCard():''};
 main.innerHTML='<div class="tbf-wrap">'+(state.error?'<div class="tbf-error">'+esc(state.error)+'</div>':'')+tabbar+(content[active]||friendsCard)+(state.loading?'<div class="tbf-loading">СИНХРОНИЗАЦИЯ С СЕРВЕРОМ…</div>':'')+'</div>';
}
async function action(kind,id){if(kind.startsWith('ghost-'))return ghostAction(kind,id);if(state.busy)return;state.busy=true;try{
if(kind==='login'){cloud()?.requireLogin?.();return}if(kind==='refresh'){await loadAll();return}if(kind==='search'){await search();return}
if(kind==='add'){const r=await rpc('tb_friend_request',{p_target_user:id});toast(r?.status==='accepted'?'Вы стали друзьями.':'Заявка отправлена.');await loadAll();return}
if(kind==='accept'||kind==='decline'){await rpc('tb_friend_respond',{p_request_id:id,p_accept:kind==='accept'});toast(kind==='accept'?'Теперь вы друзья.':'Заявка отклонена.');await loadAll();return}
if(kind==='cancel'){await rpc('tb_friend_cancel',{p_request_id:id});toast('Заявка отозвана.');await loadAll();return}
if(kind==='remove'){if(!confirm('Удалить игрока из списка друзей?'))return;await rpc('tb_friend_remove',{p_friend_id:id});toast('Игрок удалён из друзей.');await loadAll();return}
if(kind==='gift'){const friendId=$('#tbfGiftFriend')?.value,itemId=$('#tbfGiftItem')?.value,quantity=Math.max(1,Math.min(99,Number($('#tbfGiftQty')?.value)||1));if(!friendId)throw Error('Выбери друга.');if(!itemId)throw Error('Выбери предмет для подарка.');const allowed=()=>bagItems().some(item=>item.id===itemId&&Math.max(1,Number(item.quantity)||1)>=quantity);if(!allowed())throw Error('Предмет защищён, привязан или больше не доступен');window.saveTowerboundRework?.();await cloud().syncNow();if(!allowed())throw Error('Предмет защищён, привязан или больше не доступен');const result=await rpc('tb_friend_send_gift',{p_friend_id:friendId,p_item_id:itemId,p_quantity:quantity});await cloud().reloadAuthoritative();toast('Подарок доставлен: '+(result?.item_name||'предмет')+' ×'+quantity);await loadAll();return}
}catch(e){toast(message(e));state.error=message(e);render()}finally{state.busy=false}}
document.addEventListener('click',e=>{const b=e.target.closest('#socPanel [data-friend-action]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();action(b.dataset.friendAction,b.dataset.id)},true);
document.addEventListener('click',e=>{const b=e.target.closest('#socPanel [data-soc="open-friends"]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();resetGhosts();state.activeTab='friends';window.TowerboundSocial?.openTab?.('duels');render();loadAll()},true);
document.addEventListener('click',e=>{const b=e.target.closest('#socPanel [data-friends-tab]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();state.activeTab=b.dataset.friendsTab;state.error='';if(state.activeTab!=='ghosts')resetGhosts();render();if(state.activeTab==='ghosts'){loadGhosts();return;}if(state.activeTab==='friends'||state.activeTab==='requests'||state.activeTab==='gifts')loadAll()},true);
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target?.id==='tbFriendSearch'){e.preventDefault();search()}});
const social=window.TowerboundSocial;if(social&&typeof social.openTab==='function'){const original=social.openTab.bind(social),originalOpen=social.open.bind(social);social.openTab=next=>{if(next==='duels'||next==='friends'){state.activeTab=state.activeTab||'friends';if(!$('#socPanel'))originalOpen();original('duels');render();if(state.activeTab==='ghosts')loadGhosts();else loadAll();return}resetGhosts();return original(next)};social.open=()=>{originalOpen()}}
window.TowerboundFriends={refresh:loadAll,open:()=>{if(window.TowerboundSocial?.open){window.TowerboundSocial.open();return}render();loadAll()}};
window.addEventListener('towerbound-auth-change',()=>{resetGhosts();if($('#socPanel')){if(ghostVisible())loadGhosts();else loadAll()}});
window.addEventListener('offline',()=>{resetGhosts();if(ghostVisible()){ghostState.owner=ghostUser();ghostState.error='Нет подключения. Призраки скрыты.';render();}});
window.addEventListener('online',()=>{if(ghostVisible())loadGhosts()});
document.addEventListener('visibilitychange',()=>{resetGhosts();if(ghostVisible())loadGhosts();else if(state.activeTab==='ghosts')render();});
window.addEventListener('towerbound-cloud-restore',()=>{if($('#socPanel'))render()});
const style=document.createElement('style');style.id='tb-friends-styles';style.textContent="\n#socPanel .tbf-wrap{display:grid;gap:12px;min-width:0}\n#socPanel .tbf-card{min-width:0;padding:15px;border:1px solid #c5a76b44;border-radius:15px;background:linear-gradient(145deg,#ffffff0b,#00000018);box-shadow:inset 0 1px #ffffff0b}\n#socPanel .tbf-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}\n#socPanel .tbf-heading small{color:#d7b875;font-size:9px;letter-spacing:.15em}\n#socPanel .tbf-heading h3{margin:3px 0 0;font:700 18px Georgia,serif;color:#f5e7cb}\n#socPanel .tbf-cta-row{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}#socPanel .tbf-cta-row button{padding:11px 6px!important;font-size:11px!important}\n#socPanel .tbf-card h4{margin:14px 0 7px;color:#e8cf9f;font-size:11px;text-transform:uppercase;letter-spacing:.08em}\n#socPanel .tbf-card p{color:#c7c0b3;font-size:12px;line-height:1.5}\n#socPanel .tbf-search{display:flex;gap:8px;min-width:0}\n#socPanel .tbf-search input,#socPanel .tbf-gift-row select,#socPanel .tbf-gift-row input{min-width:0;box-sizing:border-box;border:1px solid #b9976066;border-radius:9px;background:#0d111de8;color:#f6ebd5;padding:11px;font:13px system-ui}\n#socPanel .tbf-search input{flex:1;width:100%}\n#socPanel .tbf-primary,#socPanel .tbf-small,#socPanel .tbf-quiet,#socPanel .tbf-refresh{border:1px solid #b99760;border-radius:9px;background:linear-gradient(180deg,#665039,#352a2b);color:#ffe7b8;font-weight:800;font-size:10px;letter-spacing:.04em;padding:10px 12px;cursor:pointer}\n#socPanel .tbf-small{padding:8px 10px;font-size:9px;white-space:nowrap}\n#socPanel .tbf-quiet,#socPanel .tbf-refresh{background:#ffffff0b;border-color:#ffffff2b;color:#e8d7b8}\n#socPanel .tbf-refresh{width:34px;height:34px;padding:0;font-size:20px}\n#socPanel .tbf-list{display:grid;gap:7px}\n#socPanel .tbf-row{padding:9px;border:1px solid #ffffff14;border-radius:11px;background:#080d1880}\n#socPanel .tbf-profile{display:flex;align-items:center;gap:9px;min-width:0}\n#socPanel .tbf-avatar{width:34px;height:34px;flex:0 0 34px;display:grid;place-items:center;border:1px solid #c5a76b77;border-radius:50%;background:linear-gradient(145deg,#64513c,#29243a);color:#ffe7b8;font:700 15px Georgia,serif}\n#socPanel .tbf-person{display:grid;gap:3px;min-width:0;flex:1}\n#socPanel .tbf-person b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#f6ebd5;font-size:12px}\n#socPanel .tbf-person small{color:#b8b2a8;font-size:9px}\n#socPanel .tbf-actions{display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end}\n#socPanel .tbf-gift-row{display:flex;gap:6px;margin-top:9px;min-width:0}\n#socPanel .tbf-gift-row select{flex:1}\n#socPanel .tbf-gift-row input{width:54px;padding:8px}\n#socPanel .tbf-gift-row button{flex:0 0 auto}\n#socPanel .tbf-gift-history{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;padding:9px 0;border-bottom:1px solid #ffffff14;color:#e8dcc6;font-size:11px}\n#socPanel .tbf-gift-history small{grid-column:1/-1;color:#a9a39a;font-size:9px}\n#socPanel .tbf-gift-history strong{color:#e7c57d}\n#socPanel .tbf-muted,#socPanel .tbf-footnote{color:#aaa49b!important;font-size:11px!important}\n#socPanel .tbf-error{padding:10px 12px;border:1px solid #c66e6e66;border-radius:10px;background:#5c252533;color:#ffc1b8;font-size:11px}\n#socPanel .tbf-loading{text-align:center;color:#e3c783;font-size:9px;letter-spacing:.12em;padding:8px}\n#socPanel .tbf-gift-row button:disabled,#socPanel button:disabled{opacity:.45;cursor:not-allowed}\n@media(max-width:520px){#socPanel .tbf-card{padding:11px}#socPanel .tbf-gift-row{flex-wrap:wrap}#socPanel .tbf-gift-row select{flex:1 1 100%}#socPanel .tbf-gift-row input{flex:0 0 48px}#socPanel .tbf-profile{align-items:flex-start}#socPanel .tbf-actions{max-width:130px}}\n";
style.textContent+=`
#socPanel .tbf-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:0 0 12px;padding:5px;border:1px solid #c5a76b55;border-radius:14px;background:#0b1020}
#socPanel .tbf-tabs button{display:flex;align-items:center;justify-content:center;min-width:0;min-height:42px;padding:9px 7px;border:1px solid #ffffff20;border-radius:10px;background:linear-gradient(145deg,#292f47,#171d30);color:#d5d2cd;font:700 11px/1.2 system-ui,-apple-system,sans-serif;letter-spacing:.015em;text-align:center;white-space:normal;overflow-wrap:anywhere}
#socPanel .tbf-tabs button.is-active{border-color:#e0bd78;background:linear-gradient(145deg,#705435,#3a3040);color:#fff0cc;box-shadow:inset 0 0 0 1px #f4d78a22,0 4px 12px #0005}
#socPanel .tbf-wrap{gap:10px}
#socPanel .tbf-card{width:100%;overflow:hidden}
#socPanel .tbf-heading{align-items:center}
#socPanel .tbf-heading>div{min-width:0}
#socPanel .tbf-heading h3{font-size:clamp(17px,4.7vw,20px);line-height:1.2;overflow-wrap:anywhere}
#socPanel .tbf-card p,#socPanel .tbf-muted,#socPanel .tbf-footnote{overflow-wrap:anywhere;line-height:1.5}
#socPanel .tbf-search{align-items:stretch}
#socPanel .tbf-search input{width:1%;flex:1 1 0;font-size:14px}
#socPanel .tbf-search button{flex:0 0 auto;min-width:82px;white-space:normal}
#socPanel .tbf-profile{flex-wrap:wrap}
#socPanel .tbf-person{flex:1 1 120px}
#socPanel .tbf-actions{max-width:none}
#socPanel .tbf-duel{margin-top:14px;padding-top:12px;border-top:1px solid #ffffff18}
#socPanel .tbf-duel>b{font:800 9px/1.3 system-ui,sans-serif;letter-spacing:.12em;color:#d9b975}
#socPanel .tbf-duel p{margin:6px 0}
#socPanel .tbf-gift-row{flex-wrap:wrap}
#socPanel .tbf-gift-row select{flex:1 1 100%;width:100%}
#socPanel .tbf-gift-row input{flex:0 0 58px}
#socPanel .tbf-gift-row button{flex:1 1 auto}
#socPanel .soc-window main{padding-bottom:max(12px,env(safe-area-inset-bottom))}
@media(min-width:560px){#socPanel .tbf-tabs{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media(max-width:360px){#socPanel .tbf-tabs{gap:5px;padding:4px}#socPanel .tbf-tabs button{font-size:10px;padding:8px 4px;min-height:40px}}
`;
style.textContent+='\n#socPanel .tbf-ghost-card select{display:block;width:100%;min-height:44px;background:#171321;color:#f6ebd5;border:1px solid #b99760;border-radius:8px;padding:8px}#socPanel .tbf-ghost-card .tbf-row{display:grid;gap:6px;margin-bottom:8px}#socPanel .tbf-ghost-card .tbf-quiet,#socPanel .tbf-ghost-card .tbf-primary{min-height:44px}#socPanel .tbf-ghost-card small{color:#d7c8aa;font-size:11px}';
document.head.appendChild(style);
})();