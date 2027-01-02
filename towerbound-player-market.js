/* A certified, account-wide market. Browser inventory/silver is never deposited.
   All mutation/settlement/receipts are owned by authenticated database RPCs. */
(function(w){
'use strict';
const d=w.document,classes={assassin:'Убийца',bishop:'Епископ',dragonkin:'Драконид',destroyer:'Разрушитель',elemental:'Владыка стихий',duelist:'Дуэлянт',shaman:'Шаман'};
const MARKET_EN=Object.freeze({
 "Убийца": "Assassin",
 "Епископ": "Bishop",
 "Драконид": "Dragonkin",
 "Разрушитель": "Destroyer",
 "Владыка стихий": "Elementalist",
 "Дуэлянт": "Duelist",
 "Шаман": "Shaman",
 "Предмет": "Item",
 "Обычная · уровень 1": "Common · level 1",
 "Отменить · ": "Reverse · ",
 "Срок истёк": "Expired",
 "Рынок недоступен. Ни один предмет не изменён.": "Market unavailable. No items changed.",
 " торгового серебра": " trade silver",
 "Набор недели уже получен.": "Weekly bundle already claimed.",
 "Победа подтверждена сервером. Забери набор недели.": "Win verified by the server. Claim your weekly bundle.",
 "Победи в рейтинговом испытании недели, чтобы открыть торговый набор.": "Win the ranked weekly challenge to unlock the trade bundle.",
 "Получить 100 торгового серебра · 20 ядер · кольцо": "Claim 100 trade silver · 20 cores · ring",
 "К недельному испытанию": "Weekly challenge",
 "Пока нет лотов игроков. После победы недели можно выставить собственный набор.": "No player listings yet. Win this week's challenge to list your bundle.",
 " · твой лот": " · your listing",
 "Снять лот": "Remove",
 "Купить": "Buy",
 "На торговом складе ничего нет. Обычный рюкзак не является торговым складом.": "Trade storage is empty. Your regular backpack is separate.",
 "Зарезервировано в лоте": "Reserved in a listing",
 "На продаже": "Listed",
 "Цена": "Price",
 "Цена: ": "Price: ",
 "Выставить": "List",
 "Забрать в рюкзак": "Move to bag",
 "Покупок и продаж ещё нет.": "No purchases or sales yet.",
 "Продано": "Sold",
 "Куплено": "Bought",
 " серебра": " silver",
 " · отменено": " · reversed",
 "Отменить": "Reverse",
 "Проверяем рынок…": "Checking market…",
 "Подтвердить": "Confirm",
 "Назад": "Back",
 "Выполняем операцию на сервере…": "Processing on server…",
 "Готово.": "Done.",
 "Получить набор за проверенную победу недели? Один раз на весь аккаунт. Кольцо класса выбранного героя.": "Claim the verified weekly win bundle? Once per account. The ring matches your selected hero's class.",
 "Купить ": "Buy ",
 " за ": " for ",
 " торгового серебра? Продавец может отменить продажу 10 минут, пока оба ресурса доступны.": " trade silver? The seller can reverse the sale within 10 minutes while both resources remain available.",
 "Снять лот и вернуть его на торговый склад?": "Remove this listing and return it to trade storage?",
 "Укажи целую цену от 1 до 1 000 000.": "Enter a whole price from 1 to 1,000,000.",
 "Выставить ": "List ",
 "? После продажи получишь ": "? After sale you receive ",
 " (комиссия 5%, округляется вверх).": " (5% fee, rounded up).",
 "Забрать ": "Move ",
 " в рюкзак выбранного героя? Обратного переноса на рынок нет.": " to your selected hero's bag? It cannot be returned to the market.",
 "Отменить продажу и вернуть предмет, если товар у покупателя и хватает серебра для возврата?": "Reverse this sale and recover the item if the buyer still holds it and enough silver is available?",
 "Рынок игроков": "Player market",
 "Закрыть": "Close",
 "Торговое серебро: —": "Trade silver: —",
 "Серверный торговый склад аккаунта. Торговое серебро не связано с обычным или донатным. Обычные вещи и серебро нельзя вносить на рынок. Доставленный предмет нельзя вернуть на склад.": "Server-managed account trade storage. Trade silver is separate from regular and paid currency. Regular items and silver cannot be deposited. Delivered items cannot return to trade storage.",
 "Лоты": "Listings",
 "Мой склад": "My stock",
 "История": "History",
 "Обновить": "Refresh",
 "Рынок доступен после входа и синхронизации облачного героя.": "Sign in and sync your cloud hero to access the market.",
 "РЫНОК ИГРОКОВ": "PLAYER MARKET",
 "Торговое серебро": "Trade silver",
 "Сначала победи в рейтинговом испытании недели.": "Win the ranked weekly challenge first.",
 "Набор этой недели уже получен на аккаунт.": "This week's bundle was already claimed on this account.",
 "Неделя обновилась. Обнови журнал.": "A new week has started. Refresh the market.",
 "Недостаточно торгового серебра.": "Not enough trade silver.",
 "Свой лот купить нельзя.": "You cannot buy your own listing.",
 "Лот уже куплен или снят с продажи.": "The listing has been sold or removed.",
 "Предмет уже продан, доставлен или выставлен.": "The item was sold, delivered or listed.",
 "Покупатель уже забрал, выставил или передал предмет.": "The buyer has moved, listed or transferred the item.",
 "Серебро для отмены уже потрачено.": "The silver required for reversal has been spent.",
 "Предмет не подходит выбранному классу или уже присутствует.": "The item is incompatible with the selected class or already exists.",
 "10 минут истекли.": "The 10-minute window has expired.",
 "До 20 открытых лотов.": "Maximum 20 open listings.",
 "Лимит операций на сегодня.": "Daily operation limit reached.",
 "Торговый склад заполнен (200 предметов).": "Trade storage is full (200 items).",
 "Рынок занят. Повтори позже.": "Market busy. Try again later.",
 "Облачная версия изменилась. Синхронизируй прогресс.": "Cloud version changed. Sync your progress.",
 "Облако занято. Повтори после синхронизации.": "Cloud busy. Retry after sync.",
 "Выбранный герой изменился или не синхронизирован.": "The selected hero changed or is not synced.",
 "Забрать в рюкзак можно только вне боя.": "Move items to the bag only outside combat.",
 "Рынок пока недоступен.": "The market is not available yet.",
 "Связь прервалась. Обнови журнал, прежде чем повторять операцию.": "Connection interrupted. Refresh the market before retrying.",
 "Операция недоступна.": "Operation unavailable.",
 "Некорректный ответ рынка": "Invalid market response",
 "Не удалось записать локальный прогресс.": "Local progress could not be saved.",
 "Облако ещё не подтвердило прогресс.": "Cloud progress has not been confirmed yet."
});
const en=()=>w.TowerboundLocale?.getLanguage?.()==='en';
const ui=s=>en()&&Object.prototype.hasOwnProperty.call(MARKET_EN,s)?MARKET_EN[s]:s;
let panel=null,model=null,context=null,tab='offers',busy=false,timer=null,origin=0,serverTime=0,confirmation=null,opener=null,loadSequence=0;
const cloud=()=>w.TowerboundCloud,hero=()=>w.TowerboundRework?.state?.activeCharacterId;
// One mutation per account even across modal/hero/session replacement.
const pendingOperations=new Map();
function available(){const c=cloud();return !!(c?.configured&&c?.signedIn&&c?.savesReady&&c?.client?.rpc&&c?.session?.user?.id&&hero());}
function current(scope=context){return !!scope&&!scope.invalidated&&context===scope&&cloud()===scope.cloud&&!!scope.cloud.signedIn&&cloud()?.session?.user?.id===scope.uid&&hero()===scope.cid;}
const explain=e=>{const m=String(e?.message||e||'');const errors={MARKET_WEEKLY_WIN_REQUIRED:'Сначала победи в рейтинговом испытании недели.',MARKET_ALREADY_CLAIMED:'Набор этой недели уже получен на аккаунт.',MARKET_WEEK_CHANGED:'Неделя обновилась. Обнови журнал.',MARKET_INSUFFICIENT_SILVER:'Недостаточно торгового серебра.',SELF_PURCHASE:'Свой лот купить нельзя.',LISTING_NOT_AVAILABLE:'Лот уже куплен или снят с продажи.',ASSET_NOT_AVAILABLE:'Предмет уже продан, доставлен или выставлен.',REFUND_ASSET_UNAVAILABLE:'Покупатель уже забрал, выставил или передал предмет.',REFUND_RESOURCES_UNAVAILABLE:'Серебро для отмены уже потрачено.',MARKET_REDEEM_NOT_ELIGIBLE:'Предмет не подходит выбранному классу или уже присутствует.',UNDO_EXPIRED:'10 минут истекли.',MARKET_LISTING_LIMIT:'До 20 открытых лотов.',MARKET_DAILY_LIMIT:'Лимит операций на сегодня.',MARKET_STOCK_LIMIT:'Торговый склад заполнен (200 предметов).',MARKET_BUSY:'Рынок занят. Повтори позже.',SAVE_CONFLICT:'Облачная версия изменилась. Синхронизируй прогресс.',SAVE_BUSY:'Облако занято. Повтори после синхронизации.',CHARACTER_SCOPE:'Выбранный герой изменился или не синхронизирован.',INVENTORY_NOT_AVAILABLE:'Забрать в рюкзак можно только вне боя.',MARKET_NOT_READY:'Рынок пока недоступен.'};for(const[k,v]of Object.entries(errors))if(m.includes(k))return v;if(e?.code==='CLOUD_REQUEST_TIMEOUT'||/timeout|network|fetch|aborterror|превышено время ожидания/i.test(m))return 'Связь прервалась. Обнови журнал, прежде чем повторять операцию.';return m||'Операция недоступна.';};
function uuid(){if(w.crypto?.randomUUID)return w.crypto.randomUUID();const a=new Uint8Array(16);w.crypto.getRandomValues(a);a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const h=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);}
function node(tag,text,cls){const e=d.createElement(tag);if(text!=null)e.textContent=String(text);if(cls)e.className=cls;return e;}
function btn(text,action,id){const b=node('button',text);b.type='button';b.dataset.marketAction=action;if(id)b.dataset.marketId=id;return b;}
function amount(n){return Number(n||0).toLocaleString(en()?'en-US':'ru-RU');}
function status(s){panel?.querySelector('[data-market-status]')?.replaceChildren(node('span',ui(s)));}
async function rpc(name,args={},scope=context){if(!current(scope))throw Error('CHARACTER_SCOPE');const ctl=new AbortController();let tm;try{let req=typeof scope.cloud.marketRpc==='function'?scope.cloud.marketRpc(name,args):scope.cloud.client.rpc(name,args);if(typeof req?.abortSignal==='function')req=req.abortSignal(ctl.signal);const r=await Promise.race([Promise.resolve(req),new Promise((_,reject)=>{tm=setTimeout(()=>{ctl.abort();reject(Error('timeout'));},20000)})]);if(!current(scope))throw Error('CHARACTER_SCOPE');if(r?.error)throw r.error;if(!r?.data||typeof r.data!=='object')throw Error('Некорректный ответ рынка');return r.data;}finally{clearTimeout(tm);}}
function artwork(a){const img=node('img');img.alt='';img.loading='lazy';img.src=a.kind==='equipment'&&classes[a.class_id]?'./assets/equipment-art/'+a.class_id+'/ring_common.png':'./assets/item-art/10-materials/02-monster-drops/C17_12_monster_core.png';return img;}
function label(a){return (a.name||a.item_name||ui("Предмет"))+(a.kind==='materials'?' × '+amount(a.quantity):'')+(classes[a.class_id]?' · '+ui(classes[a.class_id]):'');}
function row(a){const item=node('article',null,'tb-market-row');const text=node('div',null,'tb-market-info');text.append(node('b',label(a)));if(a.kind==='equipment')text.append(node('small',ui("Обычная · уровень 1")));item.append(artwork(a),text);return{item,text};}
function clock(){if(!panel)return;const now=serverTime+Math.max(0,performance.now()-origin);for(const b of panel.querySelectorAll('[data-market-until]')){const t=Math.max(0,Math.ceil((Number(b.dataset.marketUntil)-now)/1000));b.textContent=t?ui("Отменить · ")+Math.floor(t/60)+':'+String(t%60).padStart(2,'0'):ui("Срок истёк");b.disabled=busy||!t;}}
function render(){
 if(!panel||!model)return;const body=panel.querySelector('[data-market-body]');body.replaceChildren();if(!model.enabled){body.append(node('p',ui("Рынок недоступен. Ни один предмет не изменён.")));return;}
 const silver=(model.wallets||[]).reduce((n,x)=>n+Number(x.silver||0),0);panel.querySelector('[data-market-wallet]').textContent=amount(silver)+ui(" торгового серебра");
 const claim=panel.querySelector('[data-market-claim]');claim.replaceChildren(node('p',model.claimed?ui("Набор недели уже получен."):model.can_claim?ui("Победа подтверждена сервером. Забери набор недели."):ui("Победи в рейтинговом испытании недели, чтобы открыть торговый набор.")));
 if(model.can_claim)claim.append(btn(ui("Получить 100 торгового серебра · 20 ядер · кольцо"),'claim'));else if(!model.claimed&&w.TowerboundReworkUI?.openGuildLeaguePractice)claim.append(btn(ui("К недельному испытанию"),'weekly'));
 for(const b of panel.querySelectorAll('[data-market-tab]')){b.setAttribute('aria-selected',String(b.dataset.marketTab===tab));b.classList.toggle('is-active',b.dataset.marketTab===tab);}
 if(tab==='offers'){
  const offers=model.listings||[];if(!offers.length)body.append(node('p',ui("Пока нет лотов игроков. После победы недели можно выставить собственный набор.")));
  for(const a of offers){const{item,text}=row(a);text.append(node('small',amount(a.price)+ui(" торгового серебра")+(a.mine?ui(" · твой лот"):'')));const b=btn(a.mine?ui("Снять лот"):ui("Купить"),''+(a.mine?'cancel':'buy'),a.id);b.disabled=busy||(!a.mine&&silver<Number(a.price));item.append(b);body.append(item);}
 }else if(tab==='stock'){
  const rows=model.assets||[];if(!rows.length)body.append(node('p',ui("На торговом складе ничего нет. Обычный рюкзак не является торговым складом.")));
  for(const a of rows){const{item,text}=row(a);if(a.escrow){text.append(node('small',ui("Зарезервировано в лоте")));item.append(node('span',ui("На продаже"),'tb-market-tag'));}else{
   const action=node('div',null,'tb-market-stock-actions'),price=node('input');price.type='number';price.min='1';price.max='1000000';price.step='1';price.inputMode='numeric';price.placeholder=ui("Цена");price.setAttribute('aria-label',ui("Цена: ")+label(a));price.dataset.marketPrice=a.id;
   action.append(price,btn(ui("Выставить"),'list',a.id),btn(ui("Забрать в рюкзак"),'redeem',a.id));item.append(action);
  }body.append(item);}
 }else{
  const rows=model.transactions||[];if(!rows.length)body.append(node('p',ui("Покупок и продаж ещё нет.")));
  for(const a of rows){const item=node('article',null,'tb-market-history'),text=node('div');text.append(node('b',a.item_name||ui("Предмет")),node('small',(a.seller?ui("Продано"):ui("Куплено"))+' · '+amount(a.price)+ui(" серебра")+(a.status==='reversed'?ui(" · отменено"):'')));item.append(text);if(a.seller&&a.status==='sold'){const b=btn(ui("Отменить"),'reverse',a.id);b.dataset.marketUntil=String(Date.parse(a.expires_at));item.append(b);}body.append(item);}
 }
 clock();for(const b of panel.querySelectorAll('header button,nav button,[data-market-action=refresh]'))b.disabled=busy;if(busy)for(const b of panel.querySelectorAll('button,input'))b.disabled=true;
}
async function load(scope=context){
 // A response belongs to the exact open market and latest read, not to
 // whichever account or hero happens to be active when it arrives.
 if(!panel||!current(scope))return false;const sequence=++loadSequence,live=()=>!!panel&&current(scope)&&sequence===loadSequence;
 status(ui("Проверяем рынок…"));
 try{const next=await rpc('tb_player_market_state',{},scope);if(!live())return false;model=next;serverTime=Date.parse(model.server_time);origin=performance.now();render();status('');return true;}
 catch(e){if(!live())return false;status(explain(e));throw e;}
}
function ask(action,params,message,source){if(!panel||busy)return;confirmation={action,params,source};const box=panel.querySelector('[data-market-confirm]');box.replaceChildren(node('p',message),btn(ui("Подтвердить"),'yes'),btn(ui("Назад"),'no'));box.hidden=false;box.querySelector('[data-market-action=no]').focus();}
function clear(){confirmation=null;const box=panel?.querySelector('[data-market-confirm]');if(box){box.hidden=true;box.replaceChildren();}}
async function operation(action,args){const scope=context;if(!current(scope)||busy)return;if(pendingOperations.has(scope.uid)){clear();status(ui("Рынок занят. Повтори позже."));return;}pendingOperations.set(scope.uid,scope);clear();busy=true;loadSequence++;render();status(ui("Выполняем операцию на сервере…"));let ok=false;
 try{
  if(['claim','buy','redeem'].includes(action)){
   if(scope.prepare&&scope.prepare()===false)throw Error('Не удалось записать локальный прогресс.');
   if(await scope.cloud.flushSave()!==true)throw Error('Облако ещё не подтвердило прогресс.');
   if(!current(scope))throw Error('CHARACTER_SCOPE');
  }
  if(action==='redeem'){const rev=Number(scope.cloud.revision);if(!Number.isSafeInteger(rev)||rev<1)throw Error('SAVE_CONFLICT');args.p_expected_revision=rev;}
  await rpc('tb_player_market_'+action,{...args,p_request_id:uuid()},scope);
  if(action==='redeem'){try{await scope.cloud.refreshFromServer();if(!current(scope))throw Error('CHARACTER_SCOPE');}catch(e){throw Error('Сервер принял доставку. Синхронизируй облако; не повторяй операцию. '+explain(e));}}
  ok=true;if(await load(scope)&&current(scope))status(ui("Готово."));
 }catch(e){if(current(scope))status(explain(e));}finally{if(pendingOperations.get(scope.uid)===scope)pendingOperations.delete(scope.uid);if(context!==scope)return;busy=false;if(!current(scope)){close();return;}render();if(!ok){if(action==='list'){const price=Array.from(panel?.querySelectorAll('[data-market-price]')||[]).find(x=>x.dataset.marketPrice===args.p_asset_id);if(price)price.value=String(args.p_price);}panel?.querySelector('[data-market-status]')?.focus();}}
}
function click(e){const b=e.target.closest('button');if(!b||busy)return;
 if(confirmation&&!['yes','no','close'].includes(b.dataset.marketAction))return;
 const askFrom=(...args)=>ask(...args,b);
 if(b.dataset.marketTab){clear();tab=b.dataset.marketTab;render();return;}
 const action=b.dataset.marketAction,id=b.dataset.marketId;if(!action)return;
 if(action==='close'){close();return;}if(action==='weekly'){close();w.TowerboundReworkUI?.openGuildLeaguePractice?.();return;}if(action==='refresh'){clear();load().catch(()=>{});return;}
 if(action==='yes'){const c=confirmation;if(c)operation(c.action,c.params);return;}
 if(action==='no'){const source=confirmation?.source;clear();if(source?.isConnected)source.focus();return;}
 if(action==='claim'){askFrom('claim',{p_character_id:context.cid},ui("Получить набор за проверенную победу недели? Один раз на весь аккаунт. Кольцо класса выбранного героя."));return;}
 const a=(model?.listings||[]).find(x=>x.id===id),s=(model?.assets||[]).find(x=>x.id===id),t=(model?.transactions||[]).find(x=>x.id===id);
 if(action==='buy'&&a)askFrom('buy',{p_listing_id:id,p_character_id:context.cid},ui("Купить ")+label(a)+ui(" за ")+amount(a.price)+ui(" торгового серебра? Продавец может отменить продажу 10 минут, пока оба ресурса доступны."));
 if(action==='cancel'&&a)askFrom('cancel',{p_listing_id:id},ui("Снять лот и вернуть его на торговый склад?"));
 if(action==='list'&&s){const field=Array.from(panel.querySelectorAll('[data-market-price]')).find(x=>x.dataset.marketPrice===id),price=Number(field?.value);if(!Number.isInteger(price)||price<1||price>1000000){status(ui("Укажи целую цену от 1 до 1 000 000."));field?.focus();return;}const fee=Math.min(price-1,Math.ceil(price*.05));askFrom('list',{p_asset_id:id,p_price:price},ui("Выставить ")+label(s)+ui(" за ")+amount(price)+ui("? После продажи получишь ")+amount(price-fee)+ui(" (комиссия 5%, округляется вверх)."));}
 if(action==='redeem'&&s)askFrom('redeem',{p_asset_id:id,p_character_id:context.cid},ui("Забрать ")+label(s)+ui(" в рюкзак выбранного героя? Обратного переноса на рынок нет."));
 if(action==='reverse'&&t)askFrom('reverse',{p_transaction_id:id},ui("Отменить продажу и вернуть предмет, если товар у покупателя и хватает серебра для возврата?"));
}
function close(force=false){if(busy&&!force)return;loadSequence++;busy=false;clearInterval(timer);timer=null;try{panel?.close();}catch(_){}panel?.remove();panel=null;model=null;context=null;confirmation=null;if(opener?.isConnected)opener.focus();opener=null;}
function open(prepare,source){if(panel)return;opener=source||d.activeElement;panel=node('dialog',null,'tb-player-market');panel.setAttribute('aria-label',ui("Рынок игроков"));
 const header=node('header'),title=node('h2',ui("Рынок игроков")),closeButton=btn('×','close');closeButton.setAttribute('aria-label',ui("Закрыть"));header.append(title,closeButton);
 const wallet=node('strong',ui("Торговое серебро: —"));wallet.dataset.marketWallet='1';const desc=node('p',ui("Серверный торговый склад аккаунта. Торговое серебро не связано с обычным или донатным. Обычные вещи и серебро нельзя вносить на рынок. Доставленный предмет нельзя вернуть на склад."));
 const claim=node('section',null,'tb-market-claim');claim.dataset.marketClaim='1';
 const nav=node('nav');nav.setAttribute('role','tablist');for(const[k,n]of [['offers',ui("Лоты")],['stock',ui("Мой склад")],['history',ui("История")]]){const b=node('button',n);b.type='button';b.dataset.marketTab=k;b.setAttribute('role','tab');nav.append(b);}
 const st=node('p');st.dataset.marketStatus='1';st.setAttribute('role','status');st.tabIndex=-1;const body=node('section');body.dataset.marketBody='1';const confirm=node('section',null,'tb-market-confirm');confirm.dataset.marketConfirm='1';confirm.hidden=true;
 panel.append(header,wallet,desc,claim,nav,st,confirm,body,btn(ui("Обновить"),'refresh'));panel.addEventListener('click',click);panel.addEventListener('cancel',e=>{e.preventDefault();close();});
 d.body.append(panel);try{panel.showModal();}catch(_){panel.setAttribute('open','');}panel.querySelector('button').focus();tab='offers';
 if(!available()){status(ui("Рынок доступен после входа и синхронизации облачного героя."));return;}
 context={cloud:cloud(),uid:cloud().session.user.id,cid:hero(),prepare};timer=setInterval(clock,1000);load().catch(()=>{});
}
function retireChangedOwner(){if(!panel||!context||current(context))return;context.invalidated=true;close(true);}
w.addEventListener('towerbound-auth-change',()=>{if(!panel)return;if(!busy)close();else retireChangedOwner();});
w.addEventListener('towerbound-cloud-restore',retireChangedOwner);
w.TowerboundPlayerMarket=Object.freeze({open,buttonMarkup:()=>'<button type="button" class="tb-player-market-entry" data-action="player-market-open">'+ui('РЫНОК ИГРОКОВ')+' <span>'+ui('Торговое серебро')+'</span></button>'});
})(window);

