/* Towerbound Cloud Accounts — phase 1.
 * Uses only the Supabase publishable/anon key in the browser. RLS + RPC enforce ownership/versioning.
 */
(()=>{'use strict';
if(window.__TOWERBOUND_CLOUD_V1__)return;window.__TOWERBOUND_CLOUD_V1__=true;
const cfg=window.TOWERBOUND_SUPABASE_CONFIG||{};
const SAVE_KEYS=new Set(['tb-rpg-v2','tb-rpg-v1','towerbound-save-v1','towerbound-profiles-v1','towerbound-active-profile-v1','tb-endgame-v1','tb-social-v1']);
const isSaveKey=k=>SAVE_KEYS.has(String(k))||String(k).startsWith('towerbound-profile-save-')||String(k).startsWith('tb-lira-companion-v2-');
const $=s=>document.querySelector(s);
let client=null,session=null,revision=0,syncing=false,dirty=false,timer=0,conflict=false,restoring=false,handledSessionKey='',authInitialized=false,authEventSequence=0,ignoreSignedOutEvents=0,sessionGeneration=0,savesReady=false,remoteHasCharacters=false,retryAfter=0,sessionBusy=false,lastCloudError='',cloudRetryCount=0;
let sessionTask=Promise.resolve(),syncedBase=null,pendingConflict=null,choiceEpoch=0,reconcilePending=false,firstSaveReceipt=null,firstSaveExternalEpoch=0;
const saveWaiters=[];
let diagnosticAuthTasks=0,diagnosticCloudOps=0;
const trackedCloud=fn=>async(...args)=>{diagnosticCloudOps++;try{return await fn(...args);}finally{diagnosticCloudOps--;}};
function cloudRecoveryStatus(){return Object.freeze({known:authInitialized===true,dirty:!!dirty,syncing:!!syncing,restoring:!!restoring,conflict:!!(conflict||pendingConflict),authBusy:!!(!authInitialized||sessionBusy||diagnosticAuthTasks||diagnosticCloudOps||session&&!savesReady)});};
let resolveCloudBootstrap;
const cloudBootstrap=new Promise(resolve=>{resolveCloudBootstrap=resolve;});
const CLOUD_TIMEOUT_MS=15000;
function withTimeout(promise,label,ms=CLOUD_TIMEOUT_MS){let timerId;return Promise.race([Promise.resolve(promise),new Promise((_,reject)=>{timerId=setTimeout(()=>reject(new Error(label+' · превышено время ожидания')),ms);})]).finally(()=>clearTimeout(timerId));}
// Password login needs a real transport deadline: a Promise.race alone leaves
// a stalled mobile preflight/fetch alive and a second tap can pile up requests.
// A single fresh attempt is allowed only after transport failure before headers;
// never replay an HTTP response (invalid credentials, rate limit, etc.).
const PASSWORD_ATTEMPT_MS=[12000,18000];
const PASSWORD_LOGIN_TIMEOUT_MS=35000;
const PASSWORD_RETRY_DELAY_MS=350;
async function authNetworkFetch(input,options){
 const init=options||{};let uri,base;
 try{uri=new URL(typeof input==='string'?input:input instanceof URL?input.href:'');base=new URL(cfg.url);}catch(_){return window.fetch(input,options);}
 if(uri.origin!==base.origin||uri.pathname!==base.pathname.replace(/\/$/,'')+'/auth/v1/token'||uri.searchParams.get('grant_type')!=='password'||String(init.method||'GET').toUpperCase()!=='POST'||typeof init.body!=='string'||typeof AbortController!=='function')return window.fetch(input,options);
 const upstream=init.signal;
 for(let attempt=0;attempt<PASSWORD_ATTEMPT_MS.length;attempt++){
  if(upstream?.aborted)throw upstream.reason||new DOMException('Aborted','AbortError');
  const controller=new AbortController();let gotHeaders=false,timedOut=false;
  const cancel=()=>controller.abort();upstream?.addEventListener('abort',cancel,{once:true});
  const deadline=setTimeout(()=>{timedOut=true;controller.abort();},PASSWORD_ATTEMPT_MS[attempt]);
  try{
   const response=await window.fetch(input,{...init,signal:controller.signal});gotHeaders=true;
   // Bound body receipt too; preserve the original Response (status, headers,
   // URL, and body) for auth-js. No tokens or credentials are logged.
   await response.clone().arrayBuffer();return response;
  }catch(error){
   if(upstream?.aborted)throw error;
   const transport=timedOut||error?.name==='TypeError'||error?.name==='NetworkError';
   if(!transport)throw error;
   if(gotHeaders||attempt+1===PASSWORD_ATTEMPT_MS.length)throw new Error('Сеть не отвечает при входе. Проверь подключение и повтори вход.');
  }finally{clearTimeout(deadline);upstream?.removeEventListener('abort',cancel);}
  await new Promise(resolve=>setTimeout(resolve,PASSWORD_RETRY_DELAY_MS));
 }
 throw new Error('Сеть не отвечает при входе. Проверь подключение и повтори вход.');
}
// A Promise.race alone leaves the HTTP request queued in PostgREST after the
// caller reports a timeout. Abort real REST builders as well, so a retry
// cannot stack an abandoned full-save download behind it.
function withCloudRequest(builder,label,ms=CLOUD_TIMEOUT_MS){
 const controller=typeof AbortController==='function'&&typeof builder?.abortSignal==='function'?new AbortController():null;
 const request=controller?builder.abortSignal(controller.signal):builder;
 let timerId;return Promise.race([Promise.resolve(request),new Promise((_,reject)=>{timerId=setTimeout(()=>{const error=Object.assign(new Error(label+' · превышено время ожидания'),{code:'CLOUD_REQUEST_TIMEOUT'});reject(error);controller?.abort();},ms);})]).finally(()=>clearTimeout(timerId));
}

// Save I/O uses the already authenticated in-memory token directly. In some
// desktop browsers the SDK's internal getSession lock can stall after login,
// before even an OPTIONS request reaches PostgREST. Keep Auth in the SDK;
// do not ask it to reacquire the auth lock for every REST request.
async function cloudRest(path,params,options,label,ms,fallback){
 const token=session?.access_token;
 if(!token||!cfg.url||!cfg.publishableKey||typeof fetch!=='function')return await withCloudRequest(fallback(),label,ms);
 const userId=session?.user?.id,generation=sessionGeneration;
 const uri=new URL(String(cfg.url).replace(/\/+$/,'')+'/rest/v1/'+path);
 for(const [key,value] of Object.entries(params||{}))uri.searchParams.set(key,String(value));
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),ms);
 try{
  const response=await fetch(uri.href,{method:options?.method||'GET',headers:{apikey:cfg.publishableKey,Authorization:'Bearer '+token,Accept:'application/json',...(options?.body?{'Content-Type':'application/json'}:{})},...(options?.body?{body:JSON.stringify(options.body)}:{}),signal:controller.signal,cache:'no-store',credentials:'omit'});
  let data;try{data=await response.json();}catch(error){if(!response.ok&&response.status!==401&&response.status!==403)return {error:{code:String(response.status),message:'Ошибка облачного сервера'}};throw error;}
  if(session?.user?.id!==userId||sessionGeneration!==generation)throw new Error('Сессия аккаунта изменилась');
  if(!response.ok)return {error:{code:String(data?.code||response.status),message:String(data?.message||('Ошибка облачного сервера '+response.status)),httpStatus:response.status}};
  if(options?.single){if(!Array.isArray(data)||data.length>1)throw new Error('Некорректный ответ облачного сервера');data=data[0]||null;}
  return {data,error:null};
 }catch(error){
  if(controller.signal.aborted)throw Object.assign(new Error(label+' · превышено время ожидания'),{code:'CLOUD_REQUEST_TIMEOUT'});
  throw error;
 }finally{clearTimeout(timeout);}
}
async function submitBugReport(payload){
 const userId=session?.user?.id,generation=sessionGeneration;
 if(!userId||!client)throw Object.assign(new Error('AUTH_REQUIRED'),{code:'AUTH_REQUIRED'});
 const body={p_request_id:payload?.requestId,p_description:payload?.description,p_diagnostic:payload?.diagnostic,p_screenshot:payload?.screenshot??null};
 const result=await cloudRest('rpc/tb_submit_bug_report_v1',{}, {method:'POST',body},'Отправка отчёта',20000,()=>client.rpc('tb_submit_bug_report_v1',body));
 if(session?.user?.id!==userId||sessionGeneration!==generation)throw Object.assign(new Error('SESSION_CHANGED'),{code:'SESSION_CHANGED'});
 if(result.error){const allowed=['TOO_MANY_REPORTS','INVALID_IMAGE','DESCRIPTION_REQUIRED','DESCRIPTION_TOO_LONG','INVALID_DIAGNOSTIC','INVALID_REQUEST','AUTH_REQUIRED'];const code=allowed.includes(result.error.message)?result.error.message:'REPORT_UNAVAILABLE';throw Object.assign(new Error(code),{code});}
 return result.data;
}
async function getSeasonElection(){
 if(!session?.user?.id||!client)throw Object.assign(new Error('AUTH_REQUIRED'),{code:'AUTH_REQUIRED'});
 return cloudRest('rpc/tb_season_modifier_status',{}, {method:'POST',body:{}},'Проверка сезона',5500,()=>client.rpc('tb_season_modifier_status'));
}
async function inventoryUndoRpc(name,args){
 if(!session?.user?.id||!client)throw Object.assign(new Error('AUTH_REQUIRED'),{code:'AUTH_REQUIRED'});
 if(!['tb_inventory_salvage','tb_inventory_undo','tb_inventory_undo_receipts'].includes(name))throw new Error('INVALID_REQUEST');
 return cloudRest('rpc/'+name,{}, {method:'POST',body:args},'Журнал разбора',18000,()=>client.rpc(name,args));
}
async function marketRpc(name,args={}){
 if(!session?.user?.id||!client)throw Object.assign(new Error('AUTH_REQUIRED'),{code:'AUTH_REQUIRED'});
 if(!['tb_player_market_state','tb_player_market_claim','tb_player_market_list','tb_player_market_cancel','tb_player_market_buy','tb_player_market_reverse','tb_player_market_redeem'].includes(name))throw new Error('INVALID_REQUEST');
 return cloudRest('rpc/'+name,{}, {method:'POST',body:args},'Рынок игроков',18000,()=>client.rpc(name,args));
}
function cloudSaveRow(fields,userId,label,ms){
 return cloudRest('player_saves',{select:fields,user_id:'eq.'+userId},{single:true},label,ms,()=>client.from('player_saves').select(fields).eq('user_id',userId).maybeSingle());
}
function updateSameSessionToken(next){
 if(next?.user?.id&&next.user.id===session?.user?.id&&next.access_token&&(!session.access_token||Number(next.expires_at||0)>=Number(session.expires_at||0)))session=next;
}

const status={text:'Локальное сохранение',kind:'local'};
// Categorical diagnostic only: never expose save contents, auth data, raw URLs or server messages.
function cloudLoadFailureCode(error,phase){
 const name=String(error?.name||''),message=String(error?.message||''),code=String(error?.code||'');
 if(code==='SAVE_OWNER_MISMATCH')return 'OWNER_MISMATCH';
 if(name==='QuotaExceededError'||/QuotaExceeded|storage quota|quota exceeded/i.test(message))return 'LOCAL_QUOTA';
 if(/Облако занято другой вкладкой|Web Lock/.test(message))return 'TAB_LOCK';
 if(/превышено время ожидания|timed? ?out|timeout/i.test(message))return phase==='read'?'READ_TIMEOUT':'RESTORE_TIMEOUT';
 if(/неверный формат|неизвестный или повреждённый раздел|Повреждён раздел/.test(message))return 'SAVE_FORMAT';
 if(/Резервное хранилище недоступно|IndexedDB unavailable|IndexedDB blocked/.test(message))return 'BACKUP_UNAVAILABLE';
 if(/Локальные данные изменились|Сохранение изменилось при резервировании/.test(message))return 'LOCAL_CHANGED';
 if(/Сессия аккаунта изменилась/.test(message))return 'SESSION_CHANGED';
 if(/облачная версия пуста/.test(message))return 'EMPTY_REMOTE';
 if(code==='42501'||code==='PGRST301'||code==='401'||code==='403')return 'REMOTE_AUTH';
 if(phase==='read'&&(/fetch|network|connection/i.test(message)||name==='TypeError'))return 'REMOTE_NETWORK';
 return phase==='read'?'REMOTE_READ_FAILED':'RESTORE_FAILED';
}

const style=document.createElement('style');style.id='tb-cloud-styles';style.textContent=`
#tbCloudButton{position:fixed;z-index:1000002;right:12px;top:calc(env(safe-area-inset-top) + 10px);max-width:46vw;padding:8px 11px;border:1px solid #b99760;border-radius:8px;background:#211a20ed;color:#f2d9a3;font:700 10px/1.2 system-ui;letter-spacing:.04em;box-shadow:0 4px 18px #0008;backdrop-filter:blur(12px)}
#tbCloudButton[data-state="online"]{border-color:#73c9a1;color:#a9f0ca}
#tbCloudButton[data-state="error"]{border-color:#e58a83;color:#ffc0b8}
#tbCloudOverlay{position:fixed;inset:0;z-index:1000001;display:none;place-items:center;padding:18px;background:#05040be8;backdrop-filter:blur(10px)}
#tbCloudOverlay.open{display:grid}
#tbCloudOverlay.save-conflict{z-index:2147483647!important}
#tbCloudOverlay.save-conflict #tbCloudClose{display:none!important}
#tbCloudOverlay.save-conflict #tbCloudDialog{max-height:calc(100dvh - 36px);padding:16px;box-sizing:border-box}
.tb-cloud-summary{border:1px solid #b9976066;border-radius:8px;padding:8px 10px;margin:6px 0;background:#17141c}.tb-cloud-summary strong,.tb-cloud-summary small{display:block}.tb-cloud-summary small{line-height:1.35;color:#e1cfa9}.tb-cloud-summary details{margin-top:4px;font-size:12px}.tb-cloud-summary details p{white-space:pre-line;overflow-wrap:anywhere;max-height:24dvh;overflow:auto;margin:5px 0}
#tbCloudDialog{width:min(440px,100%);max-height:88dvh;overflow:auto;padding:22px;border:1px solid #b99760;border-radius:14px;background:linear-gradient(145deg,#30272a,#15121a);box-shadow:0 25px 90px #000c;color:#f1e4ca;font:14px/1.5 system-ui}
#tbCloudDialog h2{margin:0 0 8px;color:#f4d79c;font:700 19px Georgia,serif}
#tbCloudDialog p{color:#c8bda9;margin:8px 0 14px}
#tbCloudDialog label{display:block;margin:10px 0 4px;color:#e3cfaa;font-size:12px}
#tbCloudDialog input{width:100%;box-sizing:border-box;padding:12px;border:1px solid #806d54;border-radius:8px;background:#17141c;color:#fff;font:14px system-ui}
#tbCloudDialog button{width:100%;margin-top:9px;padding:12px;border:1px solid #b99760;border-radius:8px;background:linear-gradient(#5a4430,#302326);color:#ffe5b3;font-weight:800}
#tbCloudDialog button.secondary{background:#211d27;border-color:#6d6254;color:#d6c7ae}
#tbCloudDialog button.danger{border-color:#9d5555;background:#422327}
#tbCloudDialog .tb-cloud-row{display:flex;gap:8px}
#tbCloudDialog .tb-cloud-row button{flex:1}
#tbCloudMessage{min-height:22px;color:#e9c985;font-size:12px;margin-top:10px}#tbCloudMessage[data-kind="error"],.tb-account-message.is-error,.tb-login-message.is-error{color:#ff858d!important}.tb-account-hint{display:block;margin-top:6px;color:#92909b;font-size:10px;line-height:1.4}#tbCloudHint{display:block;margin-top:7px;color:#92909b;font-size:10px;line-height:1.4}
#tbCloudAccount{color:#a8d9bd;font-size:12px;overflow-wrap:anywhere}
#tbCloudOverlay.login-required #tbCloudClose{display:none}#tbCloudDialog .tb-remember-label{display:flex;align-items:center;gap:9px;font-size:12px}#tbCloudDialog .tb-remember-label input{width:18px;height:18px;accent-color:#d7b875}#tbCloudOverlay.login-required{z-index:2147483000}#tbCloudOverlay.login-required #tbCloudDialog{max-height:calc(100dvh - 28px)}
@media(max-width:600px){#tbCloudButton{top:calc(env(safe-area-inset-top) + 7px);right:8px;font-size:9px;padding:7px 8px}}
`;
style.textContent += '#tbCloudButton{display:none!important}';document.head.appendChild(style);
const button=document.createElement('button');button.id='tbCloudButton';button.type='button';button.textContent='АККАУНТ · ЛОКАЛЬНО';button.dataset.state='local';button.hidden=true;document.body.appendChild(button);
const overlay=document.createElement('div');overlay.id='tbCloudOverlay';overlay.innerHTML=`<section id="tbCloudDialog" role="dialog" aria-modal="true" aria-labelledby="tbCloudTitle">
<h2 id="tbCloudTitle">Вход в игру</h2><p id="tbCloudIntro">Войди или создай игровой аккаунт Towerbound.</p>
<div id="tbCloudAccount"></div>
<div id="tbCloudAuth">
<label for="loginInput">Логин</label><input id="loginInput" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Твой игровой логин">
<label for="passInput">Пароль</label><input id="passInput" type="password" autocomplete="current-password" placeholder="Минимум 6 символов">
<label class="tb-remember-label"><input id="tbCloudRememberMe" type="checkbox"> Запомнить меня</label>
<div class="tb-cloud-row"><button id="tbCloudSignIn" type="button">ВОЙТИ</button><button id="tbCloudSignUp" type="button">ЗАРЕГИСТРИРОВАТЬСЯ</button></div><small id="tbCloudHint">Если у вас еще нет аккаунта, нажмите «Зарегистрироваться».</small>
<button id="tbCloudGoogle" type="button" class="secondary" hidden>Продолжить с Google</button>
</div>
<div id="tbCloudChoices" hidden>
<p>Обе исходные версии будут сохранены перед заменой.</p>
<div class="tb-cloud-summary"><strong>Это устройство</strong><small id="tbCloudLocalSummary"></small><details><summary>Все герои</summary><p id="tbCloudLocalDetails"></p></details></div>
<div class="tb-cloud-summary"><strong>Облако</strong><small id="tbCloudRemoteSummary"></small><details><summary>Все герои</summary><p id="tbCloudRemoteDetails"></p></details></div>
<button id="tbCloudUseRemote" type="button">Загрузить облачное сохранение</button>
<button id="tbCloudUseLocal" type="button" class="secondary">Загрузить сохранение с этого устройства в облако</button>
<button id="tbCloudConflictSignOut" type="button" class="secondary">Выйти без замены сохранения</button>
</div>
<div id="tbCloudSignedIn" hidden>
<button id="tbCloudSyncNow" type="button">Синхронизировать сейчас</button>
<button id="tbCloudSignOut" type="button" class="secondary">Выйти из аккаунта</button>
</div>
<div id="tbCloudMessage" role="status" aria-live="polite"></div>
<button id="tbCloudClose" type="button" class="secondary">Закрыть</button>
</section>`;document.body.appendChild(overlay);
const say=(m,kind='info')=>{const node=$('#tbCloudMessage');node.textContent=m||'';node.dataset.kind=kind;};
const AUTH_EMAIL_DOMAIN='towerbound.com';
const authEmail=login=>String(login||'').trim().toLowerCase()+'@'+AUTH_EMAIL_DOMAIN;
function localizedAuthError(error,fallback='Ошибка авторизации'){const message=String(error?.message||error||'');if(/Invalid login credentials/i.test(message))return 'Неверный логин или пароль';if(/Email address.*is invalid|invalid email/i.test(message))return 'Ошибка регистрации. Попробуйте другой логин';if(/User already registered|already registered/i.test(message))return 'Этот логин уже занят';if(/Password should be at least 6 characters|password.{0,30}at least 6 characters/i.test(message))return 'Пароль должен быть не менее 6 символов';return message||fallback;}
const setStatus=(textValue,kind)=>{status.text=textValue;status.kind=kind;if(kind!=='error'){status.detail=null;status.loadCode=null;}button.textContent=textValue;button.dataset.state=kind;document.querySelectorAll('.tb-account-button').forEach(node=>{const login=session?.user?.email?String(session.user.email).split('@')[0]:'',label=login||((kind==='online')?'В СЕТИ':'АККАУНТ');node.textContent=label.toUpperCase();});};
const open=()=>{overlay.classList.add('open');overlay.style.display='grid';overlay.style.visibility='visible';},close=()=>{if(!overlay.classList.contains('login-required')&&!conflict){overlay.classList.remove('open');overlay.style.display='none';overlay.style.visibility='hidden';}};
const rememberKey='tb-remember-me',remembered=()=>{try{return localStorage.getItem(rememberKey)==='true';}catch(e){return false;}};
const setRemember=value=>{try{localStorage.setItem(rememberKey,value?'true':'false');}catch(e){}};
const showLoginGate=(_force=false)=>{overlay.classList.add('login-required','open');$('#tbCloudTitle').textContent='Вход в игру';$('#tbCloudIntro').textContent='Войди в игровой аккаунт, чтобы открыть выбор персонажа.';$('#tbCloudAuth').hidden=false;$('#tbCloudChoices').hidden=true;$('#tbCloudSignedIn').hidden=true;$('#tbCloudClose').hidden=true;$('#tbCloudRememberMe').checked=remembered();overlay.style.display='grid';overlay.style.visibility='visible';};
const hideLoginGate=()=>{overlay.classList.remove('login-required','save-conflict','open');overlay.style.display='none';overlay.style.visibility='hidden';$('#tbCloudClose').hidden=false;};
button.addEventListener('click',open);$('#tbCloudClose').addEventListener('click',close);
overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
overlay.addEventListener('keydown',e=>{if(conflict)e.stopPropagation();});
let passwordLoginBusy=false;
async function signIn(login,password,remember=true){if(passwordLoginBusy)throw new Error("Вход уже выполняется. Подожди немного.");passwordLoginBusy=true;try{await ensureAuthClient();const clean=String(login||'').trim().toLowerCase();if(!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(clean))throw new Error('Логин: 3–32 символа, латиница, цифры, точка, дефис или подчёркивание');if(String(password||'').length<6)throw new Error('Пароль должен содержать минимум 6 символов');setRemember(remember);let result=await withTimeout(client.auth.signInWithPassword({email:authEmail(clean),password:String(password)}),'Вход в аккаунт',PASSWORD_LOGIN_TIMEOUT_MS);if(result.error&&/Invalid login credentials/i.test(result.error.message||'')){const legacy=await withTimeout(client.auth.signInWithPassword({email:clean+'@towerbound.game',password:String(password)}),'Проверка старого логина',PASSWORD_LOGIN_TIMEOUT_MS);if(!legacy.error)result=legacy;}const {data,error}=result;if(error)throw new Error(localizedAuthError(error,'Не удалось войти'));if(!data.session)throw new Error('Supabase не вернул активную сессию');/* Login must not wait for cloud-save I/O. Start cloud hydration in the background. */void onSession(data.session);return true;}finally{passwordLoginBusy=false;}}
async function signUp(login,password,remember=true){if(passwordLoginBusy)throw new Error("Вход уже выполняется. Подожди немного.");await ensureAuthClient();const clean=String(login||'').trim().toLowerCase();if(!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(clean))throw new Error('Логин: 3–32 символа, латиница, цифры, точка, дефис или подчёркивание');if(String(password||'').length<6)throw new Error('Пароль должен содержать минимум 6 символов');setRemember(remember);const {data,error}=await client.auth.signUp({email:authEmail(clean),password:String(password),options:{emailRedirectTo:window.location.origin+window.location.pathname}});if(error)throw new Error(localizedAuthError(error,'Не удалось зарегистрироваться'));if(data.session)void onSession(data.session);else say('Регистрация создана. Для входа с игровым логином отключи Confirm email в настройках Supabase Auth.');return true;}
async function signOut(){if(!client)throw new Error('Supabase недоступен');setRemember(false);authEventSequence++;sessionGeneration++;ignoreSignedOutEvents++;const {error}=await client.auth.signOut();if(error){ignoreSignedOutEvents=Math.max(0,ignoreSignedOutEvents-1);throw error;}conflict=false;await onSession(null);return true;}
function localSnapshot(){
 const keys={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(isSaveKey(k)){const v=localStorage.getItem(k);if(v!==null)keys[k]=v;}}}catch(e){console.warn('[Towerbound cloud] local snapshot failed',e);}
 return{schemaVersion:1,game:'towerbound-relic-arena',savedAt:new Date().toISOString(),keys};
}
function hasLocal(snapshot){return !!(snapshot&&snapshot.keys&&Object.keys(snapshot.keys).length);}
function snapshotHasCharacters(snapshot){for(const [key,value] of Object.entries(snapshot?.keys||{})){if(!isSaveKey(key)||typeof value!=='string')continue;try{const parsed=JSON.parse(value);if((Array.isArray(parsed?.characters)&&parsed.characters.length>0)||(Array.isArray(parsed?.chars)&&parsed.chars.length>0))return true;}catch(e){}}return false;}
// A nonempty legacy alias still makes a historical snapshot recoverable,
// but must never authorize a newly empty canonical roster to overwrite it.
function snapshotHasWritableCharacters(snapshot){
 if(!Object.prototype.hasOwnProperty.call(snapshot?.keys||{},'tb-rpg-v2'))return snapshotHasCharacters(snapshot);
 try{const game=JSON.parse(snapshot.keys['tb-rpg-v2']);return Array.isArray(game?.characters)&&game.characters.length>0;}catch(_){return false;}
}
function validateSnapshot(snapshot){
 if(!snapshot||typeof snapshot!=='object'||!snapshot.keys||typeof snapshot.keys!=='object'||Array.isArray(snapshot.keys))throw new Error('Сохранение имеет неверный формат');
 for(const [key,value] of Object.entries(snapshot.keys)){
  if(!isSaveKey(key)||typeof value!=='string')throw new Error('Сохранение содержит неизвестный или повреждённый раздел: '+key);
  if(key==='towerbound-active-profile-v1')continue;
  try{const parsed=JSON.parse(value);if(key==='tb-rpg-v2'&&(!parsed||typeof parsed!=='object'||!Array.isArray(parsed.characters)))throw new Error('invalid RPG payload');}
  catch(_){throw new Error('Повреждён раздел сохранения: '+key);}
 }
 return snapshot;
}
function backupLocalSnapshot(){
 const snapshot=localSnapshot();if(!hasLocal(snapshot))return true;
 const userId=localStorage.getItem('tb-cloud-user-id')||'';
 try{
  const prior=readLocalBackup(),entry=JSON.stringify({userId,savedAt:new Date().toISOString(),snapshot});
  if(prior&&prior.userId===userId&&sameSave(prior.snapshot,snapshot))return true;
  if(!prior){localStorage.setItem('tb-cloud-local-backup-v1',entry);return true;}
  // Keep the existing recovery backup intact. Archive any later distinct snapshot separately.
  let key='tb-cloud-local-restore-v1:'+encodeURIComponent(userId)+':'+Date.now(),suffix=0,base=key;
  while(localStorage.getItem(key)!==null)key=base+':'+(++suffix);
  localStorage.setItem(key,entry);return true;
 }catch(error){console.warn('[Towerbound cloud] local backup skipped',error);return false;}
}
function readLocalBackup(){
 try{const raw=localStorage.getItem('tb-cloud-local-backup-v1')||legacyBackupCache;if(!raw)return null;const parsed=JSON.parse(raw),snapshot=parsed?.snapshot||parsed;validateSnapshot(snapshot);return{userId:parsed?.userId||'',savedAt:parsed?.savedAt||snapshot.savedAt||'',snapshot};}catch(error){console.warn('[Towerbound cloud] local backup unavailable',error);return null;}
}
function localBackupSummary(){
 const backup=readLocalBackup();if(!backup)return{available:false,userMatch:false,characters:[]};
 let game={};try{game=JSON.parse(backup.snapshot.keys['tb-rpg-v2']||'{}');}catch(_){}
 const characters=(Array.isArray(game.characters)?game.characters:[]).map(c=>({name:String(c.name||'Без имени'),classId:String(c.classId||''),level:Number(c.level)||0,xp:Number(c.xp)||0,highestFloor:Number(c.progress?.highestEver)||0,currentStage:Number(c.progress?.currentStage)||0}));
 return{available:characters.length>0,userMatch:!backup.userId||backup.userId===session?.user?.id,savedAt:backup.savedAt,characters};
}
async function restoreLocalBackup(){
 if(!session||!savesReady)throw new Error('Сначала дождись подключения облачного аккаунта');
 const backup=readLocalBackup();if(!backup)throw new Error('Локальная резервная копия не найдена или повреждена');
 if(backup.userId&&backup.userId!==session.user.id)throw new Error('Резервная копия привязана к другому аккаунту');
 if(!snapshotHasCharacters(backup.snapshot))throw new Error('В резервной копии нет персонажей');
 const current=localSnapshot();if(compareProgress(backup.snapshot,current)<=0)throw new Error('Резервная копия не содержит прогресс выше текущего сохранения');
 try{localStorage.setItem('tb-cloud-recovery-candidate-v1',JSON.stringify(backup));localStorage.setItem('tb-cloud-pre-recovery-v1',JSON.stringify({savedAt:new Date().toISOString(),snapshot:current}));}catch(_){}
 try{await writeRemote(backup.snapshot,revision);if(!sameSave(localSnapshot(),current))throw new Error('Локальный прогресс изменился; повтори синхронизацию');await restoreLocal(backup.snapshot);await rememberSynced(backup.snapshot,revision);dirty=!sameSave(localSnapshot(),backup.snapshot);retryAfter=0;if(dirty)queueSave();setStatus('ОБЛАКО · ПРОГРЕСС ВОССТАНОВЛЕН','online');say('Резервная копия восстановлена и записана в облако · версия '+revision+'.');}
 catch(error){dirty=false;retryAfter=Date.now()+30000;setStatus('ЛОКАЛЬНО · ВОССТАНОВЛЕНИЕ НЕ ВЫПОЛНЕНО','error');say('Облачная запись не прошла; текущий прогресс и резервная копия не заменены. '+(error.message||''),'error');throw error;}
 return localBackupSummary();
}
function snapshotProgress(snapshot){
 const raw=snapshot?.keys?.['tb-rpg-v2'];if(typeof raw!=='string')return[0,0,0,0,0];
 try{
  const game=JSON.parse(raw),chars=Array.isArray(game.characters)?game.characters:[];
  let level=0,highest=0,stage=0,xp=0,kills=0;
  for(const c of chars){
   level=Math.max(level,Number(c?.level)||0);
   highest=Math.max(highest,Number(c?.progress?.highestEver)||0);
   stage=Math.max(stage,Number(c?.progress?.currentStage)||0);
   xp=Math.max(xp,Number(c?.xp)||0);
   kills=Math.max(kills,Number(c?.stats?.kills)||0);
   const runStage=c?.run?.stage;
   if(runStage&&typeof runStage==='object')stage=Math.max(stage,Number(runStage.stage)||Number(runStage.floor)||Number(runStage.index)||0);
   else if(Number.isFinite(Number(runStage)))stage=Math.max(stage,Number(runStage)||0);
  }
  return[level,highest,stage,xp,kills];
 }catch(_){return[0,0,0,0,0];}
}
function compareProgress(a,b){
 const av=snapshotProgress(a),bv=snapshotProgress(b);
 for(let i=0;i<av.length;i++){if(av[i]!==bv[i])return av[i]>bv[i]?1:-1;}
 return 0;
}
function sameJsonValue(a,b){
 if(a===b)return true;
 if(a===null||b===null||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 if(Array.isArray(a))return a.length===b.length&&a.every((v,i)=>sameJsonValue(v,b[i]));
 const ak=Object.keys(a).sort(),bk=Object.keys(b).sort();
 return ak.length===bk.length&&ak.every((k,i)=>k===bk[i]&&sameJsonValue(a[k],b[k]));
}
function sameSave(a,b){
 if(!a?.keys||!b?.keys)return false;
 const ak=Object.keys(a.keys).sort(),bk=Object.keys(b.keys).sort();
 return ak.length===bk.length&&ak.every((k,i)=>{
  if(k!==bk[i])return false;if(a.keys[k]===b.keys[k])return true;
  if(k==='towerbound-active-profile-v1')return false;
  try{return sameJsonValue(JSON.parse(a.keys[k]),JSON.parse(b.keys[k]));}catch(_){return false;}
 });
}
let archiveDbTask=null,legacyBackupCache=null,archiveRetryUntil=0;
const ARCHIVE_DB='towerbound-cloud-archive-v1',ARCHIVE_STORE='records';
function openArchiveDb(){
 if(!window.indexedDB||Date.now()<archiveRetryUntil)return Promise.reject(new Error('IndexedDB unavailable'));
 if(archiveDbTask)return archiveDbTask;
 archiveDbTask=withTimeout(new Promise((resolve,reject)=>{
  const req=window.indexedDB.open(ARCHIVE_DB,1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(ARCHIVE_STORE))req.result.createObjectStore(ARCHIVE_STORE);};
  req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();archiveDbTask=null;};resolve(db);};
  req.onerror=()=>reject(req.error||new Error('IndexedDB open failed'));
  req.onblocked=()=>reject(new Error('IndexedDB blocked'));
 }), 'Резервное хранилище', 4000).catch(error=>{archiveDbTask=null;archiveRetryUntil=Date.now()+1500;throw error;});
 return archiveDbTask;
}
async function archiveRead(key){
 const db=await openArchiveDb();
 return await withTimeout(new Promise((resolve,reject)=>{
  const tx=db.transaction(ARCHIVE_STORE,'readonly'),req=tx.objectStore(ARCHIVE_STORE).get(key);
  let value;req.onsuccess=()=>{value=req.result;};
  tx.oncomplete=()=>resolve(value);tx.onabort=tx.onerror=()=>reject(tx.error||req.error||new Error('IndexedDB read failed'));
 }), 'Чтение резервной копии',4000);
}
async function archiveWriteVerified(key,value,{baseline=false}={}){
 const db=await openArchiveDb();
 const stored=await withTimeout(new Promise((resolve,reject)=>{
  const tx=db.transaction(ARCHIVE_STORE,'readwrite'),store=tx.objectStore(ARCHIVE_STORE);
  let written=false;const get=store.get(key);
  get.onsuccess=()=>{
   try{
    if(get.result!==undefined&&get.result!==value){
     if(!baseline)return; // immutable historical backups
     const old=JSON.parse(get.result),next=JSON.parse(value);
     if(old.userId!==next.userId||Number(old.revision)>Number(next.revision)||Number(old.revision)===Number(next.revision)&&!sameSave(old.snapshot,next.snapshot))return;
    }
    if(get.result===value){written=true;return;}
    store.put(value,key);written=true;
   }catch(error){try{tx.abort();}catch(_){}reject(error);}
  };
  tx.oncomplete=()=>resolve(written);
  tx.onabort=tx.onerror=()=>reject(tx.error||new Error('IndexedDB write failed'));
 }), 'Запись резервной копии',4000);
 if(!stored)return false;
 return await archiveRead(key)===value; // only remove original after committed readback
}
function baselineArchiveKey(userId){return 'baseline:'+encodeURIComponent(userId);}
async function migrateStoredArchives(){
 if(!window.indexedDB)return;
 // These are copies made by the cloud module; never touch active save keys.
 const keys=[];for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(/^tb-cloud-(conflict-v1:|local-restore-v1:|local-backup-account-v1:)/.test(key||''))keys.push(key);}
 for(const key of keys){
  const value=localStorage.getItem(key);if(value===null)continue;
  try{if(await archiveWriteVerified('legacy:'+key,value)&&localStorage.getItem(key)===value)localStorage.removeItem(key);}catch(error){console.warn('[Towerbound cloud] archived copy kept in localStorage',error);break;}
 }
}
async function moveLegacyBackup(){
 const key='tb-cloud-local-backup-v1',value=localStorage.getItem(key);
 if(value===null||!window.indexedDB)return;
 // Keep its recovery API usable in this session and after reopen. Unique keys
 // preserve old versions; the pointer is an IDB copy of the exact old slot.
 try{
  if(await archiveWriteVerified('legacy:'+key,value)&&localStorage.getItem(key)===value){legacyBackupCache=value;localStorage.removeItem(key);}
 }catch(error){console.warn('[Towerbound cloud] legacy backup kept',error);}
}
async function hydrateArchive(userId){
 if(!window.indexedDB)return;
 try{
  legacyBackupCache=await archiveRead('legacy:tb-cloud-local-backup-v1')||null;
  const legacyRaw=localStorage.getItem('tb-cloud-synced-base-v1');
  if(legacyRaw){
   const legacy=JSON.parse(legacyRaw);validateSnapshot(legacy.snapshot);
   if(legacy.userId&&Number.isFinite(Number(legacy.revision))&&await archiveWriteVerified(baselineArchiveKey(legacy.userId),legacyRaw,{baseline:true})&&localStorage.getItem('tb-cloud-synced-base-v1')===legacyRaw)localStorage.removeItem('tb-cloud-synced-base-v1');
  }
  const raw=await archiveRead(baselineArchiveKey(userId));
  if(raw&&session?.user?.id===userId&&syncedBase?.userId!==userId){
   const record=JSON.parse(raw);validateSnapshot(record.snapshot);
   if(record.userId===userId&&Number.isFinite(Number(record.revision)))syncedBase=record;
  }
 }catch(error){console.warn('[Towerbound cloud] archived baseline unavailable',error);}
 // Free the original storage quota only after exact readback in IndexedDB.
 await migrateStoredArchives();
}


async function rememberSynced(snapshot,serverRevision){
 const userId=session?.user?.id;if(!userId)return;
 const record={userId,revision:Number(serverRevision)||0,snapshot};syncedBase=record;
 // Revision and provenance are tiny and remain independently guarded. A failed
 // baseline write must not manufacture a new base or authorize a stale push.
 try{
  localStorage.setItem('tb-cloud-user-id',userId);
  localStorage.setItem('tb-cloud-revision',String(record.revision));
  if(sameSave(localSnapshot(),snapshot))localStorage.setItem('tb-cloud-local-origin-v1',JSON.stringify({userId,revision:record.revision}));
 }catch(error){console.warn('[Towerbound cloud] synced metadata unavailable',error);}
 const value=JSON.stringify(record);
 if(window.indexedDB){
  try{
   if(await archiveWriteVerified(baselineArchiveKey(userId),value,{baseline:true})){
    const old=localStorage.getItem('tb-cloud-synced-base-v1');
    // Old baseline can be another account or a different revision. Only
    // remove it if the exact same baseline already exists in IndexedDB.
    if(old===value)localStorage.removeItem('tb-cloud-synced-base-v1');
    return;
   }
  }catch(error){console.warn('[Towerbound cloud] IndexedDB baseline unavailable',error);}
  return;
 }
 // Do not write another full duplicate into localStorage if IndexedDB is
 // unavailable. Existing legacy bases remain readable; a missing base is safe. 
}
function knownSyncedBase(){
 const userId=session?.user?.id;if(!userId)return null;
 if(syncedBase?.userId===userId)return syncedBase;
 try{
  const record=JSON.parse(localStorage.getItem('tb-cloud-synced-base-v1')||'null');
  if(record?.userId===userId&&Number.isFinite(Number(record.revision))){
   validateSnapshot(record.snapshot);return record;
  }
 }catch(_){}
 return null;
}
function localOriginMatches(base){
 try{
  if(Number(localStorage.getItem('tb-cloud-revision'))!==Number(base.revision))return false;
  const raw=localStorage.getItem('tb-cloud-local-origin-v1');
  if(!raw)return true; // Previous builds did not persist mutation provenance.
  const origin=JSON.parse(raw);
  return origin.userId===base.userId&&Number(origin.revision)===Number(base.revision);
 }catch(_){return false;}
}
// First-save recovery must never bless a different tab, owner, or origin.
function firstSaveOriginAt(userId,serverRevision,originRevisions){
 try{
  if(localStorage.getItem('tb-cloud-user-id')!==userId||localStorage.getItem('tb-cloud-revision')!==String(serverRevision))return false;
  const origin=JSON.parse(localStorage.getItem('tb-cloud-local-origin-v1')||'null');
  return origin?.userId===userId&&originRevisions.includes(origin.revision);
 }catch(_){return false;}
}
function retainsFirstRoster(submitted,current){
 try{
  const ids=snapshot=>JSON.parse(snapshot.keys['tb-rpg-v2']).characters.map(c=>c.id);
  const old=ids(submitted),now=ids(current);
  return old.length>0&&old.every(id=>typeof id==='string'&&id&&now.includes(id));
 }catch(_){return false;}
}
window.addEventListener('storage',event=>{
 if(event.storageArea===localStorage&&(event.key===null||isSaveKey(event.key)||['tb-cloud-user-id','tb-cloud-revision','tb-cloud-local-origin-v1'].includes(event.key)))firstSaveExternalEpoch++;
});
function stampRestoredOrigin(userId,serverRevision){
 if(!userId||session?.user?.id!==userId)return;
 try{localStorage.setItem('tb-cloud-local-origin-v1',JSON.stringify({userId,revision:Number(serverRevision)||0}));}catch(_){}
}
function markLocalMutation(){
 // A suspended older tab may share newer storage metadata. Record the revision
 // actually observed by the writing tab, never the latest value in localStorage.
 if(restoring||!session||!savesReady||conflict||syncedBase?.userId!==session.user.id)return;
 try{localStorage.setItem('tb-cloud-local-origin-v1',JSON.stringify({userId:session.user.id,revision:syncedBase.revision}));}catch(_){}
}
function conflictJournalKey(local,remote){
 return 'tb-cloud-conflict-v1:'+encodeURIComponent(session.user.id)+':'+Number(remote.revision||0)+':'+Date.now();
}
async function archiveConflict(local,remote){
 const userId=session?.user?.id;if(!userId)throw new Error('Сессия аккаунта изменилась');
 const prefix='tb-cloud-conflict-v1:'+encodeURIComponent(userId)+':'+Number(remote.revision||0)+':';
 for(let i=0;i<localStorage.length;i++){const existing=localStorage.key(i);if(!existing?.startsWith(prefix))continue;try{const saved=JSON.parse(localStorage.getItem(existing));if(sameSave(saved.local,local)&&sameSave(saved.remote?.save_data,remote.save_data))return{kind:'local',key:existing};}catch(_){}}
 const base=conflictJournalKey(local,remote);let key=base+':'+Math.random().toString(36).slice(2),suffix=0;
 const value=JSON.stringify({userId,savedAt:new Date().toISOString(),local,remote});
 if(window.indexedDB){
  try{
   // Exact save bytes (excluding per-capture timestamp) identify repeated
   // conflicts. A secure digest keeps the IDB key small even on huge accounts.
   if(window.crypto?.subtle&&typeof TextEncoder!=='undefined'){
    const ordered=snapshot=>Object.keys(snapshot.keys).sort().map(k=>[k,snapshot.keys[k]]);
    const bytes=new TextEncoder().encode(JSON.stringify([userId,Number(remote.revision),ordered(local),ordered(remote.save_data)]));
    const hash=await window.crypto.subtle.digest('SHA-256',bytes);
    const digest=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
    const stableKey=prefix+'sha256:'+digest;
    const existing={kind:'idb',key:stableKey};
    if(await journalMatches(existing,{userId,local,remote}))return existing;
    key=stableKey;
   }
   if(await archiveWriteVerified(key,value))return{kind:'idb',key};
  }catch(error){console.warn('[Towerbound cloud] IndexedDB journal unavailable',error);}
 }
 while(localStorage.getItem(key)!==null)key=base+':'+(++suffix);
 // Compatibility fallback. Original saves remain untouched on failure.
 localStorage.setItem(key,value);return{kind:'local',key};
}
async function journalMatches(journal,pending){
 if(!journal)return false;
 try{
  const value=journal.kind==='idb'?await archiveRead(journal.key):localStorage.getItem(journal.key);
  const saved=JSON.parse(value||'null');
  return saved?.userId===pending.userId&&Number(saved.remote?.revision)===Number(pending.remote.revision)&&sameSave(saved.local,pending.local)&&sameSave(saved.remote?.save_data,pending.remote.save_data);
 }catch(_){return false;}
}
function describeSnapshot(snapshot){
 const p=snapshotProgress(snapshot);
 let game={};try{game=JSON.parse(snapshot?.keys?.['tb-rpg-v2']||'{}');}catch(_){}
 const chars=Array.isArray(game.characters)?game.characters.filter(Boolean):[];
 const count=items=>(Array.isArray(items)?items:[]).filter(Boolean).reduce((sum,item)=>sum+Math.max(1,Number(item.quantity)||1),0);
 const total=chars.reduce((sum,c)=>sum+count(c.bag)+count(c.gear),0);
 return{summary:'Героев: '+chars.length+' · макс. ур. '+p[0]+' · этаж '+p[1]+' · вещей '+total+' · алмазы '+(Number(game.account?.diamonds)||0),
 details:chars.map(c=>{
  const gear=Array.isArray(c.gear)?c.gear.filter(Boolean):[];
  return String(c.name||'Герой')+' (ур. '+(Number(c.level)||1)+', этаж '+(Number(c.progress?.highestEver)||0)+', вещей '+(count(c.bag)+gear.length)+', заточка +'+gear.reduce((sum,item)=>sum+(Number(item.refine)||0),0)+', серебро '+(Number(c.silver)||0)+')';
 }).join('\n')};
}

// A choice belongs to the exact pair displayed, including the server revision.
function matchesChoice(pending,local,remote){
 return pending && pending.userId===session?.user?.id &&
  Number(pending.remote.revision)===Number(remote.revision) &&
  sameSave(local,pending.local) && sameSave(remote.save_data,pending.remote.save_data);
}
async function openSaveConflict(local,remote){
 validateSnapshot(local);validateSnapshot(remote.save_data);
 if(matchesChoice(pendingConflict,local,remote))return;
 conflict=true;savesReady=false;dirty=false;
 const pending={userId:session.user.id,local,remote,journal:null};pendingConflict=pending;choiceEpoch++;
 try{pending.journal=await archiveConflict(local,remote);}catch(error){console.warn('[Towerbound cloud] conflict backup unavailable',error);}
 if(pendingConflict!==pending||session?.user?.id!==pending.userId)return;
 setStatus('ОБЛАКО · КОНФЛИКТ СОХРАНЕНИЙ','error');
 overlay.classList.add('open','save-conflict');document.body.appendChild(overlay);overlay.style.display='grid';overlay.style.visibility='visible';
 $('#tbCloudUseRemote').focus?.();$('#tbCloudAuth').hidden=true;$('#tbCloudChoices').hidden=false;$('#tbCloudSignedIn').hidden=true;
 const l=describeSnapshot(local),r=describeSnapshot(remote.save_data);
 $('#tbCloudIntro').textContent='Найдены разные сохранения. Выбери одну версию; предметы и валюта не объединяются.';
 $('#tbCloudLocalSummary').textContent=l.summary;$('#tbCloudRemoteSummary').textContent=r.summary;
 $('#tbCloudLocalDetails').textContent=l.details;$('#tbCloudRemoteDetails').textContent=r.details;
 $('#tbCloudAccount').textContent=session.user.email+' · облачная версия №'+remote.revision;
 pending.presented=true;
 say(pendingConflict.journal?'Обе версии сохранены в резервной копии. Выбери источник прогресса.':'Резервное хранилище недоступно. Обе версии оставлены без изменений. Не очищай данные игры. Повтори выбор после восстановления доступа.','error');
}
async function finishSourceChoice(snapshot){
 const userId=session?.user?.id,pending=pendingConflict;await rememberSynced(snapshot,revision);
 if(session?.user?.id!==userId||pendingConflict!==pending)throw new Error('Сессия аккаунта изменилась');
 pendingConflict=null;conflict=false;savesReady=true;dirty=!sameSave(localSnapshot(),snapshot);retryAfter=0;
 $('#tbCloudChoices').hidden=true;$('#tbCloudSignedIn').hidden=false;
 $('#tbCloudIntro').textContent='Облако подключено. Прогресс готов к синхронизации.';
 setStatus('ОБЛАКО · СОХРАНЕНО','online');say('Выбранная версия загружена · №'+revision+'.');
 overlay.classList.remove('save-conflict');close();window.dispatchEvent(new Event('towerbound-auth-change'));if(dirty)queueSave();
}
async function resolveSaveConflict(source){
 const pending=pendingConflict,userId=session?.user?.id;
 if(!pending||pending.userId!==userId)throw new Error('Конфликт относится к другой сессии');
 if(!pending.presented)throw new Error('Подожди, пока обновятся обе версии.');
 const generation=sessionGeneration;
 const current=()=>session?.user?.id===userId&&sessionGeneration===generation&&pendingConflict===pending;
 const latestRemote=await readRemoteChoice(pending,source);
 if(!current())throw new Error('Выбор устарел. Проверь аккаунт и обе версии заново.');
 if(!latestRemote?.save_data)throw new Error('Облачное сохранение не найдено');
 if(localStorage.getItem('tb-cloud-user-id')!==userId)throw new Error('Локальные данные принадлежат другой сессии');
 const currentLocal=localSnapshot();
 if(!matchesChoice(pending,currentLocal,latestRemote)){
  await openSaveConflict(currentLocal,latestRemote);throw new Error('Одна из версий изменилась. Проверь обновлённые версии и выбери заново.');
 }
 if(!await journalMatches(pending.journal,pending)){
  if(!current())throw new Error('Сессия аккаунта изменилась');
  pending.journal=await archiveConflict(pending.local,pending.remote);
 }
 if(!current()||localStorage.getItem('tb-cloud-user-id')!==userId||!sameSave(localSnapshot(),pending.local))throw new Error('Сохранение изменилось при резервировании; повтори выбор.');
 const selected=source==='local'?pending.local:pending.remote.save_data;
 if(source==='local'){
  try{await writeRemote(selected,Number(pending.remote.revision)||0);}
  catch(error){
   if(!current()||!(error?.code==='40001'||String(error?.message).includes('SAVE_CONFLICT')))throw error;
   const updated=await readRemote({timeoutMs:30000});
   if(!current()||!updated?.save_data)throw error;
   await openSaveConflict(localSnapshot(),updated);
   throw new Error('Облако обновилось во время выбора. Сравни версии ещё раз.');
  }
 }
 else revision=Number(pending.remote.revision)||0;
 // Recheck local storage after asynchronous reads/writes. Another tab could have edited it meanwhile.
 if(!current()||localStorage.getItem('tb-cloud-user-id')!==userId)throw new Error('Сессия аккаунта изменилась');
 if(!sameSave(localSnapshot(),pending.local)){
  const remote=await readRemote();if(remote?.save_data&&session?.user?.id===userId)await openSaveConflict(localSnapshot(),remote);
  throw new Error('Локальные данные изменились. Проверь версии повторно.');
 }
 if(source==='local'){
  // The chosen local state is already resident and the CAS has acknowledged it.
  window.dispatchEvent(new CustomEvent('towerbound-cloud-restore',{detail:{revision}}));stampRestoredOrigin(userId,revision);
 }else await restoreLocal(selected);
 await finishSourceChoice(selected);
}

async function restoreLocal(snapshot){
 validateSnapshot(snapshot);
 const restoreUser=session?.user?.id,previousOwnerAtStart=localStorage.getItem('tb-cloud-user-id'),previous=localSnapshot();
 if(snapshotHasCharacters(previous)&&!snapshotHasCharacters(snapshot))throw new Error('Защита сохранения: облачная версия пуста, локальный прогресс не будет затёрт');
 const cleanBase=knownSyncedBase(),archived=!!pendingConflict?.journal&&sameSave(pendingConflict.local,previous);
 if(!sameSave(previous,snapshot)&&!archived&&!(cleanBase&&sameSave(previous,cleanBase.snapshot))&&!backupLocalSnapshot()){
  const owner=localStorage.getItem('tb-cloud-user-id')||'',key='local-restore:'+encodeURIComponent(owner)+':'+Date.now()+':'+Math.random().toString(36).slice(2);
  if(!await archiveWriteVerified(key,JSON.stringify({userId:owner,savedAt:new Date().toISOString(),snapshot:previous})))throw new Error('Резервное хранилище недоступно. Локальное сохранение оставлено без изменений.');
 }
 await migrateStoredArchives();await moveLegacyBackup();
 if(session?.user?.id!==restoreUser||localStorage.getItem('tb-cloud-user-id')!==previousOwnerAtStart||!sameSave(localSnapshot(),previous))throw new Error('Локальные данные изменились; повтори загрузку.');
 restoring=true;
 const remoteKeys=new Set(Object.keys(snapshot.keys).filter(isSaveKey));
 const previousValues={...previous.keys};
 const previousOwner=localStorage.getItem('tb-cloud-user-id'),previousRevision=localStorage.getItem('tb-cloud-revision');
 try{
  for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(isSaveKey(k)&&!remoteKeys.has(k))localStorage.removeItem(k);}
  for(const [k,v] of Object.entries(snapshot.keys)){if(isSaveKey(k)&&typeof v==='string'){previousValues[k]=localStorage.getItem(k);if(previousValues[k]!==v)localStorage.setItem(k,v);}}
  localStorage.setItem('tb-cloud-user-id',session?.user?.id||'');localStorage.setItem('tb-cloud-revision',String(revision));
  window.dispatchEvent(new CustomEvent('towerbound-cloud-restore',{detail:{revision}}));
  // Synchronous game hydration may normalize legacy defaults or stack layouts.
  // These changes now derive from the chosen exact cloud revision.
  stampRestoredOrigin(restoreUser,revision);
 }catch(error){
  for(const [k,v] of Object.entries(previousValues))if(v===null){try{localStorage.removeItem(k);}catch(_){}}
  for(const [k,v] of Object.entries(previousValues))if(v!==null){try{localStorage.setItem(k,v);}catch(_){}}
  for(const [k,v] of [['tb-cloud-user-id',previousOwner],['tb-cloud-revision',previousRevision]])try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(_){}
  throw error;
 }finally{restoring=false;}
}
async function withAccountDbLock(task){
 const userId=session?.user?.id;
 if(!userId||!navigator.locks?.request||typeof AbortController==='undefined')return await task();
 // Safari can leave a tab waiting indefinitely for a Web Lock held by another
 // suspended game tab. Abort the queued request so cloud bootstrap cannot spin
 // forever; the caller will show a recoverable error and keep local saves intact.
 const controller=new AbortController();
 let acquired=false,timedOut=false,lockTimer=0;
 // Race the lock request itself: some mobile WebKit versions do not promptly
 // reject a queued request after AbortController.abort(). Never leave cloud
 // hydration pending forever, and never run a task if a late lock is granted.
 const timeoutError=()=>new Error('Облако занято другой вкладкой более 8 секунд. Закрой другие вкладки TowerBound и нажми «Повторить загрузку». Локальный прогресс не затронут.');
 const lockRequest=navigator.locks.request('towerbound-db-'+userId,{mode:'exclusive',signal:controller.signal},async()=>{
  acquired=true;clearTimeout(lockTimer);
  if(timedOut)throw timeoutError();
  return await task();
 });
 const timeoutRequest=new Promise((_,reject)=>{lockTimer=setTimeout(()=>{if(!acquired){timedOut=true;controller.abort();reject(timeoutError());}},8000);});
 try{return await Promise.race([lockRequest,timeoutRequest]);}
 catch(error){
  if(!acquired&&(timedOut||error?.name==='AbortError'))throw timeoutError();
  throw error;
 }finally{clearTimeout(lockTimer);}
}
// The server owns revision + updated_at: authenticated users cannot write
// player_saves directly and every save/wallet mutation advances both fields.
// A displayed/archived remote snapshot can therefore be reused after a tiny
// fresh version check; if either field changed (or recovery used history),
// fall back to the full exact read before allowing a source choice.
async function readRemoteChoice(pending,source){
 const known=pending?.remote,userId=session?.user?.id;
 if(source!=='remote'||!known?.save_data||known.recoveredFromHistory||!known.updated_at||!Number.isSafeInteger(Number(known.revision)))return await readRemote({timeoutMs:30000});
 const current=await withAccountDbLock(async()=>{
  if(session?.user?.id!==userId)throw new Error('Сессия аккаунта изменилась; загрузка отменена');
  const {data,error}=await cloudSaveRow('revision,updated_at',userId,'Проверка версии облачного сохранения',30000);
  if(error)throw error;
  if(session?.user?.id!==userId)throw new Error('Сессия аккаунта изменилась; загрузка отменена');
  return data;
 });
 if(current&&Number(current.revision)===Number(known.revision)&&String(current.updated_at)===String(known.updated_at))return known;
 return await readRemote({timeoutMs:30000});
}
async function readRemote({timeoutMs=CLOUD_TIMEOUT_MS}={}){
 const userId=session?.user?.id;
 if(!userId)throw new Error('Сначала войди в облачный аккаунт');
 return await withAccountDbLock(async()=>{
  if(session?.user?.id!==userId)throw new Error('Сессия аккаунта изменилась; загрузка отменена');
  const {data,error}=await cloudSaveRow('save_data,revision,updated_at',userId,'Загрузка облачного сохранения',timeoutMs);
  if(error)throw error;
  let best=data?.save_data||null,history=[];
  if(!best){
   try{
    const result=await cloudRest('player_save_history',{select:'save_data,revision,updated_at',user_id:'eq.'+userId,order:'revision.desc',limit:25},{},'Проверка резервных сохранений',8000,()=>client.from('player_save_history').select('save_data,revision,updated_at').eq('user_id',userId).order('revision',{ascending:false}).limit(25));
    if(!result.error&&Array.isArray(result.data))history=result.data;
   }catch(historyError){console.warn('[Towerbound cloud] save history unavailable; using current save',historyError);}
  }
  if(best)validateSnapshot(best);
  for(const entry of history){try{validateSnapshot(entry.save_data);if(!best||compareProgress(entry.save_data,best)>0)best=entry.save_data;}catch(historyError){console.warn('[Towerbound cloud] invalid history revision skipped',entry.revision,historyError);}}
  if(!data&&best)return{save_data:best,revision:0,updated_at:null,recoveredFromHistory:true};
  if(data&&best&&best!==data.save_data)return{...data,save_data:best,recoveredFromHistory:true};
  return data;
 });
}
async function writeRemote(snapshot,expected){
 const userId=session?.user?.id;
 if(!userId)throw new Error('Сначала войди в облачный аккаунт');
 validateSnapshot(snapshot);
 if((Number(expected)>0||snapshotHasCharacters(snapshot))&&!snapshotHasWritableCharacters(snapshot))throw new Error('SAVE_GUARD_BLOCKED · Пустое сохранение не может заменить существующего персонажа');
 return await withAccountDbLock(async()=>{
  if(session?.user?.id!==userId)throw new Error('Сессия аккаунта изменилась; запись отменена');
  const owner=localStorage.getItem('tb-cloud-user-id');if(owner&&owner!==userId)throw new Error('Локальные данные принадлежат другому аккаунту; запись отменена');
  const expectedRevision=Number(expected)||0,generation=sessionGeneration;
  const emptyBase=expectedRevision===0&&revision===0&&syncing&&savesReady?knownSyncedBase():null;
  const firstAttempt=emptyBase?.userId===userId&&emptyBase.revision===0&&!snapshotHasCharacters(emptyBase.snapshot)&&firstSaveOriginAt(userId,0,[0])&&snapshotHasWritableCharacters(snapshot)&&retainsFirstRoster(snapshot,snapshot)?{
   userId,generation,base:emptyBase,submitted:JSON.parse(JSON.stringify(snapshot)),externalEpoch:firstSaveExternalEpoch
  }:null;
  const rememberAmbiguousFirst=()=>{if(firstAttempt&&session?.user?.id===userId&&sessionGeneration===generation)firstSaveReceipt=firstAttempt;};
  let response;
  try{response=await cloudRest('rpc/save_player_game',{}, {method:'POST',body:{p_save_data:snapshot,p_expected_revision:expectedRevision}},'Запись облачного сохранения',30000,()=>client.rpc('save_player_game',{p_save_data:snapshot,p_expected_revision:expectedRevision}));}
  catch(error){if(session?.user?.id===userId){reconcilePending=true;rememberAmbiguousFirst();}throw error;}
  const {data,error}=response;
  if(error){
   // A transport failure can happen after the transaction committed. Known
   // SQL/API errors are explicit rejections, but never resend an ambiguous
   // mutation until a fresh authoritative read has resolved its revision.
   const code=String(error.code||''),message=String(error.message||'');
   const gateway=Number(error.httpStatus||response.status)===504;
   const guardedGateway=gateway&&(expectedRevision>0||!!firstAttempt);
   if(session?.user?.id===userId&&(guardedGateway||(!code||code==='CLOUD_REQUEST_TIMEOUT'||/^5\d\d$/.test(code)||/network|fetch|aborterror|gateway timeout/i.test(message))&&!['PGRST002','PGRST003'].includes(code))){reconcilePending=true;rememberAmbiguousFirst();}
   throw error;
  }
  if(session?.user?.id!==userId||localStorage.getItem('tb-cloud-user-id')&&localStorage.getItem('tb-cloud-user-id')!==userId)throw new Error('Сессия аккаунта изменилась во время записи; локальная версия сохранена');
  const row=Array.isArray(data)?data[0]:data;
  if(!row||!Number.isFinite(Number(row.revision)))throw new Error('Сервер не вернул новую версию сохранения');
  revision=Number(row.revision);cloudRetryCount=0;firstSaveReceipt=null;
  await rememberSynced(snapshot,revision);
  if(session?.user?.id!==userId)throw new Error('Сессия аккаунта изменилась во время записи');
  return row;
 });
}
async function loadGame(){return await readRemote();}
async function refreshFromServer(){
 // A refresh started before the dialog opened must not replace a later choice.
 const generation=sessionGeneration,epoch=choiceEpoch;
 const guard=()=>{
  if(generation!==sessionGeneration)throw new Error('Сессия аккаунта изменилась');
  if(epoch!==choiceEpoch||conflict||pendingConflict)throw new Error('SAVE_CONFLICT · Выбери источник прогресса');
 };
 guard();
 const userId=session?.user?.id,owner=localStorage.getItem('tb-cloud-user-id');if(owner&&owner!==userId)throw new Error('Локальные данные принадлежат другому аккаунту; обновление отменено');
 const remote=await readRemote();if(session?.user?.id!==userId)throw new Error('Сессия аккаунта изменилась');if(!remote?.save_data)throw new Error("Облачное сохранение не найдено");
 guard();
 const local=localSnapshot(),base=knownSyncedBase();
 if(sameSave(local,remote.save_data)){revision=Number(remote.revision)||0;await rememberSynced(remote.save_data,revision);if(session?.user?.id===userId)dirty=false;return;}
 if(base&&Number(remote.revision)>=Number(base.revision)&&sameSave(local,base.snapshot)||!hasLocal(local)){
  revision=Number(remote.revision)||0;await restoreLocal(remote.save_data);if(session?.user?.id!==userId)throw new Error('Сессия аккаунта изменилась');await rememberSynced(remote.save_data,revision);if(session?.user?.id===userId){dirty=!sameSave(localSnapshot(),remote.save_data);if(dirty)queueSave();}return;
 }
 // If the server still has our acknowledged base, nothing changed on its side.
 // Leave local mutations for the regular compare-and-swap save loop.
 if(base&&Number(remote.revision)===Number(base.revision)&&sameSave(remote.save_data,base.snapshot))return;
 await openSaveConflict(local,remote);
 throw new Error("SAVE_CONFLICT · Облачная версия содержит другие изменения. Выбери источник прогресса.");
}
async function reloadAuthoritative(){
 if(!session)throw new Error('Для обновления сохранения войди в аккаунт');
 await refreshFromServer();return revision;
}
async function saveGame(snapshot=localSnapshot(),expected=revision){if(conflict)throw new Error('SAVE_CONFLICT · Выбери источник прогресса');if(reconcilePending)throw new Error('SAVE_RECONCILE_REQUIRED · Сначала проверим облачную версию');return await writeRemote(snapshot,expected);}

async function chooseSource(remote){
 const userId=session?.user?.id;await hydrateArchive(userId);if(session?.user?.id!==userId)throw new Error('Сессия аккаунта изменилась');
 const local=localSnapshot(),localExists=hasLocal(local),owner=localStorage.getItem('tb-cloud-user-id')||'',sameUser=owner===session.user.id;
 const base=knownSyncedBase();
 if(!remote){
  if(owner&&!sameUser&&snapshotHasCharacters(local))throw Object.assign(new Error('Локальное сохранение принадлежит другому аккаунту; оно не будет перенесено.'),{code:'SAVE_OWNER_MISMATCH'});
  revision=0;const hasCharacters=snapshotHasCharacters(local);say('В облаке пока нет сохранения.');
  if(hasCharacters){await writeRemote(local,0);setStatus('ОБЛАКО · СОХРАНЕНО','online');say('Локальный прогресс привязан к аккаунту и сохранён в облаке.');}
  else{revision=0;await rememberSynced(local,0);setStatus('ОБЛАКО · ГОТОВО','online');say('Аккаунт подключён. После создания персонажа прогресс будет сохранён.');}
  $('#tbCloudChoices').hidden=true;$('#tbCloudSignedIn').hidden=false;return;
 }
 validateSnapshot(remote.save_data);
 const localHasCharacters=snapshotHasCharacters(local),remoteHasCharacters=snapshotHasCharacters(remote.save_data);
 if(sameSave(local,remote.save_data)){revision=Number(remote.revision)||0;await rememberSynced(remote.save_data,revision);if(session?.user?.id===userId)dirty=false;return;}
 // Different/unbound browser profiles are not candidate saves for this account.
 // Never infer that a same-account hero is stale from level, XP or floor alone.
 if(remoteHasCharacters&&(!sameUser||!localHasCharacters||!localExists||base&&Number(remote.revision)>=Number(base.revision)&&sameSave(local,base.snapshot))){
  revision=Number(remote.revision)||0;await restoreLocal(remote.save_data);if(session?.user?.id!==userId)throw new Error('Сессия аккаунта изменилась');await rememberSynced(remote.save_data,revision);if(session?.user?.id===userId){dirty=!sameSave(localSnapshot(),remote.save_data);if(dirty)queueSave();}return;
 }
 // Same authenticated owner, exact previously acknowledged snapshot and exact revision:
 // no cloud-side changes occurred while the device was offline. The mutation
 // origin guard also rejects a write from a suspended tab on an older revision.
 if(sameUser&&base?.userId===session.user.id&&Number(remote.revision)===Number(base.revision)&&sameSave(remote.save_data,base.snapshot)&&localOriginMatches(base)){
  syncedBase=base;revision=Number(base.revision);conflict=false;dirty=true;
  $('#tbCloudChoices').hidden=true;$('#tbCloudSignedIn').hidden=false;
  setStatus('ЛОКАЛЬНО · ОБЛАКО ОЖИДАЕТ','pending');return;
 }
 await openSaveConflict(local,remote);
}
async function onSession(next,force=false){
 updateSameSessionToken(next);
 // A retry for the same user must not tear down the dialog while its read is pending.
 if(pendingConflict && next?.user?.id===pendingConflict.userId && session?.user?.id===pendingConflict.userId)return sessionTask;
 const sessionKey=next?.user?.id||'signed-out';
 if(sessionKey===handledSessionKey&&(sessionBusy||!force))return sessionTask;
 handledSessionKey=sessionKey;sessionBusy=true;lastCloudError='';
 const generation=++sessionGeneration,isCurrent=()=>generation===sessionGeneration;firstSaveReceipt=null;
 sessionTask=(async()=>{
  if(session?.user?.id!==next?.user?.id){syncedBase=null;dirty=false;retryAfter=0;reconcilePending=false;}pendingConflict=null;conflict=false;session=next;savesReady=false;remoteHasCharacters=false;
  if(!session){
   dirty=false;setStatus('АККАУНТ · НУЖЕН ВХОД','local');$('#tbCloudAuth').hidden=false;$('#tbCloudChoices').hidden=true;$('#tbCloudSignedIn').hidden=true;$('#tbCloudAccount').textContent='';hideLoginGate();
   if(isCurrent()){sessionBusy=false;window.dispatchEvent(new Event('towerbound-auth-change'));}
   return;
  }
  hideLoginGate();$('#tbCloudTitle').textContent='Облачный аккаунт Towerbound';$('#tbCloudIntro').textContent='Игровой аккаунт подключён. Прогресс синхронизируется с облаком.';
  $('#tbCloudAuth').hidden=true;$('#tbCloudChoices').hidden=true;$('#tbCloudSignedIn').hidden=true;$('#tbCloudAccount').textContent=session.user.email||session.user.id;
  setStatus('ОБЛАКО · ПОДКЛЮЧЕНИЕ…','pending');say('Проверяем облачное сохранение…');
  let loadPhase='read';
  try{
   const remote=await loadGame();
   if(!isCurrent())return;
   remoteHasCharacters=snapshotHasCharacters(remote?.save_data);
   loadPhase='restore';await chooseSource(remote);
   if(!isCurrent())return;
   reconcilePending=false;
   if(!conflict){savesReady=true;$('#tbCloudIntro').textContent='Облако подключено. Прогресс готов к синхронизации.';say('Облако подключено. Сохранение готово к синхронизации.');if(dirty)queueSave();}
  }catch(e){
   if(!isCurrent())return;
   savesReady=false;lastCloudError=e?.code==='SAVE_OWNER_MISMATCH'?'Локальное сохранение принадлежит другому аккаунту. Оно не изменено.':'Не удалось загрузить облачное сохранение';
   window.TowerboundErrorJournal?.record('CLOUD_LOAD_FAILED',{error:e});console.error('[Towerbound cloud] CLOUD_LOAD_FAILED');setStatus('ОБЛАКО · ОШИБКА','error');status.detail=e?.code==='SAVE_OWNER_MISMATCH'?'SAVE_OWNER_MISMATCH':'CLOUD_LOAD_FAILED';status.loadCode=cloudLoadFailureCode(e,loadPhase);
   $('#tbCloudIntro').textContent='Не удалось подключить облачное сохранение.';
   say('Не удалось загрузить сохранение: '+lastCloudError+'. Локальные данные не изменены.','error');
  }finally{
   if(isCurrent()){sessionBusy=false;window.dispatchEvent(new Event('towerbound-auth-change'));}
  }
 })();
 return sessionTask;
}
// After the first stale write, resolve it against a fresh server read before
// any later RPC. A failed pool/network read leaves this barrier in place.
async function reconcileStaleRevision(){
 const userId=session?.user?.id;
 const remote=await readRemote();
 if(session?.user?.id!==userId)throw new Error('Сессия аккаунта изменилась');
 const latestLocal=localSnapshot();
 const receipt=firstSaveReceipt;
 if(receipt){
  const base=knownSyncedBase(),sameSource=receipt.userId===userId&&receipt.generation===sessionGeneration&&receipt.externalEpoch===firstSaveExternalEpoch&&revision===0&&base===receipt.base&&firstSaveOriginAt(userId,0,[0])&&snapshotHasWritableCharacters(latestLocal)&&retainsFirstRoster(receipt.submitted,latestLocal);
  // A fresh absent row is the only basis for retrying the original CAS0.
  if(sameSource&&!remote){
   firstSaveReceipt=null;reconcilePending=false;dirty=true;cloudRetryCount=0;retryAfter=0;
   setStatus('ЛОКАЛЬНО · ОБЛАКО ОЖИДАЕТ','pending');return null;
  }
  // Exact immutable submitted payload (including top-level metadata and
  // every key) on revision 1 proves this first write committed. Do not compare
  // only the newest local snapshot: the same tab may have continued playing.
  if(sameSource&&remote?.revision===1&&!remote.recoveredFromHistory&&sameJsonValue(remote.save_data,receipt.submitted)){
   revision=1;await rememberSynced(remote.save_data,revision);
   if(session?.user?.id!==userId||sessionGeneration!==receipt.generation)throw new Error('Сессия аккаунта изменилась');
   const current=localSnapshot();
   firstSaveReceipt=null;reconcilePending=false;cloudRetryCount=0;retryAfter=0;
   if(sameSave(current,remote.save_data)){
    dirty=false;setStatus('ОБЛАКО · СИНХРОНИЗИРОВАНО','online');say('Облако уже содержит актуальную копию прогресса · версия '+revision+'.');return true;
   }
   if(receipt.externalEpoch===firstSaveExternalEpoch&&firstSaveOriginAt(userId,1,[0,1])&&snapshotHasWritableCharacters(current)&&retainsFirstRoster(receipt.submitted,current)){
    stampRestoredOrigin(userId,1);
    if(firstSaveOriginAt(userId,1,[1])){dirty=true;setStatus('ЛОКАЛЬНО · ОБЛАКО ОЖИДАЕТ','pending');return null;}
   }
   await openSaveConflict(current,remote);if(session?.user?.id!==userId)throw new Error('Сессия аккаунта изменилась');dirty=false;return false;
  }
  firstSaveReceipt=null; // No proof: preserve original explicit conflict path.
 }
 if(!remote?.save_data)throw new Error('Сервер сообщил о конфликте, но актуальное сохранение не найдено');
 if(sameSave(latestLocal,remote.save_data)){
  revision=Number(remote.revision)||0;await rememberSynced(remote.save_data,revision);
  if(session?.user?.id!==userId)throw new Error('Сессия аккаунта изменилась');
  reconcilePending=false;dirty=!sameSave(localSnapshot(),remote.save_data);cloudRetryCount=0;retryAfter=0;
  setStatus('ОБЛАКО · СИНХРОНИЗИРОВАНО','online');say('Облако уже содержит актуальную копию прогресса · версия '+revision+'.');return true;
 }
 const base=knownSyncedBase();
 // A disconnected transport may have failed before the RPC reached the
 // server. Only a fresh, exact acknowledged base with the same revision,
 // owner and local mutation provenance proves it is safe to retry the CAS.
 // The next loop still writes the newest local snapshot; do not report the
 // save as completed merely because this authoritative check succeeded.
 if(base&&base.userId===userId&&localStorage.getItem('tb-cloud-user-id')===userId&&Number(remote.revision)===Number(base.revision)&&sameSave(remote.save_data,base.snapshot)&&localOriginMatches(base)&&snapshotHasWritableCharacters(latestLocal)){
  revision=Number(base.revision);reconcilePending=false;dirty=true;cloudRetryCount=0;retryAfter=0;
  setStatus('ЛОКАЛЬНО · ОБЛАКО ОЖИДАЕТ','pending');return null;
 }
 if(base&&Number(remote.revision)>=Number(base.revision)&&sameSave(latestLocal,base.snapshot)){
  revision=Number(remote.revision)||0;await restoreLocal(remote.save_data);await rememberSynced(remote.save_data,revision);
  if(session?.user?.id!==userId)throw new Error('Сессия аккаунта изменилась');
  reconcilePending=false;dirty=!sameSave(localSnapshot(),remote.save_data);cloudRetryCount=0;retryAfter=0;return true;
 }
 await openSaveConflict(latestLocal,remote);if(session?.user?.id!==userId)throw new Error('Сессия аккаунта изменилась');reconcilePending=false;dirty=false;return false;
}
async function saveLoop(){
 if(!session||!client||!savesReady||conflict)return false;
 if(Date.now()<retryAfter){
  // A flush can clear the existing timer before it enters this backoff branch.
  // Keep the dirty local snapshot scheduled even when we decline the immediate write.
  if(dirty&&session&&!conflict){clearTimeout(timer);timer=setTimeout(saveLoop,Math.max(80,retryAfter-Date.now()));}
  return false;
 }
 if(!dirty)return true;
 if(syncing){dirty=true;return false;}
 syncing=true;let saved=false,attempts=0;
 try{
  while(dirty&&session&&!conflict&&attempts<4){
   attempts++;dirty=false;
   if(reconcilePending){const reconciled=await reconcileStaleRevision();if(reconciled===null)continue;saved=reconciled;break;}
   const snapshot=validateSnapshot(localSnapshot());
   if(!snapshotHasWritableCharacters(snapshot)&&!snapshotHasCharacters(snapshot)&&revision===0){dirty=false;saved=true;break;}
   if(!snapshotHasWritableCharacters(snapshot))throw new Error('SAVE_GUARD_BLOCKED · Локальное сохранение пустое; облачный персонаж защищён');
   try{
    await saveGame(snapshot,revision);
    retryAfter=0;
    saved=true;
    setStatus('ОБЛАКО · СИНХРОНИЗИРОВАНО','online');
    say('Прогресс сохранён в облаке · версия '+revision+'.');
   }catch(error){
    const errorCode=String(error?.code||''),errorMessage=String(error?.message||error);
    const isBusy=errorCode==='55P03'||/SAVE_BUSY/.test(errorMessage);
    if(isBusy){
     window.TowerboundErrorJournal?.record('CLOUD_BUSY',{error});
     retryAfter=Date.now()+10000+Math.floor(Math.random()*10000);dirty=true;
     setStatus('ОБЛАКО · ОЖИДАНИЕ','pending');
     say('Другая запись уже выполняется. Прогресс останется на устройстве; облако повторит сохранение автоматически.');break;
    }
    const isConflict=errorMessage.includes('SAVE_CONFLICT')||errorCode==='40001';
    if(!isConflict)throw error;
    reconcilePending=true;window.TowerboundErrorJournal?.record('CLOUD_CONFLICT',{error});
    const reconciled=await reconcileStaleRevision();if(reconciled===null)continue;saved=reconciled;break;
   }
  }
  if(dirty&&attempts>=4){
   saved=false;
   setStatus('ОБЛАКО · ПОВТОР СИНХРОНИЗАЦИИ','error');
   say('Не удалось завершить синхронизацию после нескольких попыток. Локальный прогресс оставлен на устройстве. Нажми «Синхронизировать сейчас».','error');
  }
 }catch(error){
  saved=false;dirty=true;
  const errorCode=String(error?.code||''),errorMessage=String(error?.message||error);
  if(errorCode==='PGRST002'||errorCode==='PGRST003'||errorCode==='CLOUD_REQUEST_TIMEOUT'||/schema cache|connection pool|HTTP 503|HTTP 504|превышено время ожидания/i.test(errorMessage)){
   cloudRetryCount=Math.min(cloudRetryCount+1,5);
   retryAfter=Date.now()+Math.min(120000,15000*Math.pow(2,cloudRetryCount-1))+Math.floor(Math.random()*5000);
  }else retryAfter=Date.now()+15000;
  window.TowerboundErrorJournal?.record('CLOUD_SAVE_FAILED',{error});console.error('[Towerbound cloud] CLOUD_SAVE_FAILED');
  status.detail='CLOUD_SAVE_FAILED';setStatus('ОБЛАКО · ОШИБКА СОХРАНЕНИЯ','error');
  say('Не удалось сохранить прогресс в облако. Локальная копия сохранена.','error');
 }finally{
  syncing=false;
  // Let explicit flush requests continue after an in-flight autosave settles.
  const waiters=saveWaiters.splice(0);
  for(const resolve of waiters)resolve();
  // Drain the newest snapshot if another action arrived during the RPC.
  if(dirty&&session&&!conflict){clearTimeout(timer);timer=setTimeout(saveLoop,Math.max(80,retryAfter-Date.now()));}
 }
 return saved;
}
async function syncNow(){
 if(!session||!client)throw new Error('Сначала войди в облачный аккаунт');
 if(reconcilePending&&Date.now()<retryAfter)throw new Error('Облако ожидает подтверждения версии. Повтори позже. Локальный прогресс сохранён.');
 if(Date.now()<retryAfter)throw new Error('Облако временно занято. Повторим автоматически; локальный прогресс сохранён.');
 if(conflict)throw new Error('Есть конфликт сохранений: выбери версию в окне облачного аккаунта');
 if(!savesReady){await onSession(session,true);if(!savesReady)throw new Error('Облачное сохранение ещё не загружено. Повтори попытку через несколько секунд.');}
 if(conflict)throw new Error('Есть конфликт сохранений: выбери версию в окне облачного аккаунта');
 clearTimeout(timer);dirty=true;retryAfter=0;
 while(syncing)await new Promise(resolve=>setTimeout(resolve,40));
 const saved=await saveLoop();
 if(!saved)throw new Error(status.text||'Не удалось синхронизировать сохранение');
 return{revision,status:{...status}};
}
function queueSave(){
 if(restoring)return;
 dirty=true;
 if(!session||!savesReady||conflict)return;
 // Coalesce same-tick mutations, then persist promptly.
 clearTimeout(timer);
 timer=setTimeout(saveLoop,Math.max(80,retryAfter-Date.now()));
}
async function flushSave(){
 if(restoring)return false;
 dirty=true;if(!session||!client||!savesReady||conflict)return false;
 clearTimeout(timer);
 // A background autosave may already own the RPC lock. Wait for it to finish,
 // then flush the newest snapshot instead of reporting a false failure.
 if(syncing)await new Promise(resolve=>saveWaiters.push(resolve));
 if(!session||!client||!savesReady||conflict)return false;
 clearTimeout(timer);
 return await saveLoop();
}
// Any module (engine, endgame, social) may write save keys directly; mark the cloud copy dirty on every such write.
try{const proto=Storage.prototype,rawSet=proto.setItem,rawRemove=proto.removeItem;
 proto.setItem=function(k,v){const r=rawSet.apply(this,arguments);try{if(this===window.localStorage&&isSaveKey(k)){markLocalMutation();queueSave();}}catch(_){}return r;};
 proto.removeItem=function(k){const r=rawRemove.apply(this,arguments);try{if(this===window.localStorage&&isSaveKey(k)){markLocalMutation();queueSave();}}catch(_){}return r;};
}catch(e){console.warn('[Towerbound cloud] storage hook skipped',e);}
function resumeDirtySave(){
 if(!document.hidden&&dirty&&session&&savesReady&&!syncing&&!restoring&&!conflict){clearTimeout(timer);saveLoop();}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&session&&!conflict){clearTimeout(timer);saveLoop();}else resumeDirtySave();});
window.addEventListener('pageshow',resumeDirtySave);
window.addEventListener('pagehide',()=>{if(session&&!conflict){clearTimeout(timer);flushSave();}});
// When connectivity returns, do not wait for an offline retry backoff (up to 2 minutes).
window.addEventListener('online',()=>{if(session&&!conflict&&dirty){retryAfter=0;clearTimeout(timer);queueSave();}});
setInterval(()=>{if(session&&!conflict&&dirty&&Date.now()>=retryAfter)saveLoop();},5000);
$('#tbCloudSignIn').addEventListener('click',async()=>{const button=$('#tbCloudSignIn');if(button.disabled)return;button.disabled=true;try{say('Входим в игру и загружаем сохранение…');await signIn($('#loginInput').value,$('#passInput').value,$('#tbCloudRememberMe').checked);}catch(e){say(localizedAuthError(e,'Не удалось войти'),'error');}finally{button.disabled=false;}});
$('#tbCloudSignUp').addEventListener('click',async()=>{try{say('Создаём игровой аккаунт…');await signUp($('#loginInput').value,$('#passInput').value,$('#tbCloudRememberMe').checked);}catch(e){say(localizedAuthError(e,'Не удалось зарегистрироваться'),'error');}});
$('#tbCloudGoogle').addEventListener('click',async()=>{try{await ensureAuthClient();say('Открываем Google…');const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:window.location.origin+window.location.pathname}});if(error)throw error;}catch(e){say(e.message||'Вход через Google не настроен');}});
for(const [id,source] of [['#tbCloudUseRemote','remote'],['#tbCloudUseLocal','local']]){
 $(id).addEventListener('click',async()=>{
  const remoteButton=$('#tbCloudUseRemote'),localButton=$('#tbCloudUseLocal');
  if(remoteButton.disabled||localButton.disabled)return;
  remoteButton.disabled=localButton.disabled=true;
  try{say('Проверяем актуальность выбранного сохранения…');await resolveSaveConflict(source);}catch(error){say(error.message||'Не удалось применить сохранение','error');}
  finally{remoteButton.disabled=localButton.disabled=false;}
 });
}
$('#tbCloudConflictSignOut').addEventListener('click',async()=>{try{await signOut();}catch(error){say(error.message||'Не удалось выйти','error');}});
$('#tbCloudSyncNow').addEventListener('click',async()=>{try{await syncNow();say('Синхронизация завершена · версия '+revision+'.');}catch(error){say(error.message||'Не удалось синхронизировать');}});
$('#tbCloudSignOut').addEventListener('click',async()=>{try{setRemember(false);await client.auth.signOut();conflict=false;showLoginGate();say('Вы вышли. Для продолжения войди снова.');}catch(e){say(e.message);}});
let connecting=null;
function ensureAuthClient(){
 if(connecting)return connecting;
 if(client&&authInitialized)return Promise.resolve();
 if(!cfg.url||!cfg.publishableKey)return Promise.reject(new Error('Вход временно недоступен. Не загружены настройки облака.'));
 connecting=(async()=>{
  if(!window.supabase?.createClient){
   const script=document.createElement('script');
   script.src='./supabase-2.120.0.js';
   try{
    await withTimeout(new Promise((resolve,reject)=>{
     script.onload=resolve;script.onerror=reject;document.head.appendChild(script);
    }),'Подключение аккаунта',10000);
   }catch(_){throw new Error('Не удалось загрузить модуль входа. Проверь сеть и нажми «Войти» ещё раз.')}
   finally{script.onload=script.onerror=null;script.remove()}
  }
  if(!window.supabase?.createClient)throw new Error('Модуль входа недоступен. Повтори вход.');
  if(!client)await init();
  if(!client||!authInitialized)throw new Error('Подключение не завершено. Повтори вход.');
 })().finally(()=>{connecting=null});
 return connecting;
}
function init(){
 if(!cfg.url||!cfg.publishableKey){
  setStatus('АККАУНТ · НУЖНА НАСТРОЙКА','local');
  button.title='Нужно создать Supabase-проект и заполнить supabase-config.js';
  $('#tbCloudIntro').textContent='Облачный модуль установлен, но ещё не подключён к Supabase. Локальное сохранение продолжает работать.';
  say('Для входа нужен URL проекта и publishable key Supabase.');$('#tbCloudSignIn').disabled=$('#tbCloudSignUp').disabled=true;resolveCloudBootstrap({ready:false,reason:'missing-config'});window.dispatchEvent(new Event('towerbound-cloud-ready'));return;
 }
 client=window.supabase.createClient(cfg.url,cfg.publishableKey,{global:{fetch:authNetworkFetch},auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 client.auth.onAuthStateChange((event,next)=>{if(!authInitialized)return;if(event==='TOKEN_REFRESHED')updateSameSessionToken(next);const sequence=++authEventSequence;if(event==='SIGNED_OUT'&&ignoreSignedOutEvents>0){ignoreSignedOutEvents--;return;}diagnosticAuthTasks++;setTimeout(async()=>{try{if(sequence!==authEventSequence)return;let current=null;try{const result=await client.auth.getSession();if(result?.error)throw result.error;current=result?.data?.session||null;}catch(error){console.warn('[Towerbound cloud] auth event session verification failed',error);return;}if(sequence!==authEventSequence)return;const eventUser=next?.user?.id||null,currentUser=current?.user?.id||null;if(eventUser!==currentUser)return;void onSession(current);}finally{diagnosticAuthTasks--; }},0);});
 return withTimeout(client.auth.getSession(),'Проверка сессии').then(async({data,error})=>{if(error)throw error;let active=data.session;if(active&&!remembered()){await client.auth.signOut();active=null;}authInitialized=true;handledSessionKey='';if(active){session=active;setStatus('ОБЛАКО · ЗАГРУЗКА В ФОНЕ','pending');/* Release the game engine as soon as the locally persisted auth session is known. Cloud save hydration runs independently. */resolveCloudBootstrap({ready:true,signedIn:true,cloudLoading:true});window.dispatchEvent(new Event('towerbound-cloud-ready'));setTimeout(()=>{void onSession(active);},0);}else{session=null;hideLoginGate();setStatus('АККАУНТ · НУЖЕН ВХОД','local');resolveCloudBootstrap({ready:true,signedIn:false,cloudLoading:false});window.dispatchEvent(new Event('towerbound-cloud-ready'));}}).catch(e=>{window.TowerboundErrorJournal?.record('CLOUD_LOAD_FAILED',{error:e});console.error('[Towerbound cloud] CLOUD_LOAD_FAILED');authInitialized=true;hideLoginGate();setStatus('ОБЛАКО · ОШИБКА','error');say((e.message||'Не удалось проверить сессию')+' · локальные данные не затронуты','error');resolveCloudBootstrap({ready:false,error:e.message||String(e)});window.dispatchEvent(new Event('towerbound-cloud-ready'));});
}
$('#tbCloudSignUp').disabled=$('#tbCloudSignIn').disabled=$('#tbCloudGoogle').disabled=!cfg.url||!cfg.publishableKey;
if(!cfg.url||!cfg.publishableKey)init();
else ensureAuthClient().catch(error=>{
 setStatus('ОБЛАКО · ПОВТОРИ ВХОД','error');
 say(error.message,'error');
 resolveCloudBootstrap({ready:false,reason:'sdk-unavailable'});
 window.dispatchEvent(new Event('towerbound-cloud-ready'));
});
window.TowerboundCloudReady=cloudBootstrap;window.TowerboundCloud={get configured(){return !!client;},get signedIn(){return !!session;},get savesReady(){return savesReady;},get revision(){return revision;},get client(){return client;},get session(){return session;},open,recoveryStatus:cloudRecoveryStatus,loadGame:trackedCloud(loadGame),refreshFromServer:trackedCloud(refreshFromServer),reloadAuthoritative:trackedCloud(reloadAuthoritative),saveGame:trackedCloud(saveGame),queueSave,submitBugReport:trackedCloud(submitBugReport),getSeasonElection,inventoryUndoRpc,marketRpc,flushSave:trackedCloud(flushSave),syncNow:trackedCloud(syncNow),retryLoad:async()=>{if(pendingConflict)throw new Error('SAVE_CONFLICT · Выбери источник прогресса');if(reconcilePending&&Date.now()<retryAfter)throw new Error('Облако ожидает подтверждения версии. Повтори позже. Локальный прогресс сохранён.');if(!session)throw new Error('Сначала войди в аккаунт');await onSession(session,true);if(!savesReady)throw new Error(lastCloudError||'Облачное сохранение не подтверждено');return true;},signIn:trackedCloud(signIn),signUp:trackedCloud(signUp),signOut:trackedCloud(signOut),status:()=>({...status,remoteHasCharacters,localBackup:localBackupSummary()}),inspectLocalBackup:localBackupSummary,restoreLocalBackup:trackedCloud(restoreLocalBackup),requireLogin:()=>showLoginGate(true)};
})();