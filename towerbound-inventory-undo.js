/* Same-account server receipt UI. Client never restores or credits an item.
   The authenticated RPC atomically changes canonical cloud save and receipt. */
(function(w){
'use strict';
const d=w.document,OPEN='data-inventory-undo-open';
let panel=null,waiter=null,busy=false,tick=null,serial=0;
const cloud=()=>w.TowerboundCloud,hero=()=>w.TowerboundRework?.state?.activeCharacterId;
function available(){const c=cloud();return !!(c?.configured&&c?.signedIn&&c?.savesReady&&c?.client?.rpc&&c?.session?.user?.id&&hero());}
function context(cid){const c=cloud(),uid=c?.session?.user?.id;if(!available()||hero()!==cid)throw Error('Для отмены разбора требуется синхронизированный выбранный герой');return{cloud:c,uid,cid};}
function still(ctx){if(cloud()!==ctx.cloud||cloud()?.session?.user?.id!==ctx.uid||hero()!==ctx.cid)throw Error('Аккаунт или герой изменился. Операция не повторялась.');}
function uuid(){if(w.crypto?.randomUUID)return w.crypto.randomUUID();const a=new Uint8Array(16);w.crypto.getRandomValues(a);a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const h=[...a].map(x=>x.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);}
const messages={
 UNDO_EXPIRED:'10 минут истекли. Вернуть предмет уже нельзя.',
 REFUND_RESOURCES_UNAVAILABLE:'Полученные материалы потрачены. Вернуть предмет нельзя.',
 REFUND_REWARD_CLAIMED:'Награда за этот разбор уже получена. Двойная награда недопустима.',
 REFUND_PROGRESS_CHANGED:'Счётчики или неделя заданий изменились; безопасная отмена недоступна.',
 RECEIPT_NOT_AVAILABLE:'Операция уже отменена или недоступна выбранному герою.',
 ITEM_NOT_AVAILABLE:'Предмет недоступен для облачной отмены.',
 ITEM_PROTECTED:'Этот предмет защищён от разбора.',
 DISPOSED_ITEM_REAPPEARED:'Обнаружено устаревшее сохранение. Выбери актуальную облачную версию.',
 SAVE_CONFLICT:'Облачная версия изменилась. Сначала синхронизируй прогресс.',
 SAVE_BUSY:'Облако занято. Повтори после синхронизации.',
 CHARACTER_SCOPE:'Выбранный персонаж изменился.',
 INVENTORY_NOT_AVAILABLE:'Операция доступна только между боями.',
 CONFIRM_REQUIRED:'Нужно подтвердить разбор ценного предмета.'
};
function explain(error){
 const m=String(error?.message||error||'');
 for(const [key,value] of Object.entries(messages))if(m.includes(key))return value;
 if(error?.code==='PGRST202'||error?.code==='42883'||/Could not find the function/i.test(m))return 'Облачная отмена ещё недоступна. Предмет не изменён.';
 if(error?.code==='CLOUD_REQUEST_TIMEOUT'||error?.code==='UNDO_TIMEOUT'||/network|fetch|aborterror|timeout/i.test(m))return 'Связь прервалась. Проверь журнал операций и облачное сохранение; не повторяй разбор вслепую.';
 return m||'Операция недоступна.';
}
async function rpc(ctx,name,params){
 still(ctx);
 const controller=new AbortController();let timeout;
 try{
  let req=ctx.cloud.inventoryUndoRpc?ctx.cloud.inventoryUndoRpc(name,params):ctx.cloud.client.rpc(name,params);if(typeof req?.abortSignal==='function')req=req.abortSignal(controller.signal);
  const result=await Promise.race([Promise.resolve(req),new Promise((_,reject)=>{timeout=setTimeout(()=>{controller.abort();reject(Object.assign(Error('UNDO_TIMEOUT'),{code:'UNDO_TIMEOUT'}));},20000);})]);
  still(ctx);
  if(result?.error)throw result.error;
  if(!result?.data||typeof result.data!=='object')throw Error('Некорректный ответ журнала');
  return result.data;
 }finally{clearTimeout(timeout);}
}
function node(tag,text){const e=d.createElement(tag);if(text!=null)e.textContent=String(text);return e;}
function show(e){d.body.append(e);if(typeof e.showModal==='function'){try{e.showModal();return;}catch(_){}}e.setAttribute('open','');}
function closeElement(e){if(!e)return;try{if(e.open)e.close();}catch(_){}e.remove();}
function lock(title){
 if(busy)throw Error('Операция уже выполняется');
 busy=true;
 if(panel){for(const b of panel.querySelectorAll('button'))b.disabled=true;return;}
 const dlg=node('dialog');dlg.className='tb-inventory-undo-wait';dlg.setAttribute('aria-label',title);dlg.addEventListener('cancel',e=>e.preventDefault());dlg.append(node('b',title),node('p','Синхронизация с облаком…'));waiter=dlg;show(dlg);
}
function unlock(){
 busy=false;closeElement(waiter);waiter=null;
 if(panel){panel.querySelector('[data-inventory-undo-close]')?.removeAttribute('disabled');panel.querySelector('[data-inventory-undo-refresh]')?.removeAttribute('disabled');refreshClock();}
}
async function transact(ctx,name,args,prepare){
 still(ctx);if(prepare&&prepare()===false)throw Error('Локальное сохранение не записано. Предмет не изменён.');
 if(await ctx.cloud.flushSave()!==true)throw Error('Облако ещё не подтвердило локальный прогресс. Операция отменена.');
 still(ctx);
 const revision=Number(ctx.cloud.revision);if(!Number.isSafeInteger(revision)||revision<1)throw Error('Облачная версия не подтверждена');
 const r=await rpc(ctx,name,{...args,p_expected_revision:revision,p_request_id:uuid()});
 // This is the only success path. Never locally simulate a server receipt.
 // refreshFromServer owns cloud CAS reconciliation; it must not discard newer
 // local progress or select a conflict source on behalf of the player.
 try{still(ctx);await ctx.cloud.refreshFromServer();still(ctx);}catch(e){throw Error('Сервер принял операцию. Требуется синхронизация облака; не повторяй разбор. '+explain(e));}
 return r;
}
async function salvage(cid,itemId,confirmed,prepare){
 const ctx=context(cid);lock('Разбор с возможностью отмены');
 try{return await transact(ctx,'tb_inventory_salvage',{p_character_id:cid,p_item_id:itemId,p_confirmed:confirmed===true},prepare);}
 catch(e){throw Error(explain(e));}finally{unlock();}
}
let origin=0,serverTime=0;
function refreshClock(){
 if(!panel)return;
 const now=serverTime+Math.max(0,performance.now()-origin);
 for(const b of panel.querySelectorAll('[data-inventory-undo-id]')){
  const left=Math.max(0,Math.ceil((Number(b.dataset.until)-now)/1000));
  b.disabled=busy||!left;
  b.textContent=left?'Вернуть · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'Срок истёк';
 }
}
function status(text){if(panel)panel.querySelector('[data-inventory-undo-status]').textContent=text;}
function setRows(rows,time){
 if(!panel)return;
 serverTime=Date.parse(time);origin=performance.now();
 const list=panel.querySelector('[data-inventory-undo-list]');list.replaceChildren();
 if(!Number.isFinite(serverTime)){status('Серверное время недоступно');return;}
 if(!Array.isArray(rows)||!rows.length){list.append(node('p','Нет недавних разборов, которые можно отменить.'));return;}
 for(const r of rows.slice(0,30)){
  if(r?.status!=='applied'||!r.receipt_id||!Number.isFinite(Date.parse(r.expires_at)))continue;
  const row=node('article');row.append(node('b',r.item_name||'Предмет'),node('small','Будет возвращён исходный предмет. Списание: '+Number(r.quantity)+' ядер монстра.'));
  const b=node('button','Вернуть');b.type='button';b.dataset.inventoryUndoId=r.receipt_id;b.dataset.until=String(Date.parse(r.expires_at));row.append(b);list.append(row);
 }
 refreshClock();
}
async function load(){
 const cur=++serial;if(!panel)return;
 if(!available()){status('Облачная отмена доступна после входа и синхронизации.');panel.querySelector('[data-inventory-undo-list]').replaceChildren();return;}
 const ctx=context(hero());status('Проверяем операции на сервере…');
 try{const r=await rpc(ctx,'tb_inventory_undo_receipts',{p_character_id:ctx.cid});if(cur!==serial||!panel)return;status(r.enabled?'':'Журнал недоступен.');setRows(r.rows,r.server_time);}
 catch(e){if(cur===serial&&panel){status(explain(e));panel.querySelector('[data-inventory-undo-list]').replaceChildren();}}
}
async function undo(id){
 const ctx=context(hero());lock('Отмена разбора');status('Возвращаем предмет на сервере…');
 try{await transact(ctx,'tb_inventory_undo',{p_character_id:ctx.cid,p_receipt_id:id});await load();status('Предмет возвращён. Материалы списаны.');}
 catch(e){status(explain(e));}finally{unlock();}
}
function close(){if(busy)return;++serial;clearInterval(tick);tick=null;closeElement(panel);panel=null;}
function open(){
 if(panel||busy)return;
 panel=node('dialog');panel.className='tb-inventory-undo-dialog';panel.setAttribute('aria-label','Отмена разбора');
 const head=node('header'),title=node('h3','Недавний разбор'),x=node('button','×');x.type='button';x.dataset.inventoryUndoClose='1';x.setAttribute('aria-label','Закрыть');head.append(title,x);
 const desc=node('p','Отмена действует 10 минут после облачного разбора. Предмет возвращается только при наличии всех полученных материалов. Автоматический и старый локальный разбор не входят в журнал.');
 const st=node('p');st.dataset.inventoryUndoStatus='1';st.setAttribute('role','status');
 const list=node('section');list.dataset.inventoryUndoList='1';
 const retry=node('button','Обновить журнал');retry.type='button';retry.dataset.inventoryUndoRefresh='1';
 panel.append(head,desc,st,list,retry);panel.addEventListener('cancel',e=>{e.preventDefault();close();});
 panel.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||busy)return;
  if(b.hasAttribute('data-inventory-undo-close'))close();
  else if(b.hasAttribute('data-inventory-undo-refresh'))load();
  else if(b.dataset.inventoryUndoId)undo(b.dataset.inventoryUndoId).catch(error=>status(explain(error)));
 });
 show(panel);tick=setInterval(refreshClock,1000);load().catch(error=>status(explain(error)));
}
d.addEventListener('click',e=>{const b=e.target?.closest?.('['+OPEN+']');if(!b)return;e.preventDefault();e.stopPropagation();open();});
w.addEventListener('towerbound-auth-change',()=>{if(panel&&!busy)close();});
w.TowerboundInventoryUndo=Object.freeze({available,salvage,open,buttonMarkup:()=>'<button type="button" '+OPEN+'="1">ОТМЕНА РАЗБОРА</button>'});
})(window);
