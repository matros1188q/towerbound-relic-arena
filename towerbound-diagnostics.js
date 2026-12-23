/* Local, bounded diagnostic codes only. No raw error messages, stack, save data,
   account identity, URLs, telemetry, or access to gameplay storage. */
(function(root,factory){
 "use strict";
 const api=factory();
 if(typeof module==="object"&&module.exports){module.exports=api;return;}
 if(!root?.document||root.TowerboundErrorJournal)return;
 let storage=null;try{storage=root.localStorage;}catch(_){}
 const journal=api.createDiagnosticJournal({storage,release:Number(root.document.currentScript?.dataset?.release)||0});
 root.TowerboundErrorJournal=Object.freeze({...journal,recoveryDecision:api.recoveryDecision,attemptRecovery:api.attemptRecovery});
 root.addEventListener("error",()=>journal.record("GLOBAL_ERROR"));
 root.addEventListener("unhandledrejection",()=>journal.record("GLOBAL_REJECTION"));
})(typeof window!=="undefined"?window:globalThis,function(){
 "use strict";
 const KEY="tb-diagnostics-v1",MAX=32,MAX_COUNT=99,TTL_MIN=7*24*60;
 const LABELS=Object.freeze({
  BOOT_FAILED:"Не удалось запустить игру",LOCAL_READ_FAILED:"Ошибка чтения локального сохранения",LOCAL_WRITE_FAILED:"Ошибка локального сохранения",
  CLOUD_LOAD_FAILED:"Ошибка загрузки облака",CLOUD_SAVE_FAILED:"Ошибка записи в облако",CLOUD_BUSY:"Облачная запись занята",CLOUD_CONFLICT:"Конфликт сохранений",
  UI_RENDER_FAILED:"Ошибка обновления интерфейса",CARD_RECOVERY:"Восстановление после ошибки карты",ENEMY_RECOVERY:"Восстановление после ошибки хода",
  ENEMY_WATCHDOG:"Резервный таймер хода сработал",RESTORE_FAILED:"Ошибка восстановления",GLOBAL_ERROR:"Необработанная ошибка",
  GLOBAL_REJECTION:"Необработанная ошибка операции",RECOVERY_BLOCKED:"Восстановление подождёт завершения действия",RECOVERY_RENDER_FAILED:"Не удалось обновить интерфейс"});
 const SCREENS=new Set(["map","battle","profile","characters","death","boot","unknown"]),NAMES=new Set(["Error","TypeError","SyntaxError","RangeError","ReferenceError","QuotaExceededError","SecurityError","AbortError","NetworkError","NotAllowedError","InvalidStateError","TimeoutError","Other"]);
 const CLOUD=new Set(["55P03","40001","PGRST002","PGRST003","23505","42501","57014","OTHER"]);
 function prop(x,key){try{return x?.[key];}catch(_){return undefined;}}
 function known(set,value,fallback){return typeof value==="string"&&set.has(value)?value:fallback;}
 function codeKnown(code){return typeof code==="string"&&Object.hasOwn(LABELS,code);}
 function minute(now){const t=Number(now());return Number.isFinite(t)&&t>=0?Math.floor(t/60000):0;}
 function clean(row,at){
  const code=prop(row,"code");if(!codeKnown(code))return null;
  const time=prop(row,"minute");if(!Number.isSafeInteger(time)||time<0||time>at||time<at-TTL_MIN)return null;
  const count=prop(row,"count");return{code,minute:time,count:Number.isSafeInteger(count)?Math.max(1,Math.min(MAX_COUNT,count)):1,
   screen:known(SCREENS,prop(row,"screen"),"unknown"),errorClass:known(NAMES,prop(row,"errorClass"),"Other"),cloudCode:known(CLOUD,prop(row,"cloudCode"),"OTHER")};
 }
 function createDiagnosticJournal({storage=null,now=()=>Date.now(),release=0}={}){
  const build=Number.isSafeInteger(release)&&release>0&&release<=999999?release:0;let rows=[];
  try{const raw=storage?.getItem(KEY);if(typeof raw==="string"){try{if(raw.length<=16384){const value=JSON.parse(raw);if(Array.isArray(value))rows=value.map(row=>clean(row,minute(now))).filter(Boolean).slice(-MAX);}}catch(_){}const sanitized=JSON.stringify(rows);if(raw!==sanitized){try{storage?.setItem(KEY,sanitized);}catch(_){}}}}catch(_){}
  function current(){const at=minute(now);rows=rows.map(row=>clean(row,at)).filter(Boolean).slice(-MAX);return rows;}
  function entries(){return current().map(row=>({...row}));}
  function record(code,context={}){
   if(!codeKnown(code))return false;
   try{const at=minute(now),error=prop(context,"error"),row={code,minute:at,count:1,screen:known(SCREENS,prop(context,"screen"),"unknown"),errorClass:known(NAMES,prop(error,"name"),"Other"),cloudCode:known(CLOUD,prop(error,"code"),"OTHER")};
    const list=current(),last=list[list.length-1];
    if(last&&last.minute===row.minute&&last.code===row.code&&last.screen===row.screen&&last.errorClass===row.errorClass&&last.cloudCode===row.cloudCode)last.count=Math.min(MAX_COUNT,last.count+1);
    else list.push(row);rows=list.slice(-MAX);
    try{storage?.setItem(KEY,JSON.stringify(rows));}catch(_){}
    return true;
   }catch(_){return false;}
  }
  function formatReport(){return JSON.stringify({schema:1,release:build,events:entries().map(row=>({...row,label:LABELS[row.code]}))},null,2);}
  return Object.freeze({record,entries,formatReport});
 }
 const blockers=Object.freeze(["localSaveFailed","cardPending","enemyPending","battleBusy","temporarySession","autoReplay","expeditionStarting","pvpPending","rewardPending","commitPending","cloudDirty","cloudSyncing","cloudRestoring","cloudConflict","authBusy","onlinePending","hidden"]);
 function recoveryDecision(mode,flags){
  const no=reason=>({allowed:false,reason});
  if(mode!=="rerender"&&mode!=="reload")return no("UNKNOWN_ACTION");
  if(!flags||prop(flags,"cloudKnown")!==true)return no("STATUS_UNKNOWN");
  for(const key of blockers){const v=prop(flags,key);if(v!==false)return no(v===true?key:"STATUS_UNKNOWN");}
  if(prop(flags,"runtimeReady")!==true&&!(mode==="reload"&&prop(flags,"bootFailed")===true&&prop(flags,"runtimeReady")===false))return no("RUNTIME_UNAVAILABLE");
  if(mode==="reload"&&prop(flags,"localCommitted")!==true)return no("LOCAL_NOT_COMMITTED");
  return{allowed:true,reason:"READY"};
 }
 function attemptRecovery(mode,readFlags,callbacks){
  let decision;try{decision=recoveryDecision(mode,readFlags());}catch(_){return{allowed:false,reason:"STATUS_UNKNOWN"};}
  if(!decision.allowed)return decision;
  try{const fn=callbacks?.[mode];if(typeof fn!=="function")return{allowed:false,reason:"ACTION_UNAVAILABLE"};fn();return decision;}catch(_){return{allowed:false,reason:"RECOVERY_FAILED"};}
 }
 return Object.freeze({createDiagnosticJournal,recoveryDecision,attemptRecovery});
});
