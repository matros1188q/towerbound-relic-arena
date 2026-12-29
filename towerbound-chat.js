/* Towerbound chat hub: world, general, guild and private messages.
 * Opens from the round chat button on the map screen (left side, mirroring Lira).
 * Cloud channels use Supabase RPCs; when the server or account is unavailable the
 * client keeps messages on this device so the panel still works offline.
 */
(()=>{
'use strict';
if(window.__TB_CHAT_HUB_V1__)return;window.__TB_CHAT_HUB_V1__=true;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>document.querySelector(s);
const CHAT_EN=Object.freeze({
 "Мир": "World",
 "Общий": "General",
 "Гильдия": "Guild",
 "Личные": "Private",
 "Ты": "You",
 "Чат Башни": "Tower chat",
 "TOWERBOUND · ОБЩЕНИЕ": "TOWERBOUND · CHAT",
 "Закрыть чат": "Close chat",
 "Каналы чата": "Chat channels",
 "К списку диалогов": "Back to conversations",
 "Личный диалог": "Private chat",
 "Обновить": "Refresh",
 "Отправить": "Send",
 "Написать в чат гильдии…": "Write to guild…",
 "Написать сообщение…": "Write a message…",
 "Написать сообщение": "Write a message",
 "Пока нет собеседников. Добавь друзей или зайди в общий чат — там появятся ники игроков.": "No conversations yet. Add friends or visit general chat to find other players.",
 "В чате гильдии пока тихо.": "Guild chat is quiet for now.",
 "Войди в игровой аккаунт, чтобы видеть сообщения других игроков.": "Sign in to see messages from other players.",
 "Серверный чат ещё не настроен — сообщения видны только на этом устройстве.": "Server chat is not set up yet. Messages are only visible on this device.",
 "Пока сообщений нет. Напиши первым!": "No messages yet. Be the first to write!",
 "Выбери собеседника, чтобы открыть диалог.": "Choose a player to open a conversation.",
 "Войди в игровой аккаунт, чтобы писать другим игрокам. Пока доступны только диалоги на этом устройстве.": "Sign in to message other players. Only local conversations are available for now.",
 "Нужен рупор для сообщения в мир": "Megaphone required",
 "Для мирового чата нужен рупор: 1 рупор = 1 сообщение. Рупор продаётся в магазине алмазов за 20 алмазов.": "World chat requires a megaphone: 1 megaphone = 1 message. Available in the diamond shop for 20 diamonds.",
 "В МАГАЗИН": "SHOP",
 "Рупоров: ": "Megaphones: ",
 " · одно сообщение в мир тратит 1 рупор.": " · Each world message costs 1 megaphone.",
 "Без аккаунта сообщение увидят только на этом устройстве.": "Without an account, messages are visible only on this device.",
 "Сервер чата недоступен — сообщение сохранится локально.": "Chat server unavailable. The message will be saved locally.",
 "Можно писать через ": "You can write in ",
 " с. Ограничение — одно сообщение раз в 10 секунд.": " s. Limit: one message every 10 seconds.",
 "Общий чат · одно сообщение раз в 10 секунд.": "General chat · one message every 10 seconds.",
 "Нужен игровой аккаунт": "A game account is required",
 "Войди в игровой аккаунт, чтобы читать и писать в чат гильдии.": "Sign in to read and write in guild chat.",
 "Чат гильдии недоступен": "Guild chat unavailable",
 "Ты не в гильдии": "Not in a guild",
 "Ты не состоишь в гильдии. Вступи в гильдию в разделе «Гильдия», чтобы открыть чат.": "Join a guild in the Guild section to unlock chat.",
 " · одно сообщение раз в 5 секунд.": " · one message every 5 seconds.",
 "Без аккаунта диалог сохраняется только на этом устройстве.": "Without an account, conversations are saved only on this device.",
 "Отправка…": "Sending…",
 "Открыть чат": "Open chat",
 "Чат": "Chat",
 "Написать ": "Write to ",
 "Начни диалог с ": "Start a conversation with ",
 "Личный диалог с ": "Private chat with ",
 "Сначала войди в игровой аккаунт.": "Sign in to your game account first.",
 "Слишком часто. Подожди немного перед следующим сообщением.": "Too many messages. Wait before sending another.",
 "Сообщение должно содержать от 1 до 500 символов.": "Messages must be 1–500 characters.",
 "Неизвестный канал чата.": "Unknown chat channel.",
 "Нельзя отправить сообщение самому себе.": "You cannot message yourself.",
 "Ты не состоишь в гильдии.": "You are not in a guild.",
 "Чат гильдии недоступен: сервер не обновлён.": "Guild chat unavailable: the server has not been updated.",
 "Введи текст сообщения.": "Enter a message.",
 "Для мирового чата нужен рупор.": "World chat requires a megaphone.",
 "Ошибка": "Error",
 "Открой магазин из нижнего меню и выбери «VIP магазин».": "Open the shop from the bottom menu and choose VIP Shop."
});
const ui=s=>window.TowerboundLocale?.getLanguage?.()==='en'?(Object.prototype.hasOwnProperty.call(CHAT_EN,s)?CHAT_EN[s]:s):s;
const STORE_KEY='tb-chat-v1';
const COOLDOWN_MS=10000;
const TABS=[['world','Мир'],['general','Общий'],['guild','Гильдия'],['pm','Личные']];
const state={open:false,tab:'general',peer:null,notice:'',net:{world:'',general:''},messages:{world:[],general:[],guild:[]},guild:{signedIn:false,member:false,chat:[],error:''},pm:{},threads:[],friends:[],refreshing:false,scrollNext:false};
let store=loadStore(),orb=null,panel=null,pollTimer=0,coolTimer=0;

const drafts=new Map(),pending=new Set();
let releaseViewport,refreshQueued=false;
const draftKey=()=>JSON.stringify([myUid(),activeChar()?.id,state.tab,state.peer]);
function loadStore(){
 try{const v=JSON.parse(localStorage.getItem(STORE_KEY)||'{}')||{};return{v:1,local:v.local&&typeof v.local==='object'?v.local:{world:[],general:[],pm:{}},contacts:v.contacts&&typeof v.contacts==='object'?v.contacts:{},generalAt:Number(v.generalAt)||0};}catch(e){return{v:1,local:{world:[],general:[],pm:{}},contacts:{},generalAt:0};}
}
function saveStore(){try{localStorage.setItem(STORE_KEY,JSON.stringify(store));}catch(e){}}
function ensureStore(){store.local=store.local&&typeof store.local==='object'?store.local:{};store.local.world=Array.isArray(store.local.world)?store.local.world:[];store.local.general=Array.isArray(store.local.general)?store.local.general:[];store.local.pm=store.local.pm&&typeof store.local.pm==='object'?store.local.pm:{};store.contacts=store.contacts&&typeof store.contacts==='object'?store.contacts:{};}
ensureStore();

function cloud(){return window.TowerboundCloud||null;}
function signedIn(){const c=cloud();return !!(c&&c.signedIn&&c.client);}
function myUid(){const c=cloud();return c?.session?.user?.id?String(c.session.user.id):'local';}
function activeChar(){const e=window.TowerboundRework,s=e?.state;if(!s)return null;return (s.characters||[]).find(c=>c.id===s.activeCharacterId)||s.characters?.[0]||null;}
function myName(){return String(activeChar()?.name||'Герой').trim()||'Герой';}
function isUuid(v){return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v||''));}
async function rpc(name,args){const c=cloud();if(!c||!c.signedIn||!c.client)throw new Error('AUTH_REQUIRED');const{data,error}=await c.client.rpc(name,args||{});if(error)throw error;return data;}
function isMissing(e){const m=String(e?.message||e||'');return e?.code==='PGRST202'||/could not find the function|schema cache|does not exist/i.test(m);}
function errText(e){
 const m=String(e?.message||e||'Ошибка');
 if(m.includes('AUTH_REQUIRED'))return 'Сначала войди в игровой аккаунт.';
 if(m.includes('CHAT_COOLDOWN')||m.includes('CHAT_RATE'))return 'Слишком часто. Подожди немного перед следующим сообщением.';
 if(m.includes('CHAT_LENGTH'))return 'Сообщение должно содержать от 1 до 500 символов.';
 if(m.includes('CHAT_CHANNEL'))return 'Неизвестный канал чата.';
 if(m.includes('PM_TARGET'))return 'Нельзя отправить сообщение самому себе.';
 if(m.includes('NOT_IN_GUILD'))return 'Ты не состоишь в гильдии.';
 if(m.includes('MESSAGE_LENGTH'))return 'Сообщение должно содержать от 1 до 500 символов.';
 return m;
}
function toast(msg){try{if(typeof window.TowerboundToast==='function'){window.TowerboundToast(msg);return;}}catch(e){}state.notice=msg;paintHint();}
function timeLabel(ms){const d=new Date(Number(ms)||Date.now());return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');}

/* --- megaphone inventory helpers --- */
function hornItems(){const c=activeChar();return (c?.bag||[]).filter(x=>x&&(x.itemId==='megaphone'||x.type==='megaphone'));}
function hornCount(){return hornItems().reduce((n,x)=>n+Math.max(1,Number(x.quantity)||1),0);}
function useHorn(){
 const bag=activeChar()?.bag;if(!Array.isArray(bag))return false;
 const i=bag.findIndex(x=>x&&(x.itemId==='megaphone'||x.type==='megaphone'));if(i<0)return false;
 const item=bag[i],qty=Math.max(1,Number(item.quantity)||1);
 if(qty>1)item.quantity=qty-1;else bag.splice(i,1);
 try{window.saveTowerboundRework?.();}catch(e){}
 return true;
}
function cooldownRemain(){return Math.max(0,COOLDOWN_MS-(Date.now()-(Number(store.generalAt)||0)));}

/* --- cloud sync --- */
function collectContacts(rows){let changed=false;for(const m of rows){if(!m.uid||m.uid===myUid())continue;if(!store.contacts[m.uid]){store.contacts[m.uid]={name:m.nickname||'Игрок'};changed=true;}else if(m.nickname&&store.contacts[m.uid].name!==m.nickname){store.contacts[m.uid].name=m.nickname;changed=true;}}return changed;}
async function refreshChannel(channel){
 if(!signedIn()){state.net[channel]='offline';return;}
 try{
  const rows=await rpc('tb_chat_history',{p_channel:channel,p_limit:60});
  state.net[channel]='';
  state.messages[channel]=(Array.isArray(rows)?rows:[]).map(r=>({id:'s'+r.id,nickname:r.nickname||'Игрок',body:r.body||'',at:Date.parse(r.created_at)||Date.now(),mine:String(r.user_id)===myUid(),uid:r.user_id?String(r.user_id):''}));
  if(collectContacts(state.messages[channel]))saveStore();
 }catch(e){
  if(isMissing(e))state.net[channel]='missing';
  else{state.net[channel]='error';state.messages[channel]=[];state.notice=errText(e);}
 }
}
async function refreshGuild(){
 if(!signedIn()){state.guild={signedIn:false,member:false,chat:[],error:''};return;}
 try{
  const s=await rpc('tb_guild_snapshot');
  state.guild={signedIn:true,member:!!s?.member,chat:Array.isArray(s?.chat)?s.chat:[],guildName:s?.guild?.name||'',error:''};
 }catch(e){state.guild={signedIn:true,member:false,chat:[],error:isMissing(e)?'Чат гильдии недоступен: сервер не обновлён.':errText(e)};}
}
async function refreshContacts(){
 if(!signedIn()){state.threads=[];state.friends=[];return;}
 try{
  const [f,t]=await Promise.all([rpc('tb_friend_list').catch(()=>null),rpc('tb_pm_threads').catch(()=>null)]);
  if(Array.isArray(f))state.friends=f;
  if(Array.isArray(t))state.threads=t;
 }catch(e){}
}
async function refreshThread(peer){
 if(!signedIn()||!isUuid(peer))return;
 try{
  const rows=await rpc('tb_pm_history',{p_other:peer,p_limit:80});
  state.pm[peer]=(Array.isArray(rows)?rows:[]).map(r=>({id:'p'+r.id,nickname:r.sender_name||'Игрок',body:r.body||'',at:Date.parse(r.created_at)||Date.now(),mine:String(r.sender_id)===myUid()}));
 }catch(e){if(!isMissing(e))state.notice=errText(e);}
}
async function refreshActive(full){
 if(state.refreshing){refreshQueued=true;return}state.refreshing=true;
 try{
  if(state.tab==='world'||state.tab==='general')await refreshChannel(state.tab);
  else if(state.tab==='guild')await refreshGuild();
  else if(state.tab==='pm'){await refreshContacts();if(state.peer)await refreshThread(state.peer);}
  if(state.open){
   const peerTitle=panel?.querySelector('.tb-chat-thread-head b');
   if(peerTitle&&state.peer)peerTitle.textContent=peerName(state.peer);
   paintLog();paintHint();
  }
 }finally{state.refreshing=false;if(refreshQueued&&state.open){refreshQueued=false;refreshActive(false)}}
}

/* --- sending --- */
function localPush(channel,body,peer){
 ensureStore();
 const msg={id:'l'+Date.now()+Math.random().toString(36).slice(2,6),nickname:myName(),body,at:Date.now(),mine:true,local:true};
 if(channel==='pm'){const p=store.local.pm[peer]||(store.local.pm[peer]=[]);p.push(msg);if(p.length>100)p.splice(0,p.length-100);}
 else{const list=store.local[channel];list.push(msg);if(list.length>100)list.splice(0,list.length-100);}
 saveStore();
}
async function sendChannel(channel,raw){
 const body=String(raw||'').trim();
 if(!body){state.notice='Введи текст сообщения.';paintHint();return false;}
 if(body.length>500){state.notice='Сообщение должно содержать от 1 до 500 символов.';paintHint();return false;}
 if(channel==='world'&&hornCount()<=0){state.notice='Для мирового чата нужен рупор.';paintHint();return false;}
 if(channel==='general'){const remain=cooldownRemain();if(remain>0){state.notice='Можно писать через '+Math.ceil(remain/1000)+' с.';paintHint();return false;}}
 state.notice='';
 if(signedIn()){
  try{await rpc('tb_chat_send',{p_channel:channel,p_body:body});}
  catch(e){
   if(!isMissing(e)){state.notice=errText(e);paintHint();return false;}
   localPush(channel,body);state.net[channel]='missing';
   if(channel==='world')useHorn();else store.generalAt=Date.now();
   saveStore();state.scrollNext=true;await refreshActive(false);return true;
  }
  if(channel==='world')useHorn();else store.generalAt=Date.now();
  saveStore();
 }else{
  localPush(channel,body);
  if(channel==='world')useHorn();else store.generalAt=Date.now();
  saveStore();state.net[channel]='offline';
 }
 state.scrollNext=true;await refreshActive(false);return true;
}
async function sendGuild(raw){
 const body=String(raw||'').trim();
 if(!body){state.notice='Введи текст сообщения.';paintHint();return false;}
 if(!signedIn()){state.notice='Сначала войди в игровой аккаунт.';paintHint();return false;}
 state.notice='';
 try{await rpc('tb_guild_send_message',{p_body:body});}
 catch(e){state.notice=errText(e);paintHint();return false;}
 state.scrollNext=true;await refreshActive(false);return true;
}
async function sendPm(raw){
 const sender=myUid(),hero=activeChar()?.id;
 const body=String(raw||'').trim(),peer=state.peer;
 if(!peer){return false;}
 if(!body){state.notice='Введи текст сообщения.';paintHint();return false;}
 if(body.length>500){state.notice='Сообщение должно содержать от 1 до 500 символов.';paintHint();return false;}
 state.notice='';
 if(signedIn()&&isUuid(peer)){
  try{await rpc('tb_pm_send',{p_to:peer,p_body:body});}
  catch(e){
   if(!isMissing(e)){state.notice=errText(e);paintHint();return false;}
   if(sender!==myUid()||hero!==activeChar()?.id)return false;
   localPush('pm',body,peer);
  }
 }else localPush('pm',body,peer);
 state.scrollNext=true;await refreshActive(false);return true;
}

/* --- view helpers --- */
function channelMessages(channel){
 const cloudRows=state.messages[channel]||[],localRows=store.local[channel]||[];
 return cloudRows.concat(localRows).sort((a,b)=>(a.at||0)-(b.at||0));
}
function guildMessages(){
 const mine=myName();
 return (state.guild.chat||[]).map((m,i)=>({id:'g'+(m.id??i),nickname:m.nickname||'Игрок',body:m.body||'',at:Date.parse(m.created_at)||Date.now(),mine:(m.nickname||'')===mine}));
}
function threadMessages(peer){
 const cloudRows=state.pm[peer]||[],localRows=store.local.pm[peer]||[];
 return cloudRows.concat(localRows).sort((a,b)=>(a.at||0)-(b.at||0));
}
function contacts(){
 const map={};
 for(const [id,v] of Object.entries(store.contacts||{}))map[id]={id,name:v.name||'Игрок',lastBody:'',lastAt:0,unread:0};
 for(const t of state.threads||[]){const id=String(t.user_id);const cur=map[id]||(map[id]={id,name:t.nickname||'Игрок',lastBody:'',lastAt:0,unread:0});cur.name=t.nickname||cur.name;cur.lastBody=t.last_body||cur.lastBody;cur.lastAt=Date.parse(t.last_at)||cur.lastAt;cur.unread=Number(t.unread)||cur.unread;}
 for(const f of state.friends||[]){const id=String(f.user_id);if(!map[id])map[id]={id,name:f.nickname||'Игрок',lastBody:'',lastAt:0,unread:0};}
 for(const [id,rows] of Object.entries(store.local.pm||{})){const last=rows[rows.length-1];if(!last)continue;const cur=map[id]||(map[id]={id,name:store.contacts?.[id]?.name||'Игрок',lastBody:'',lastAt:0,unread:0});if((last.at||0)>=(cur.lastAt||0)){cur.lastBody=last.body||'';cur.lastAt=last.at||0;}}
 return Object.values(map).sort((a,b)=>(b.lastAt||0)-(a.lastAt||0)||String(a.name).localeCompare(String(b.name),'ru'));
}
function peerName(peer){const c=contacts().find(x=>x.id===peer);return c?.name||store.contacts?.[peer]?.name||'Игрок';}

function messageRows(list,emptyText,selfNote){
 if(!list.length)return '<p class="tb-chat-empty">'+esc(emptyText)+'</p>';
 return (selfNote?'<p class="tb-chat-empty">'+esc(selfNote)+'</p>':'')+list.map(m=>'<div class="tb-chat-msg '+(m.mine?'is-mine':'')+'"><div class="tb-chat-msg-head"><b>'+esc(m.mine?ui("Ты"):m.nickname)+'</b><time>'+timeLabel(m.at)+'</time></div><p>'+esc(m.body)+'</p></div>').join('');
}

/* --- rendering --- */
function tabButton(id,label){
 return '<button type="button" role="tab" class="tb-chat-tab '+(state.tab===id?'is-active':'')+'" data-chat-tab="'+id+'" aria-selected="'+(state.tab===id)+'">'+ui(label)+'</button>';
}
function render(){
 if(!panel)return;
 const tabs=TABS.map(([id,label])=>tabButton(id,label)).join('');
 panel.innerHTML='<div class="tb-chat-shade" data-chat-close></div><section class="tb-chat-card" role="dialog" aria-modal="true" aria-label="'+ui("Чат Башни")+'">'+
  '<header class="tb-chat-head"><div><small>'+ui("TOWERBOUND · ОБЩЕНИЕ")+'</small><h3>'+ui("Чат Башни")+'</h3></div><button type="button" class="tb-chat-close" data-chat-close aria-label="'+ui("Закрыть чат")+'">×</button></header>'+
  '<nav class="tb-chat-tabs" role="tablist" aria-label="'+ui("Каналы чата")+'">'+tabs+'</nav>'+
  '<div class="tb-chat-stage" id="tbChatStage"></div></section>';
 renderStage();
}
function renderStage(){
 const stage=$('#tbChatStage');if(!stage)return;
 if(state.tab==='pm'){
  if(state.peer){
   stage.innerHTML='<div class="tb-chat-thread-head"><button type="button" class="tb-chat-back" data-chat-back aria-label="'+ui("К списку диалогов")+'">←</button><div><b>'+esc(peerName(state.peer))+'</b><small>'+ui("Личный диалог")+'</small></div><button type="button" class="tb-chat-refresh" data-chat-refresh aria-label="'+ui("Обновить")+'">⟳</button></div>'+
    '<div class="tb-chat-log" id="tbChatLog"></div><div class="tb-chat-hint" id="tbChatHint"></div>'+
    '<form class="tb-chat-form" data-chat-form="pm"><input class="tb-chat-input" maxlength="500" autocomplete="off" placeholder="'+ui("Написать ")+esc(peerName(state.peer))+'…"><button type="submit" class="tb-chat-send">'+ui("Отправить")+'</button></form>';
  }else{
   stage.innerHTML='<div class="tb-chat-scroll" id="tbChatScroll"></div><div class="tb-chat-hint" id="tbChatHint"></div>';
  }
 }else{
  stage.innerHTML='<div class="tb-chat-log" id="tbChatLog"></div><div class="tb-chat-hint" id="tbChatHint"></div>'+
   '<form class="tb-chat-form" data-chat-form="'+state.tab+'"><input class="tb-chat-input" maxlength="500" autocomplete="off" placeholder="'+(state.tab==='guild'?ui("Написать в чат гильдии…"):ui("Написать сообщение…"))+'"><button type="submit" class="tb-chat-send">'+ui("Отправить")+'</button></form>';
 }
 const input=stage.querySelector('.tb-chat-input');
 if(input){
  const key=draftKey();
  input.value=drafts.get(key)||'';
  input.dataset.draftKey=key;
  input.setAttribute('aria-label',input.placeholder);
  input.addEventListener('input',()=>{if(input.value)drafts.set(key,input.value);else drafts.delete(key)});
 }
 paintLog();paintHint();
}
function paintLog(){
 if(state.tab==='pm'&&!state.peer){
  const box=$('#tbChatScroll');if(!box)return;
  const list=contacts();
  box.innerHTML=list.length?list.map(c=>'<button type="button" class="tb-chat-contact" data-chat-peer="'+esc(c.id)+'"><span class="tb-chat-avatar">'+esc(String(c.name||'И').trim().slice(0,1).toUpperCase()||'И')+'</span><span class="tb-chat-contact-copy"><b>'+esc(c.name)+'</b><small>'+esc(c.lastBody||ui("Написать сообщение"))+'</small></span>'+(c.unread?'<i class="tb-chat-unread">'+c.unread+'</i>':'')+'</button>').join(''):'<p class="tb-chat-empty">'+ui("Пока нет собеседников. Добавь друзей или зайди в общий чат — там появятся ники игроков.")+'</p>';
  return;
 }
 const log=$('#tbChatLog');if(!log)return;
 const nearBottom=log.scrollHeight-log.scrollTop-log.clientHeight<90;
 if(state.tab==='guild')log.innerHTML=messageRows(guildMessages(),ui("В чате гильдии пока тихо."),'');
 else if(state.tab==='pm')log.innerHTML=messageRows(threadMessages(state.peer),ui("Начни диалог с ")+peerName(state.peer)+'.','');
 else{
  let note='';
  if(state.net[state.tab]==='offline')note=ui("Войди в игровой аккаунт, чтобы видеть сообщения других игроков.");
  else if(state.net[state.tab]==='missing')note=ui("Серверный чат ещё не настроен — сообщения видны только на этом устройстве.");
  log.innerHTML=messageRows(channelMessages(state.tab),ui("Пока сообщений нет. Напиши первым!"),note);
 }
 if(state.scrollNext||nearBottom){log.scrollTop=log.scrollHeight;state.scrollNext=false;}
}
function paintHint(){
 const hint=$('#tbChatHint');if(!hint)return;
 const form=panel?.querySelector('.tb-chat-form');
 const input=form?.querySelector('.tb-chat-input');
 const sendBtn=form?.querySelector('.tb-chat-send');
 let html='',canSend=true,placeholder=input?.getAttribute('placeholder')||ui("Написать сообщение…");
 if(state.tab==='pm'&&!state.peer){
  html=signedIn()?ui("Выбери собеседника, чтобы открыть диалог."):ui("Войди в игровой аккаунт, чтобы писать другим игрокам. Пока доступны только диалоги на этом устройстве.");
  if(state.notice)html='<span class="is-error">'+esc(ui(state.notice))+'</span>';
  hint.innerHTML=html;return;
 }
 if(state.tab==='world'){
  const horns=hornCount();
  if(horns<=0){
   canSend=false;placeholder=ui("Нужен рупор для сообщения в мир");
   html='<span class="tb-chat-lock">'+ui("Для мирового чата нужен рупор: 1 рупор = 1 сообщение. Рупор продаётся в магазине алмазов за 20 алмазов.")+'</span> <button type="button" class="tb-chat-shop-link" data-chat-shop>'+ui("В МАГАЗИН")+'</button>';
  }else{
   html=ui("Рупоров: ")+'<b>'+horns+'</b>'+ui(" · одно сообщение в мир тратит 1 рупор.");
  }
  if(state.net.world==='offline'&&horns>0)html+=' <span class="tb-chat-net">'+ui("Без аккаунта сообщение увидят только на этом устройстве.")+'</span>';
  if(state.net.world==='missing'&&horns>0)html+=' <span class="tb-chat-net">'+ui("Сервер чата недоступен — сообщение сохранится локально.")+'</span>';
 }else if(state.tab==='general'){
  const remain=cooldownRemain();
  if(remain>0){canSend=false;html=ui("Можно писать через ")+'<b>'+Math.ceil(remain/1000)+'</b>'+ui(" с. Ограничение — одно сообщение раз в 10 секунд.");}
  else html=ui("Общий чат · одно сообщение раз в 10 секунд.");
  if(state.net.general==='offline')html+=' <span class="tb-chat-net">'+ui("Без аккаунта сообщение увидят только на этом устройстве.")+'</span>';
  if(state.net.general==='missing')html+=' <span class="tb-chat-net">'+ui("Сервер чата недоступен — сообщение сохранится локально.")+'</span>';
 }else if(state.tab==='guild'){
  if(!state.guild.signedIn){canSend=false;placeholder=ui("Нужен игровой аккаунт");html=ui("Войди в игровой аккаунт, чтобы читать и писать в чат гильдии.");}
  else if(state.guild.error){canSend=false;placeholder=ui("Чат гильдии недоступен");html='<span class="is-error">'+esc(ui(state.guild.error))+'</span>';}
  else if(!state.guild.member){canSend=false;placeholder=ui("Ты не в гильдии");html=ui("Ты не состоишь в гильдии. Вступи в гильдию в разделе «Гильдия», чтобы открыть чат.");}
  else html=ui("Гильдия")+(state.guild.guildName?' «'+esc(state.guild.guildName)+'»':'')+ui(" · одно сообщение раз в 5 секунд.");
 }else{
  if(!signedIn())html='<span class="tb-chat-net">'+ui("Без аккаунта диалог сохраняется только на этом устройстве.")+'</span>';
  else html=ui("Личный диалог с ")+esc(peerName(state.peer))+'.';
 }
 if(state.notice)html='<span class="is-error">'+esc(ui(state.notice))+'</span> '+html;
 hint.innerHTML=html;
 if(form){if(input&&!input.value)input.placeholder=placeholder;else if(input&&placeholder===ui("Написать сообщение…")&&!input.placeholder)input.placeholder=placeholder;if(window.TowerboundLocale?.getLanguage?.()==='en'&&input&&input.getAttribute('aria-label')!==input.placeholder)input.setAttribute('aria-label',input.placeholder);if(sendBtn){const busy=pending.has(draftKey());sendBtn.disabled=!canSend||busy;sendBtn.textContent=busy?ui("Отправка…"):ui("Отправить");}}
}
function updateOrb(){
 if(!orb)return;
 const onMap=!!document.querySelector('#tbRpg .tb-v2[data-screen="map"]');
 const blocked=!!document.querySelector('.tb-shop-overlay,.tb-chat-panel');
 const show=onMap&&!state.open&&!blocked;
 orb.style.setProperty('display',show?'flex':'none','important');
}
function ensureOrb(){
 if(!document.body)return;
 if(!orb){orb=document.createElement('button');orb.type='button';orb.className='tb-chat-orb';orb.setAttribute('aria-label',ui("Открыть чат"));orb.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5h16A1.5 1.5 0 0 1 21.5 6v9.5A1.5 1.5 0 0 1 20 17h-6.2L9 21v-4H4a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 4 4.5Z" fill="currentColor"/><circle cx="8" cy="10.5" r="1.35" fill="#1a1017"/><circle cx="12" cy="10.5" r="1.35" fill="#1a1017"/><circle cx="16" cy="10.5" r="1.35" fill="#1a1017"/></svg><small>'+ui("Чат")+'</small>';orb.addEventListener('click',openChat);document.body.appendChild(orb);}
 const orbLabel=ui('Открыть чат'),orbText=ui('Чат');if(orb.getAttribute('aria-label')!==orbLabel)orb.setAttribute('aria-label',orbLabel);const orbSmall=orb.querySelector('small');if(orbSmall&&orbSmall.textContent!==orbText)orbSmall.textContent=orbText;
 orb.style.setProperty('position','fixed','important');orb.style.setProperty('left','12px','important');orb.style.setProperty('right','auto','important');orb.style.setProperty('bottom','calc(var(--tb-home-orb-offset, 152px) + env(safe-area-inset-bottom, 0px))','important');orb.style.setProperty('width','var(--tb-map-utility-size, 58px)','important');orb.style.setProperty('height','var(--tb-map-utility-size, 58px)','important');orb.style.setProperty('z-index','2147483645','important');orb.style.setProperty('pointer-events','auto','important');orb.style.setProperty('visibility','visible','important');orb.style.setProperty('opacity','1','important');
 updateOrb();
}
function openChat(){
 if(state.open&&panel?.isConnected)return;
 ensureOrb();
 if(!document.body)return;
 state.open=true;
 if(orb)orb.style.setProperty('display','none','important');
 document.body.classList.add('tb-chat-open');
 panel=document.createElement('div');panel.className='tb-chat-panel';panel.id='tbChatPanel';document.body.appendChild(panel);
 render();releaseViewport=window.TowerboundDialog?.fitViewport?.(panel);
 panel.querySelector('.tb-chat-close')?.focus?.({preventScroll:true});
 state.scrollNext=true;
 refreshActive(true);
 clearInterval(pollTimer);clearInterval(coolTimer);
 pollTimer=setInterval(()=>{if(state.open)refreshActive(false);},5000);
 coolTimer=setInterval(()=>{if(state.open&&state.tab==='general')paintHint();},500);
}
function closeChat(){
 releaseViewport?.();releaseViewport=null;drafts.clear();refreshQueued=false;
 state.open=false;clearInterval(pollTimer);clearInterval(coolTimer);
 document.body.classList.remove('tb-chat-open');
 panel?.remove();panel=null;state.peer=null;state.notice='';
 updateOrb();orb?.focus?.({preventScroll:true});
}
function openShopDiamond(){
 closeChat();
 setTimeout(()=>{
  const btn=document.querySelector('[data-action="bottom-shop"],[data-action="shop"],[data-shop-open]');
  if(!btn){toast(ui("Открой магазин из нижнего меню и выбери «VIP магазин»."));return;}
  btn.click();
  setTimeout(()=>{document.querySelector('.tb-shop-overlay [data-shop-currency="diamond"]')?.click();},90);
 },70);
}
function onPanelClick(event){
 const t=event.target?.closest?.('[data-chat-tab],[data-chat-close],[data-chat-peer],[data-chat-back],[data-chat-refresh],[data-chat-shop]');
 if(!t)return;
 event.preventDefault();
 if(t.dataset.chatClose!==undefined){closeChat();return;}
 if(t.dataset.chatTab){state.tab=t.dataset.chatTab;state.peer=null;state.notice='';state.scrollNext=true;render();refreshActive(true);return;}
 if(t.dataset.chatShop!==undefined){openShopDiamond();return;}
 if(t.dataset.chatPeer){state.peer=t.dataset.chatPeer;state.notice='';state.scrollNext=true;render();refreshActive(true);const input=$('#tbChatPanel .tb-chat-input');setTimeout(()=>input?.focus?.(),30);return;}
 if(t.dataset.chatBack!==undefined){state.peer=null;state.notice='';render();refreshActive(true);return;}
 if(t.dataset.chatRefresh!==undefined){refreshActive(true);return;}
}
async function onPanelSubmit(event){
 const form=event.target?.closest?.('.tb-chat-form');if(!form)return;
 event.preventDefault();
 const input=form.querySelector('.tb-chat-input'),body=String(input?.value||'');
 const kind=form.dataset.chatForm,key=draftKey(),origin=panel;
 if(pending.has(key)||kind!==state.tab)return;
 if(input?.dataset?.draftKey&&input.dataset.draftKey!==key){closeChat();return;}
 pending.add(key);paintHint();
 let ok=false;
 try{
  if(kind==='world'||kind==='general')ok=await sendChannel(kind,body);
  else if(kind==='guild')ok=await sendGuild(body);
  else if(kind==='pm')ok=await sendPm(body);
 }catch(e){if(origin===panel&&key===draftKey())state.notice=errText(e);}
 finally{pending.delete(key)}
 if(origin!==panel)return;
 if(ok&&drafts.get(key)===body)drafts.delete(key);
 if(key!==draftKey())return;
 const current=panel.querySelector('.tb-chat-input');
 if(ok&&current?.value===body)current.value='';
 paintHint();if(ok)paintLog();
}
document.addEventListener('click',event=>{if(panel&&panel.contains(event.target))onPanelClick(event);},true);
document.addEventListener('submit',event=>{if(panel&&panel.contains(event.target))onPanelSubmit(event);},true);
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&state.open)closeChat();});

window.addEventListener('towerbound-auth-change',()=>{if(state.open)closeChat()});
function init(){
 ensureOrb();
 new MutationObserver(()=>{ensureOrb();}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-screen','class']});
 setInterval(()=>{ensureOrb();},1500);
 window.TowerboundChat={open:openChat,openInbox(){state.tab="pm";state.peer=null;state.notice="";if(!state.open)openChat();else{render();refreshActive(true)}},close:closeChat,unread:()=>(state.threads||[]).reduce((t,x)=>t+(Number(x.unread)||0),0)};
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

